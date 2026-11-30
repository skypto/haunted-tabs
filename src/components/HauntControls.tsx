// Intensity slider (Calm / Spooky / Possessed) + effects-off toggle. Lives in the popup header.
// Real form controls with labels. Purely visual: never changes data, order or actions.
import { useEffect, useState } from 'react';
import { INTENSITIES, INTENSITY_LABEL } from '../lib/haunt-visuals';
import type { HauntState } from './useHaunt';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export default function HauntControls({ intensity, effects, setIntensity, setEffects }: HauntState) {
  const reduced = useReducedMotion();
  const idx = INTENSITIES.indexOf(intensity);
  return (
    <div className="hw-controls">
      <label className="hw-slider">
        <span>Haunt intensity: <strong>{INTENSITY_LABEL[intensity]}</strong></span>
        <input
          type="range" min={0} max={INTENSITIES.length - 1} step={1} value={idx}
          aria-valuetext={INTENSITY_LABEL[intensity]}
          disabled={!effects}
          onChange={(e) => setIntensity(INTENSITIES[Number(e.target.value)])}
        />
        <span className="hw-slider-ticks" aria-hidden="true">
          {INTENSITIES.map((i) => <span key={i}>{INTENSITY_LABEL[i]}</span>)}
        </span>
      </label>
      <label className="hw-effects-toggle">
        <input type="checkbox" checked={effects} onChange={(e) => setEffects(e.target.checked)} />
        {' '}Haunting effects
      </label>
      {reduced && <p className="hw-muted" role="note">Your system asks for reduced motion, so flicker, fog and drift are paused.</p>}
    </div>
  );
}
