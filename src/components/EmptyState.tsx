// One shared empty state: a small ghost, one sentence, one hint.
import GhostIcon from './GhostIcon';

export default function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="hw-empty-state" role="status">
      <GhostIcon type="wraith" level="calm" size={56} />
      <p className="hw-empty-title">{title}</p>
      {hint && <p className="hw-muted">{hint}</p>}
    </div>
  );
}
