// GhostFilter — filter chips by ghost type, with counts.
export type GhostFilterValue = 'all' | 'wraith' | 'specter' | 'poltergeist' | 'shade';

export default function GhostFilter({
  value, onChange, counts,
}: {
  value: GhostFilterValue;
  onChange: (v: GhostFilterValue) => void;
  counts: Record<GhostFilterValue, number>;
}) {
  const options: { v: GhostFilterValue; label: string }[] = [
    { v: 'all', label: 'All ghosts' },
    { v: 'wraith', label: '👻 Wraiths' },
    { v: 'specter', label: '👥 Specters' },
    { v: 'poltergeist', label: '🔊 Poltergeists' },
    { v: 'shade', label: '📌 Shades' },
  ];
  return (
    <div className="hw-filter" role="group" aria-label="Filter ghosts by type">
      {options.map((o) => (
        <button
          key={o.v}
          className={value === o.v ? 'hw-filter-active' : ''}
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
        >
          {o.label} ({counts[o.v]})
        </button>
      ))}
    </div>
  );
}
