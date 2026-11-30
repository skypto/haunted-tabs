// GhostFilter — one row of filter chips by ghost type, with counts. Zero-count chips stay
// readable but look quiet (dashed border, muted text), never faded by opacity.
import type { FilterValue } from '../lib/panel-state';
import { TYPE_INFO, TYPE_ORDER } from '../lib/ghost-info';
import GhostIcon from './GhostIcon';

export type GhostFilterValue = FilterValue;
export default function GhostFilter({
  value, onChange, counts,
}: {
  value: GhostFilterValue;
  onChange: (v: GhostFilterValue) => void;
  counts: Record<GhostFilterValue, number>;
}) {
  const options: GhostFilterValue[] = ['all', ...TYPE_ORDER];
  return (
    <div className="hw-filter" role="group" aria-label="Filter ghosts by type">
      <span className="hw-filter-label" aria-hidden="true">Type</span>
      {options.map((v) => (
        <button
          key={v}
          className={`${value === v ? 'hw-filter-active' : ''} ${counts[v] === 0 && v !== 'all' ? 'hw-chip-zero' : ''}`.trim()}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
        >
          {v !== 'all' && <GhostIcon type={v} level="eerie" size={14} />}
          {v === 'all' ? 'All' : TYPE_INFO[v].plural} {counts[v]}
        </button>
      ))}
    </div>
  );
}
