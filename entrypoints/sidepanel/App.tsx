// Graveyard side panel: archived tabs + séance digest + undo stack.
// Archive and undo live in chrome.storage.local; demo data is used when
// chrome.storage is unavailable.
import { useEffect, useState } from 'react';
import { DEMO_TABS } from '../../src/lib/demo-data';
import { buildDigest } from '../../src/lib/ai';
import { scoreTab } from '../../src/lib/ghosts';
import type { ArchiveEntry } from '../../src/lib/storage';

export default function App() {
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const [digest, setDigest] = useState('');
  const [undoCount, setUndoCount] = useState(0);

  useEffect(() => {
    void (async () => {
      const ghosts = DEMO_TABS.map((t) => scoreTab(t, DEMO_TABS, Date.now()));
      setDigest(buildDigest(ghosts));
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        const { archive: a = [], undoStack = [] } = await chrome.storage.local.get([
          'archive',
          'undoStack',
        ]);
        setArchive(a as ArchiveEntry[]);
        setUndoCount((undoStack as unknown[]).length);
      }
    })();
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
    <main className="hw-sidepanel">
      <header className="hw-header">
        <h1>🪦 The Graveyard</h1>
        <p>Archived tabs, laid to rest. They can still be resurrected.</p>
      </header>
      <section className="hw-seance" aria-label="Séance digest">
        <h2>🔮 Séance digest</h2>
        <p>{digest}</p>
        <p className="hw-muted">Rule-based digest in demo mode. With a Gemini key, this is drafted by AI.</p>
      </section>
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
