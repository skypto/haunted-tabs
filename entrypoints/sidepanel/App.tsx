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
export default function App() {
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const [digest, setDigest] = useState<DigestInfo>({ text: '', source: 'rule-based' });
  const [isDemo, setIsDemo] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const haunt = useHaunt();
  async function refresh() {
    // Same source and scoring as the popup, so the digest numbers match it.
    const { ghosts, isDemo: demo } = await loadGhosts();
    // Rule-based digest first, then the AI-drafted one when a provider answers (never in demo mode).
    setDigest({ text: buildDigest(ghosts), source: 'rule-based' });
    setIsDemo(demo);
    if (!demo) setDigest(await refreshDigest(ghosts));
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const { archive: a = [], undoStack = [] } = await chrome.storage.local.get(['archive', 'undoStack']);
      setArchive(a as ArchiveEntry[]);
      const fresh = (undoStack as { closedAt: number }[]).filter((e) => Date.now() - e.closedAt < 30_000);
      setUndoCount(fresh.length);
    }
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
  async function undoLast() {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    const { undoStack = [] } = await chrome.storage.local.get('undoStack');
    const stack = undoStack as { url: string; title: string; closedAt: number }[];
    const last = stack[stack.length - 1];
    if (!last) return;
    await chrome.tabs.create({ url: last.url });
    await chrome.storage.local.set({ undoStack: stack.slice(0, -1) });
    setUndoCount(stack.length - 1);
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
      {undoCount > 0 && (
        <button className="hw-undo" onClick={() => void undoLast()}>
          Undo last exorcism ({undoCount} in the last 30s)
        </button>
      )}
      <section aria-label="Archived tabs">
        <h2>Archived ({archive.length})</h2>
        {archive.length === 0 && (
          <p className="hw-empty">Nothing buried yet. Archive a tab from the popup and it will rest here.</p>
        )}
        {archive.map((a) => (
          <article key={a.id} className="hw-archive-card">
            <strong>{a.title}</strong>
            <span className="hw-muted">{a.domain} · archived {new Date(a.archivedAt).toLocaleDateString()}</span>
            <span>{a.summary}</span>
            <a href={a.url} target="_blank" rel="noreferrer">Resurrect ↗</a>
          </article>
        ))}
      </section>
    </main>
  );
}
