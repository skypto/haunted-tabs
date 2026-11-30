// Haunted Tabs — popup. Lists open tabs as ghosts.
// Works in the real extension (chrome.tabs) and falls back to demo data
// when chrome.tabs is unavailable (web demo / preview).
import { useEffect, useMemo, useState } from 'react';
import { archiveGhost } from '../../src/chrome/archive';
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
  const [confirmBanish, setConfirmBanish] = useState(false);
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

  function notify(text: string) {
    setUndoNotice(text);
    window.setTimeout(() => setUndoNotice(null), 5000);
  }
  /** Records the undo entry first, then closes the tab. `batchId` groups a banish so one Undo restores all. */
  async function closeWithUndo(g: GhostTab, batchId?: string) {
    if (typeof chrome !== 'undefined' && chrome.tabs?.remove) {
      await chrome.runtime.sendMessage({
        type: 'HT_RECORD_CLOSED',
        entry: { url: g.url, title: g.title, closedAt: Date.now(), ...(batchId ? { batchId } : {}) },
      });
      await chrome.tabs.remove(g.id);
    }
    setGhosts((prev) => prev.filter((x) => x.id !== g.id));
  }
  async function exorcise(g: GhostTab) {
    await closeWithUndo(g);
    notify(`Exorcised "${g.title}". Undo available for 30s in the Graveyard.`);
  }
  /** Saves to the Graveyard first, then closes the tab. */
  async function archive(g: GhostTab, summary: string) {
    await archiveGhost(g, summary);
    setGhosts((prev) => prev.filter((x) => x.id !== g.id));
    notify(`Archived "${g.title}". It now rests in the Graveyard.`);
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
    setConfirmBanish(false);
    const batchId = String(Date.now());
    const count = banishable.length;
    for (const g of banishable) await closeWithUndo(g, batchId);
    notify(`Banished ${count} duplicate${count === 1 ? '' : 's'}. One Undo in the Graveyard restores them (30s).`);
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
      {confirmBanish ? (
        <div className="hw-confirm" role="alertdialog" aria-label="Confirm banish">
          <p><strong>Banish {banishable.length} duplicate{banishable.length === 1 ? '' : 's'}?</strong></p>
          <p className="hw-muted">Closes the extra copies and keeps one of each page. Undo for 30s in the Graveyard.</p>
          <button onClick={() => void banishDuplicates()}>Banish</button>{' '}
          <button onClick={() => setConfirmBanish(false)}>Cancel</button>
        </div>
      ) : (
        <button className="hw-banish-all" disabled={banishable.length === 0} onClick={() => setConfirmBanish(true)}>
          Banish all duplicates ({banishable.length})
        </button>
      )}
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
            onArchive={() => void archive(g, (summaries.get(g.id) ?? ruleResult(g, ghosts)).text)}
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
