// GhostCard — one ghost tab. Opacity and flicker encode the haunt score:
// the more haunted, the more ghostly. Buttons are always clickable —
// effects never block function (see .kiro/steering/design-theme.md).
import type { GhostTab } from '../lib/ghosts';
import type { SummarySource } from '../lib/ai';
import { ghostOpacity } from '../lib/haunt-visuals';

const TYPE_LABEL: Record<GhostTab['type'], string> = {
  wraith: '👻 Wraith',
  specter: '👥 Specter — duplicate',
  poltergeist: '🔊 Poltergeist — noisy',
  shade: '📌 Shade — pinned & forgotten',
};

const TYPE_EMOJI: Record<GhostTab['type'], string> = {
  wraith: '👻',
  specter: '👥',
  poltergeist: '🔊',
  shade: '📌',
};

export default function GhostCard({
  ghost, summary, summarySource, sourceDetail, onResurrect, onExorcise, onArchive,
}: {
  ghost: GhostTab;
  summary: string;
  summarySource: SummarySource;
  /** "Chrome on-device" when summarySource is 'ai'. */
  sourceDetail?: string;
  onResurrect: () => void;
  onExorcise: () => void;
  onArchive?: () => void;
}) {
  // Raw value only; haunted.css decides whether it applies (Calm and effects-off force 1).
  const opacity = ghostOpacity(ghost.score);
  return (
    <article
      className={`hw-ghost-card hw-${ghost.hauntLevel}`}
      data-ghost-type={ghost.type}
      data-haunt={ghost.score}
      style={{ ['--ghost-opacity-raw' as string]: opacity }}
    >
      <span className="hw-ghost-emoji" aria-hidden="true">{TYPE_EMOJI[ghost.type]}</span>
      <div className="hw-ghost-body">
        <strong className="hw-ghost-title">{ghost.title || ghost.url}</strong>
        <span className="hw-ghost-meta">
          {TYPE_LABEL[ghost.type]} · {ghost.domain} · {Math.round(ghost.ageHours)}h old · haunt {ghost.score}/100
        </span>
        <span className="hw-ghost-summary">{summary}</span>
        <span className="hw-summary-source">{summarySource === 'ai' ? `✨ AI summary${sourceDetail ? ` — ${sourceDetail}` : ''}` : '📏 Rule-based summary'}</span>
      </div>
      <div className="hw-ghost-actions">
        <button onClick={onResurrect} title="Focus this tab">Resurrect</button>
        <button onClick={onExorcise} title="Close this tab (undo 30s)">Exorcise</button>
        {onArchive && <button onClick={onArchive} title="Save to Graveyard, then close">Archive</button>}
      </div>
    </article>
  );
}
