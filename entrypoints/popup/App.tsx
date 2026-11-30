// Haunted Tabs — popup. Lists open tabs as ghosts.
// Works in the real extension (chrome.tabs) and falls back to demo data
// when chrome.tabs is unavailable (web demo / preview).
import { useEffect, useMemo, useState } from 'react';
import { duplicateKey, type GhostTab } from '../../src/lib/ghosts';
import { ruleResult, type SummaryResult } from '../../src/lib/ai';
import { refreshSummaries } from '../../src/lib/ai/refresh';
import { loadGhosts } from '../../src/chrome/loadGhosts';
import GhostCard from '../../src/components/GhostCard';
import HauntMeter from '../../src/components/HauntMeter';
import GhostFilter from '../../src/components/GhostFilter';
import HauntControls from '../../src/components/HauntControls';
import { useHaunt } from '../../src/components/useHaunt';
type Filter = 'all' | 'wraith' | 'specter' | 'poltergeist' | 'shade';
export default function App() {
  const [ghosts, setGhosts] = useState<GhostTab[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [undoNotice, setUndoNotice] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const haunt = useHaunt();
  const [summaries, setSummaries] = useState<Map<number, SummaryResult>>(new Map());
  async function load() {
    try {
      const res = await loadGhosts();
      setGhosts(res.ghosts);
      setIsDemo(res.isDemo);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);
  // After the first load, ask the AI provider once (cached, batched). Rule-based summaries
  // show immediately; AI ones replace them when they arrive. Demo mode never calls AI.
  useEffect(() => {
    if (loading || isDemo) return;
    let cancelled = false;
    void refreshSummaries(ghosts, (m) => { if (!cancelled) setSummaries(m); })
      .then((m) => { if (!cancelled) setSummaries(m); })
      .catch(() => undefined);
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isDemo]);

  const shown = useMemo(
    () => (filter === 'all' ? ghosts : ghosts.filter((g) => g.type === filter)),
    [ghosts, filter],
  );
  const avgHaunt = ghosts.length
    ? Math.round(ghosts.reduce((s, g) => s + g.score, 0) / ghosts.length)
    : 0;

  // Close every duplicate except one survivor per URL (the most recently used),
  // so banishing never removes the last copy of a page.
  const banishable = useMemo(() => {
    const keep = new Map<string, GhostTab>();
    for (const g of ghosts) {
      if (g.type !== 'specter') continue;
      const key = duplicateKey(g.url);
      const cur = keep.get(key);
      if (!cur || g.lastAccessed > cur.lastAccessed) keep.set(key, g);
    }
    return ghosts.filter((g) => g.type === 'specter' && keep.get(duplicateKey(g.url))?.id !== g.id);
  }, [ghosts]);
  async function resurrect(g: GhostTab) {
    if (typeof chrome !== 'undefined' && chrome.tabs?.update) {
      await chrome.tabs.update(g.id, { active: true });
      await chrome.windows.update(g.windowId, { focused: true });
    }
  }

  async function exorcise(g: GhostTab) {
    if (typeof chrome !== 'undefined' && chrome.tabs?.remove) {
      await chrome.runtime.sendMessage({
        type: 'HT_RECORD_CLOSED',
        entry: { url: g.url, title: g.title, closedAt: Date.now() },
      });
      await chrome.tabs.remove(g.id);
    }
    setGhosts((prev) => prev.filter((x) => x.id !== g.id));
    setUndoNotice(`Exorcised "${g.title}". Undo available for 30s in the Graveyard.`);
    window.setTimeout(() => setUndoNotice(null), 5000);
  }

  async function openGraveyard() {
    if (typeof chrome === 'undefined' || !chrome.sidePanel?.open || !chrome.windows?.getCurrent) return;
    try {
      const win = await chrome.windows.getCurrent();
      if (win.id === undefined) return;
      await chrome.sidePanel.open({ windowId: win.id });
    } catch (err) {
      console.warn('Could not open the Graveyard side panel', err);
    }
  }
  async function banishDuplicates() {
    for (const g of banishable) await exorcise(g);
  }

  return (
    <main className="hw-popup" data-intensity={haunt.intensity} data-effects={haunt.effects ? 'on' : 'off'}>
      <header className="hw-header">
        <div className="hw-fog" aria-hidden="true" />
        <h1>👻 Haunted Tabs</h1>
        <p>{loading ? 'Summoning ghosts…' : `${ghosts.length} ghosts in this browser`}</p>
        <HauntMeter value={avgHaunt} label="Average haunt" />
        <HauntControls {...haunt} />
      </header>
      {isDemo && <div className="hw-notice" role="note">Demo mode — 12 sample ghosts, no key needed</div>}
      {undoNotice && <div className="hw-notice" role="status">{undoNotice}</div>}
      <GhostFilter value={filter} onChange={setFilter} counts={{
        all: ghosts.length,
        wraith: ghosts.filter((g) => g.type === 'wraith').length,
        specter: ghosts.filter((g) => g.type === 'specter').length,
        poltergeist: ghosts.filter((g) => g.type === 'poltergeist').length,
        shade: ghosts.filter((g) => g.type === 'shade').length,
      }} />
      <button className="hw-banish-all" onClick={() => void banishDuplicates()}>
        Banish all duplicates ({banishable.length})
      </button>
      <section aria-label="Ghost tabs">
        {!loading && shown.length === 0 && <p className="hw-empty">No ghosts. The house is quiet… for now.</p>}
        {shown.map((g) => (
          <GhostCard
            key={`${g.id}-${g.url}`}
            ghost={g}
            summary={(summaries.get(g.id) ?? ruleResult(g, ghosts)).text}
            summarySource={(summaries.get(g.id) ?? ruleResult(g, ghosts)).source}
            sourceDetail={summaries.get(g.id)?.detail}
            onResurrect={() => void resurrect(g)}
            onExorcise={() => void exorcise(g)}
          />
        ))}
      </section>
      <footer className="hw-footer">
        <button onClick={() => void openGraveyard()}>
          Open the Graveyard →
        </button>{' '}
        <button onClick={() => void openGraveyard()} title="AI settings live in the side panel">
          ⚙ AI settings
        </button>
      </footer>
    </main>
  );
}
