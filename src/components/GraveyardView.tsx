// The Graveyard tab: archived tabs. Resurrect opens (or focuses) the page and keeps the entry;
// Remove asks first, removes one entry, and the toast offers Undo for 10 seconds.
import { useState } from 'react';
import type { ArchiveEntry } from '../lib/storage';
import { removeArchived, resurrectArchived } from '../chrome/archive';
import EmptyState from './EmptyState';

export default function GraveyardView({
  archive, onRemoved, onReload, notify,
}: {
  archive: ArchiveEntry[];
  onRemoved: (e: ArchiveEntry) => void;
  onReload: () => Promise<void>;
  notify: (text: string) => void;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function resurrect(a: ArchiveEntry) {
    const how = await resurrectArchived(a);
    if (how === 'focused') notify(`"${a.title}" is already open, so I switched to it.`);
  }
  async function remove(id: string) {
    setConfirmId(null);
    const removed = await removeArchived(id);
    if (removed) onRemoved(removed);
    await onReload();
  }

  return (
    <div id="hw-panel-graveyard" role="tabpanel" aria-labelledby="hw-tab-graveyard">
      <h2 className="hw-section-title">Archived ({archive.length})</h2>
      {archive.length === 0 && <EmptyState title="Nothing buried yet." hint="Archive a tab from the Haunted tab and it will rest here." />}
      {archive.map((a) => (
        <article key={a.id} className="hw-archive-card">
          <strong className="hw-archive-title" title={`${a.title}\n${a.url}`}>{a.title}</strong>
          <span className="hw-muted">{a.domain} · archived {new Date(a.archivedAt).toLocaleDateString()}</span>
          <span className="hw-archive-summary">{a.summary}</span>
          {confirmId === a.id ? (
            <div className="hw-confirm" role="alertdialog" aria-label="Confirm remove">
              <p><strong>Remove this entry?</strong></p>
              <p className="hw-muted">Only "{a.title}" is removed. You can undo for 10 seconds.</p>
              <button onClick={() => void remove(a.id)}>Remove</button>{' '}
              <button onClick={() => setConfirmId(null)}>Cancel</button>
            </div>
          ) : (
            <div className="hw-archive-actions">
              <button className="hw-resurrect" onClick={() => void resurrect(a)} title="Open this page in a new tab, or switch to it if it is already open. The archive entry stays.">Resurrect ↗</button>
              <button className="hw-resurrect" onClick={() => setConfirmId(a.id)} title="Remove this entry from the Graveyard (asks first)">Remove</button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
