// HauntMeter — average haunt as a simple meter. Colour is the signal:
// green <30, amber 30–54, orange 55–79, red/violet 80+.
export default function HauntMeter({ value, label }: { value: number; label: string }) {
  const tone = value >= 80 ? 'possessed' : value >= 55 ? 'haunted' : value >= 30 ? 'eerie' : 'calm';
  return (
    <div className={`hw-meter hw-${tone}`} role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <span>{label}: {value}/100</span>
      <div className="hw-meter-track"><div className="hw-meter-fill" style={{ width: `${value}%` }} /></div>
    </div>
  );
}
