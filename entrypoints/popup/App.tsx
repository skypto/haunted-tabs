// Haunted Tabs — popup. Lists open tabs as ghosts.
// Works in the real extension (chrome.tabs) and falls back to demo data
// when chrome.tabs is unavailable (web demo / preview).
import { useEffect, useMemo, useState } from 'react';
import { scoreTab, sortGhosts, type GhostTab, type RawTabInput } from '../../src/lib/ghosts';
import { ruleSummary } from '../../src/lib/ai';
import { DEMO_TABS } from '../../src/lib/demo-data';
import GhostCard from '../../src/components/GhostCard';
import HauntMeter from '../../src/components/HauntMeter';
import GhostFilter from '../../src/components/GhostFilter';

type Filter = 'all' | 'wraith' | 'specter' | 'poltergeist' | 'shade';

export default function App() {
  const [ghosts, setGhosts] = useState<GhostTab[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [undoNotice, setUndoNotice] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  async function load() {
    const now = Date.now();
    if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      const tabs = await chrome.tabs.query({});
      const inputs: RawTabInput[] = tabs.map((t) => ({
        id: t.id ?? -1,
        title: t.title ?? '',
        url: t.url ?? '',
        pinned: Boolean(t.pinned),
        audible: Boolean(t.audible),
        lastAccessed: t.lastAccessed ?? now,
        windowId: t.windowId,
      }));
      setGhosts(sortGhosts(inputs.map((t) => scoreTab(t, inputs, now))));
      setIsDemo(false);
    } else {
      setGhosts(sortGhosts(DEMO_TABS.map((t) => scoreTab(t, DEMO_TABS, now))));
      setIsDemo(true);
    }
  }

  useEffect(() => { void load(); }, []);

  const shown = useMemo(
    () => (filter === 'all' ? ghosts : ghosts.filter((g) => g.type === filter)),
    [ghosts, filter],
  );
  const avgHaunt = ghosts.length
    ? Math.round(ghosts.reduce((s, g) => s + g.score, 0) / ghosts.length)
    : 0;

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
    const dupes = ghosts.filter((g) => g.type === 'specter');
    for (const g of dupes) await exorcise(g);
  }

  return (
    <main className="hw-popup" data-intensity="spooky">
      <header className="hw-header">
        <h1>👻 Haunted Tabs</h1>
        <p>{ghosts.length} ghosts in this browser{isDemo ? ' — demo mode' : ''}</p>
        <HauntMeter value={avgHaunt} label="Average haunt" />
      </header>
      {undoNotice && <div className="hw-notice" role="status">{undoNotice}</div>}
      <GhostFilter value={filter} onChange={setFilter} counts={{
        all: ghosts.length,
        wraith: ghosts.filter((g) => g.type === 'wraith').length,
        specter: ghosts.filter((g) => g.type === 'specter').length,
        poltergeist: ghosts.filter((g) => g.type === 'poltergeist').length,
        shade: ghosts.filter((g) => g.type === 'shade').length,
      }} />
      <button className="hw-banish-all" onClick={() => void banishDuplicates()}>
        Banish all duplicates ({ghosts.filter((g) => g.type === 'specter').length})
      </button>
      <section aria-label="Ghost tabs">
        {shown.length === 0 && <p className="hw-empty">No ghosts match this filter. The house is quiet… for now.</p>}
        {shown.map((g) => (
          <GhostCard
            key={`${g.id}-${g.url}`}
            ghost={g}
            summary={ruleSummary(g.title, g.url)}
            summarySource="rule-based"
            onResurrect={() => void resurrect(g)}
            onExorcise={() => void exorcise(g)}
          />
        ))}
      </section>
      <footer className="hw-footer">
        <button onClick={() => void openGraveyard()}>
          Open the Graveyard →
        </button>
      </footer>
    </main>
  );
}
