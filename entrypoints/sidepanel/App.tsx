// Haunted Tabs — the whole UI. Clicking the extension icon opens this side panel.
// Shell: header (gear top right) + tabs (Ghosts · Séance · Graveyard) or Settings + toast bar.
// Works in the real extension and, with the 12 demo ghosts, anywhere chrome.tabs is missing.
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseTab, type PanelTab } from '../../src/lib/panel-tabs';
import type { ArchiveEntry } from '../../src/lib/storage';
import { restoreArchived } from '../../src/chrome/archive';
import GhostIcon from '../../src/components/GhostIcon';
import HauntMeter from '../../src/components/HauntMeter';
import TabBar from '../../src/components/TabBar';
import ToastBar from '../../src/components/ToastBar';
import GhostsView from '../../src/components/GhostsView';
import { usePanelState } from '../../src/components/usePanelState';
import { focusGhost } from '../../src/chrome/actions';
import SeanceView from '../../src/components/SeanceView';
import GraveyardView from '../../src/components/GraveyardView';
import SettingsView from '../../src/components/SettingsView';
import { useHaunt } from '../../src/components/useHaunt';
import { useGhosts } from '../../src/components/useGhosts';
import { useArchive } from '../../src/components/useArchive';
import { useUndo } from '../../src/components/useUndo';
import { useDigest } from '../../src/components/useDigest';

const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);

export default function App() {
  const haunt = useHaunt();
  const g = useGhosts();
  const { archive, reload } = useArchive();
  const undo = useUndo();
  const panel = usePanelState();
  // ?tab= in the URL (demos, tests) wins over the remembered tab.
  const [tabOverride, setTabOverride] = useState<PanelTab | null>(() => (params.has('tab') ? parseTab(params.get('tab')) : null));
  const tab: PanelTab = tabOverride ?? panel.state.tab;
  const setTab = (t: PanelTab) => { setTabOverride(t); panel.update({ tab: t }); };
  const [settingsOpen, setSettingsOpen] = useState(() => params.get('view') === 'settings');
  const [notice, setNotice] = useState('');
  const [removed, setRemoved] = useState<ArchiveEntry | null>(null);
  const gear = useRef<HTMLButtonElement>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const digest = useDigest(g.ghosts, g.isDemo, tab === 'seance' && !settingsOpen, g.settingsTick);

  function notify(text: string) {
    setNotice(text);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(''), 5000);
  }
  // After removing an archive entry, offer Undo for 10 seconds.
  useEffect(() => {
    if (!removed) return;
    const t = window.setTimeout(() => setRemoved(null), 10_000);
    return () => window.clearTimeout(t);
  }, [removed]);
  async function undoRemove() {
    if (!removed) return;
    await restoreArchived(removed);
    setRemoved(null);
    await reload();
  }
  function closeSettings() {
    setSettingsOpen(false);
    window.setTimeout(() => gear.current?.focus(), 0);
  }

  const avg = useMemo(() => (g.ghosts.length ? Math.round(g.ghosts.reduce((s, x) => s + x.score, 0) / g.ghosts.length) : 0), [g.ghosts]);

  return (
    <main className="hw-shell hw-sidepanel" data-intensity={haunt.intensity} data-effects={haunt.effects ? 'on' : 'off'} data-density={panel.state.density}>
      <header className="hw-header">
        <div className="hw-fog" aria-hidden="true" />
        <div className="hw-header-row">
          <h1><GhostIcon type="wraith" level="eerie" size={26} /> Haunted Tabs</h1>
          <button ref={gear} className="hw-gear" aria-label="Settings" aria-pressed={settingsOpen} title="Settings" onClick={() => (settingsOpen ? closeSettings() : setSettingsOpen(true))}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M19.4 13a7.7 7.7 0 0 0 0-2l2-1.6a.5.5 0 0 0 .1-.6l-1.9-3.3a.5.5 0 0 0-.6-.2l-2.4 1a7 7 0 0 0-1.7-1l-.4-2.5a.5.5 0 0 0-.5-.4h-3.8a.5.5 0 0 0-.5.4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1a.5.5 0 0 0-.6.2L2.5 8.8a.5.5 0 0 0 .1.6l2 1.6a7.7 7.7 0 0 0 0 2l-2 1.6a.5.5 0 0 0-.1.6l1.9 3.3c.1.2.4.3.6.2l2.4-1c.5.4 1.1.7 1.7 1l.4 2.5c0 .2.2.4.5.4h3.8c.3 0 .5-.2.5-.4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.4 1c.2.1.5 0 .6-.2l1.9-3.3a.5.5 0 0 0-.1-.6zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z" /></svg>
          </button>
        </div>
        <div className="hw-stats">
          <span>{g.loading ? 'Summoning ghosts…' : `${g.ghosts.length} ghost${g.ghosts.length === 1 ? '' : 's'}`}</span>
          <HauntMeter value={avg} label="Average haunt" />
        </div>
      </header>

      {!panel.ready ? null : settingsOpen ? (
        <div className="hw-content"><SettingsView haunt={haunt} onBack={closeSettings} density={panel.state.density} setDensity={(density) => panel.update({ density })} /></div>
      ) : (
        <>
          <TabBar value={tab} onChange={setTab} counts={{ ghosts: g.loading ? null : g.ghosts.length, seance: null, graveyard: archive.length }} />
          <div className="hw-content">
            {tab === 'ghosts' && (
              <GhostsView ghosts={g.ghosts} loading={g.loading} isDemo={g.isDemo} summaries={g.summaries} removeLocal={g.removeLocal} notify={notify}
                filter={panel.state.filter} setFilter={(filter) => panel.update({ filter })} open={panel.state.open} setOpen={(open) => panel.update({ open })} />
            )}
            {tab === 'seance' && <SeanceView ghosts={g.ghosts} isDemo={g.isDemo} digest={digest} onResurrect={(x) => { if (g.isDemo) notify(`Demo mode: this would switch to "${x.title}".`); else void focusGhost(x); }} />}
            {tab === 'graveyard' && <GraveyardView archive={archive} onRemoved={setRemoved} onReload={reload} notify={notify} />}
          </div>
        </>
      )}
      <ToastBar undoGroup={undo.group} undoSeconds={undo.secondsLeft} onUndo={() => void undo.undo()} removed={removed} onUndoRemove={() => void undoRemove()} notice={notice} />
    </main>
  );
}
