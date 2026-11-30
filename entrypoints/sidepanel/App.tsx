// Graveyard side panel: archived tabs + séance digest + undo stack.
// Archive and undo live in chrome.storage.local; demo data is used when
// chrome.storage is unavailable.
import { useEffect, useState } from 'react';
import { refreshDigest, type DigestInfo } from '../../src/lib/ai/refresh';
import AiSettings from '../../src/components/AiSettings';
import { useHaunt } from '../../src/components/useHaunt';
import { buildDigest } from '../../src/lib/ai';
import { loadGhosts } from '../../src/chrome/loadGhosts';
import type { ArchiveEntry } from '../../src/lib/storage';
import { loadArchive, removeArchived, restoreArchived, resurrectArchived } from '../../src/chrome/archive';
import { freshEntries, nextUndoGroup, secondsLeft, type ClosedEntry } from '../../src/lib/undo';
export default function App() {
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const [digest, setDigest] = useState<DigestInfo>({ text: '', source: 'rule-based' });
  const [isDemo, setIsDemo] = useState(false);
  const [undoGroup, setUndoGroup] = useState<ClosedEntry[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const haunt = useHaunt();
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [justRemoved, setJustRemoved] = useState<ArchiveEntry | null>(null);
  const [resurrectNote, setResurrectNote] = useState('');
  async function refresh() {
    // Same source and scoring as the popup, so the digest numbers match it.
    const { ghosts, isDemo: demo } = await loadGhosts();
    // Rule-based digest first, then the AI-drafted one when a provider answers (never in demo mode).
    setDigest({ text: buildDigest(ghosts), source: 'rule-based' });
    setIsDemo(demo);
    if (!demo) setDigest(await refreshDigest(ghosts));
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      setArchive(await loadArchive());
      await readUndo();
    }
  }
  /** Reads the undo stack and keeps only what is still inside the 30s window. */
  async function readUndo() {
    const { undoStack = [] } = await chrome.storage.local.get('undoStack');
    const t = Date.now();
    const stack = undoStack as ClosedEntry[];
    // Drop expired entries from storage too, so nothing lingers past 30s.
    const fresh = freshEntries(stack, t);
    if (fresh.length !== stack.length) await chrome.storage.local.set({ undoStack: fresh });
    setNow(t);
    setUndoGroup(nextUndoGroup(fresh, t).restore);
  }
  useEffect(() => {
    void refresh();
    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) return;
    // The background rewrites ghostScores whenever tabs change; refresh the digest then.
    // Only react to data we display. Ignore our own cache/status writes (would loop).
    const WATCHED = ['ghostScores', 'archive', 'undoStack', 'settings'];
    const onChange = (changes: Record<string, unknown>) => {
      if (WATCHED.some((k) => k in changes)) void refresh();
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, []);
  // While an undo is on offer, tick once a second so the button counts down and disappears at 30s.
  useEffect(() => {
    if (undoGroup.length === 0 || typeof chrome === 'undefined' || !chrome.storage?.local) return;
    const timer = window.setInterval(() => void readUndo(), 1000);
    return () => window.clearInterval(timer);
  }, [undoGroup.length]);
  // After Remove, offer Undo for 10 seconds, then let go of the entry.
  useEffect(() => {
    if (!justRemoved) return;
    const timer = window.setTimeout(() => setJustRemoved(null), 10_000);
    return () => window.clearTimeout(timer);
  }, [justRemoved]);
  async function resurrect(a: ArchiveEntry) {
    const how = await resurrectArchived(a);
    setResurrectNote(how === 'focused' ? `"${a.title}" is already open, so I switched to it.` : '');
    if (how === 'focused') window.setTimeout(() => setResurrectNote(''), 4000);
  }
  async function removeEntry(id: string) {
    setConfirmRemoveId(null);
    const removed = await removeArchived(id);
    if (removed) setJustRemoved(removed);
    setArchive(await loadArchive());
  }
  async function undoRemove() {
    if (!justRemoved) return;
    await restoreArchived(justRemoved);
    setJustRemoved(null);
    setArchive(await loadArchive());
  }
  async function undoLast() {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    const { undoStack = [] } = await chrome.storage.local.get('undoStack');
    // Entries older than 30s are never restored; a banish restores its whole group at once.
    const { restore, remaining } = nextUndoGroup(undoStack as ClosedEntry[], Date.now());
    for (const [i, e] of restore.entries()) await chrome.tabs.create({ url: e.url, active: i === 0 });
    await chrome.storage.local.set({ undoStack: remaining });
    await readUndo();
  }

  return (
    <main className="hw-sidepanel" data-intensity={haunt.intensity} data-effects={haunt.effects ? 'on' : 'off'}>
      <header className="hw-header">
        <div className="hw-fog" aria-hidden="true" />
        <h1>🪦 The Graveyard</h1>
        <p>Archived tabs, laid to rest. They can still be resurrected.</p>
      </header>
      <section className="hw-seance" aria-label="Séance digest">
        <h2>🔮 Séance digest</h2>
        <p>{digest.text}</p>
        <p className="hw-muted">
          {isDemo ? 'Demo mode — 12 sample ghosts. ' : ''}
          {digest.source === 'ai' ? `✨ AI digest${digest.detail ? ` — ${digest.detail}` : ''}` : '📏 Rule-based digest'}
        </p>
      </section>
      <AiSettings />
      <p className="hw-muted hw-page-haunting">
        Page haunting (fog over web pages) is <strong>off</strong>. It is an opt-in feature that is not enabled in
        this version: the content script is disabled and never reads page content.
      </p>
      {undoGroup.length > 0 && (
        <button className="hw-undo" onClick={() => void undoLast()}>
          Undo last {undoGroup.length > 1 ? 'banish' : 'exorcism'}: restore {undoGroup.length} tab{undoGroup.length === 1 ? '' : 's'} ({secondsLeft(undoGroup, now)}s left)
        </button>
      )}
      <section aria-label="Archived tabs">
        <h2>Archived ({archive.length})</h2>
        {resurrectNote && <div className="hw-notice" role="status">{resurrectNote}</div>}
        {justRemoved && (
          <div className="hw-notice" role="status">
            Removed "{justRemoved.title}". <button className="hw-resurrect" onClick={() => void undoRemove()}>Undo</button>
          </div>
        )}
        {archive.length === 0 && (
          <p className="hw-empty">Nothing buried yet. Archive a tab from the popup and it will rest here.</p>
        )}
        {archive.map((a) => (
          <article key={a.id} className="hw-archive-card">
            <strong>{a.title}</strong>
            <span className="hw-muted">{a.domain} · archived {new Date(a.archivedAt).toLocaleDateString()}</span>
            <span>{a.summary}</span>
            {confirmRemoveId === a.id ? (
              <div className="hw-confirm" role="alertdialog" aria-label="Confirm remove">
                <p><strong>Remove this entry?</strong></p>
                <p className="hw-muted">Only "{a.title}" is removed. You can undo for 10 seconds.</p>
                <button onClick={() => void removeEntry(a.id)}>Remove</button>{' '}
                <button onClick={() => setConfirmRemoveId(null)}>Cancel</button>
              </div>
            ) : (
              <div className="hw-archive-actions">
                <button className="hw-resurrect" onClick={() => void resurrect(a)} title="Open this page in a new tab, or switch to it if it is already open. The archive entry stays.">
                  Resurrect ↗
                </button>
                <button className="hw-resurrect" onClick={() => setConfirmRemoveId(a.id)} title="Remove this entry from the Graveyard (asks first)">
                  Remove
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
