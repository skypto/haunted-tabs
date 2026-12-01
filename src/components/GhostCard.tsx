// GhostCard — one ghost tab. Opacity and flicker encode the haunt score: the more haunted,
// the more ghostly. Only the icon, title and card fill fade; the score, meta, summary and
// buttons never do (design-theme.md), so text stays AA-readable at every level.
import type { GhostTab } from '../lib/ghosts';
import type { SummarySource } from '../lib/ai';
import { ghostOpacity } from '../lib/haunt-visuals';
import { LEVEL_INFO, TYPE_INFO } from '../lib/ghost-info';
import GhostIcon from './GhostIcon';

export default function GhostCard({
  ghost, summary, summarySource, sourceDetail, onResurrect, onExorcise, onArchive, sample = false,
}: {
  ghost: GhostTab;
  summary: string;
  summarySource: SummarySource;
  /** "Chrome on-device" when summarySource is 'ai'. */
  sourceDetail?: string;
  onResurrect: () => void;
  onExorcise: () => void;
  onArchive: () => void;
  /** Preview card in the Quick guide: no source label, no actions. */
  sample?: boolean;
}) {
  const level = LEVEL_INFO[ghost.hauntLevel].label;
  const shownTitle = ghost.title || ghost.url;
  return (
    <article
      className={`hw-ghost-card hw-${ghost.hauntLevel}`}
      data-ghost-type={ghost.type}
      data-haunt={ghost.score}
      // Raw value only; haunted.css decides whether it applies (Calm and effects-off force 1).
      style={{ ['--ghost-opacity-raw' as string]: ghostOpacity(ghost.score) }}
    >
      <span className="hw-ghost-emoji"><GhostIcon type={ghost.type} level={ghost.hauntLevel} size={28} /></span>
      <div className="hw-ghost-main">
        <div className="hw-ghost-head">
          <strong className="hw-ghost-title" title={`${shownTitle}\n${ghost.url}`}>{shownTitle}</strong>
          <span className="hw-score" aria-label={`Haunt score ${ghost.score} of 100, ${level}`}>
            <b>{ghost.score}</b><i>{level}</i>
          </span>
        </div>
        <span className="hw-ghost-meta">{TYPE_INFO[ghost.type].card} · {ghost.domain} · {Math.round(ghost.ageHours)}h old</span>
        <span className="hw-ghost-summary">{summary}</span>
        {!sample && <div className="hw-ghost-foot">
          <span className="hw-summary-source">{summarySource === 'ai' ? `✨ AI summary${sourceDetail ? ` — ${sourceDetail}` : ''}` : '📏 Rule-based summary'}</span>
          <div className="hw-ghost-actions">
            <button onClick={onResurrect} title="Focus this tab">Resurrect</button>
            <button onClick={onExorcise} title="Close this tab (undo for 30s)">Exorcise</button>
            <button onClick={onArchive} title="Save to the Graveyard, then close">Archive</button>
          </div>
        </div>}
      </div>
    </article>
  );
}
