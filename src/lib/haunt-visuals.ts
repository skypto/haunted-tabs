// Haunting visuals as pure data, so the mapping from design-theme.md is testable.
// CSS reads these through CSS variables / data attributes; the rules live in haunted.css.
import type { Settings } from './storage';

export type Intensity = Settings['intensity'];
export const INTENSITIES: Intensity[] = ['calm', 'spooky', 'possessed'];
export const INTENSITY_LABEL: Record<Intensity, string> = { calm: 'Calm', spooky: 'Spooky', possessed: 'Possessed' };

/** Haunt score -> ghost opacity (design-theme.md). Applies to emoji, title and card fill only. */
export function ghostOpacity(score: number): number {
  if (score >= 80) return 0.55;
  if (score >= 55) return 0.7;
  if (score >= 30) return 0.85;
  return 1;
}
