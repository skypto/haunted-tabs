// Quick guide in Settings: the four ghost types (definitions from the spec) and the haunt levels.
import { LEVEL_INFO, LEVEL_ORDER, TYPE_INFO, TYPE_ORDER, TYPE_PRECEDENCE } from '../lib/ghost-info';
import { ghostOpacity } from '../lib/haunt-visuals';
import GhostIcon from './GhostIcon';

const SCORE_AT: Record<string, number> = { calm: 0, eerie: 30, haunted: 55, possessed: 80 };

export default function GhostGuide() {
  return (
    <div className="hw-guide">
      <h4>Ghost types</h4>
      <dl>
        {TYPE_ORDER.map((t) => (
          <div key={t} className="hw-guide-row">
            <dt><GhostIcon type={t} level="eerie" size={24} /> {TYPE_INFO[t].label}</dt>
            <dd>{TYPE_INFO[t].definition}</dd>
          </div>
        ))}
      </dl>
      <p className="hw-muted">A tab that fits more than one type takes the first that applies: {TYPE_PRECEDENCE}</p>
      <h4>Haunt levels</h4>
      <ul className="hw-levels">
        {LEVEL_ORDER.map((l) => (
          <li key={l}>
            <span className={`hw-group-dot hw-dot-${l}`} aria-hidden="true" />
            <b>{LEVEL_INFO[l].label}</b> {LEVEL_INFO[l].range} — {LEVEL_INFO[l].barColour} edge bar, {Math.round(ghostOpacity(SCORE_AT[l]) * 100)}% opacity{l === 'possessed' ? ', slow flicker' : ''}
          </li>
        ))}
      </ul>
      <p className="hw-muted">Older tabs score higher; duplicates, noisy tabs and forgotten pinned tabs score higher still. The score only ranks tabs, nothing closes by itself.</p>
    </div>
  );
}
