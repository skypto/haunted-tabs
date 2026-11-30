// Inline SVG ghost, composed from parts: shared body + a type accessory + a face by haunt level.
// Decorative (aria-hidden): the ghost type is always written as text next to it.
// Colours come from the design tokens; the fade, flicker and drift are applied by CSS to the wrapper.
import type { GhostType } from '../lib/ghosts';
import type { HauntLevel } from '../lib/ghost-info';
import { ghostIconSpec, type Face } from '../lib/ghost-icon';

const BODY = 'M16 3C9 3 5 8 5 14V27L8.5 24L12 27L16 24L20 27L23.5 24L27 27V14C27 8 23 3 16 3Z';

function FaceParts({ face, ink }: { face: Face; ink: string }) {
  switch (face) {
    case 'smile':
      return (<><circle cx="12.5" cy="14" r="1.7" fill={ink} /><circle cx="19.5" cy="14" r="1.7" fill={ink} /><path d="M13 19Q16 21.8 19 19" stroke={ink} strokeWidth="1.4" fill="none" strokeLinecap="round" /></>);
    case 'wide':
      return (<><circle cx="12.5" cy="14" r="2.3" fill={ink} /><circle cx="19.5" cy="14" r="2.3" fill={ink} /><ellipse cx="16" cy="20.2" rx="1.5" ry="1.9" fill={ink} /></>);
    case 'hollow':
      return (<><ellipse cx="12.5" cy="14.2" rx="2.1" ry="3.3" fill={ink} /><ellipse cx="19.5" cy="14.2" rx="2.1" ry="3.3" fill={ink} /><circle cx="12.5" cy="14.8" r="0.9" fill="var(--hw-orange)" /><circle cx="19.5" cy="14.8" r="0.9" fill="var(--hw-orange)" /><ellipse cx="16" cy="20.5" rx="2" ry="2.6" fill={ink} /></>);
    case 'possessed':
      return (<><path d="M10 12.5L15 15L11 17.2Z" fill="var(--hw-red)" /><path d="M22 12.5L17 15L21 17.2Z" fill="var(--hw-red)" /><path d="M11.5 20.5L13.5 22.8L15 20.5L16.8 22.8L18.4 20.5L20.5 22.8" stroke="var(--hw-red)" strokeWidth="1.5" fill="none" strokeLinejoin="round" /></>);
  }
}

export default function GhostIcon({ type, level, size = 32 }: { type: GhostType; level: HauntLevel; size?: number }) {
  const s = ghostIconSpec(type, level);
  const body = s.dark ? 'var(--hw-surface-2)' : 'var(--hw-text)';
  const ink = s.dark ? 'var(--hw-text)' : 'var(--hw-ink)';
  return (
    <svg className="hw-icon" data-glow={s.glow} data-ghost-type={type} viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <g transform={s.tilt ? 'rotate(-8 16 16)' : undefined}>
        {s.accessory === 'twin' && <path d={BODY} transform="translate(3 -2)" fill="none" stroke="var(--hw-muted)" strokeWidth="1.2" strokeDasharray="2 2" />}
        <path d={BODY} transform={s.accessory === 'twin' ? 'translate(-1.5 1)' : undefined} fill={body} stroke={s.dark ? 'var(--hw-muted)' : 'none'} strokeWidth="1.2" />
        <g transform={s.accessory === 'twin' ? 'translate(-1.5 1)' : undefined}><FaceParts face={s.face} ink={ink} /></g>
        {s.accessory === 'wisp' && <><path d="M27 22C30.5 20 30.5 15.5 28.5 13" stroke="var(--hw-muted)" strokeWidth="1.4" fill="none" strokeLinecap="round" /><path d="M5 22C1.5 20 1.5 15.5 3.5 13" stroke="var(--hw-muted)" strokeWidth="1.4" fill="none" strokeLinecap="round" /></>}
        {s.accessory === 'jolt' && <path d="M25.5 1.5L21 9.2H24.3L22 15.5L28.5 7.3H25L27 1.5Z" fill="var(--hw-amber)" />}
        {s.accessory === 'pin' && <><circle cx="25.5" cy="5.5" r="3" fill="var(--hw-orange)" /><path d="M25.5 8.5V14" stroke="var(--hw-orange)" strokeWidth="1.5" strokeLinecap="round" /></>}
      </g>
    </svg>
  );
}
