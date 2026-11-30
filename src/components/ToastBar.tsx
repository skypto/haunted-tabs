// One toast area at the bottom of the panel, visible on every tab. It sits below the content
// (it pushes the list up instead of covering the action buttons).
import type { ClosedEntry } from '../lib/undo';
import type { ArchiveEntry } from '../lib/storage';

export default function ToastBar({
  undoGroup, undoSeconds, onUndo, removed, onUndoRemove, notice,
}: {
  undoGroup: ClosedEntry[];
  undoSeconds: number;
  onUndo: () => void;
  removed: ArchiveEntry | null;
  onUndoRemove: () => void;
  notice: string;
}) {
  const banished = undoGroup.length > 1;
  return (
    <div className="hw-toasts" role="region" aria-label="Notifications" aria-live="polite">
      {undoGroup.length > 0 && (
        <div className="hw-toast">
          <span>{banished ? `Banished ${undoGroup.length} duplicates` : `Exorcised "${undoGroup[0].title || undoGroup[0].url}"`}</span>
          <span className="hw-toast-actions">
            <button onClick={onUndo}>Undo{banished ? ` all ${undoGroup.length}` : ''}</button>
            <span className="hw-muted">{undoSeconds}s</span>
          </span>
        </div>
      )}
      {removed && (
        <div className="hw-toast">
          <span>Removed "{removed.title}" from the Graveyard</span>
          <span className="hw-toast-actions"><button onClick={onUndoRemove}>Undo</button></span>
        </div>
      )}
      {notice && <div className="hw-toast"><span>{notice}</span></div>}
    </div>
  );
}
