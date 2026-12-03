// LevelFilter — a second row of chips: filter the list by haunt level, with counts. Not remembered
// between openings (like the search text). Zero-count chips stay readable but look quiet.
import { LEVEL_INFO, LEVEL_ORDER, type HauntLevel } from '../lib/ghost-info';
export type LevelFilterValue = 'all' | HauntLevel;
export default function LevelFilter({
  value, onChange, counts,
}: {
  value: LevelFilterValue;
  onChange: (v: LevelFilterValue) => void;
  counts: Record<LevelFilterValue, number>;
}) {
  const options: LevelFilterValue[] = ['all', ...LEVEL_ORDER];
  return (
    <div className="hw-filter" role="group" aria-label="Filter ghosts by haunt level">
      <span className="hw-filter-label" aria-hidden="true">Haunt</span>
      {options.map((v) => (
        <button
          key={v}
          className={`${value === v ? 'hw-filter-active' : ''} ${counts[v] === 0 && v !== 'all' ? 'hw-chip-zero' : ''}`.trim()}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
        >
          {v !== 'all' && <span className={`hw-group-dot hw-dot-${v}`} aria-hidden="true" />}
          {v === 'all' ? 'All' : LEVEL_INFO[v].label} {counts[v]}
        </button>
      ))}
    </div>
  );
}
