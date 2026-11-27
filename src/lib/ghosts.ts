// Haunted Tabs — ghost scoring. Pure functions, no chrome.* calls,
// so they are unit-testable in Vitest and reusable in the web demo.
export type GhostType = 'wraith' | 'specter' | 'poltergeist' | 'shade';

export interface RawTabInput {
  id: number;
  title: string;
  url: string;
  pinned: boolean;
  audible: boolean;
  /** ms epoch of last access (chrome.tabs.Tab.lastAccessed) */
  lastAccessed: number;
  windowId: number;
}

export interface GhostTab extends RawTabInput {
  ageHours: number;
  score: number; // 0–100, clamped
  type: GhostType;
  hauntLevel: 'calm' | 'eerie' | 'haunted' | 'possessed';
  duplicateOfId: number | null;
  domain: string;
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.split('/')[0] ?? url;
  }
}

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function ageScore(ageHours: number): number {
  // Saturating ramp (avoids every old tab hitting 100):
  // 3h ≈ 18, 24h ≈ 35, 72h ≈ 55, 7d ≈ 71, 12d ≈ 79.
  // Formula: 15 + 80 * age / (age + 72).
  if (ageHours <= 0) return 0;
  return 15 + (80 * ageHours) / (ageHours + 72);
}

/** Precedence: Specter (duplicate) > Poltergeist (audible) > Shade (pinned >7d) > Wraith. */
export function classifyGhost(input: RawTabInput, isDuplicate: boolean, now = Date.now()): GhostType {
  const ageHours = (now - input.lastAccessed) / 3_600_000;
  if (isDuplicate) return 'specter';
  if (input.audible) return 'poltergeist';
  if (input.pinned && ageHours > 24 * 7) return 'shade';
  return 'wraith';
}

export function hauntLevelFor(score: number): GhostTab['hauntLevel'] {
  if (score >= 80) return 'possessed';
  if (score >= 55) return 'haunted';
  if (score >= 30) return 'eerie';
  return 'calm';
}

/** Score one tab against the full tab list (for duplicate detection). */
export function scoreTab(input: RawTabInput, all: RawTabInput[], now = Date.now()): GhostTab {
  const ageHours = Math.max(0, (now - input.lastAccessed) / 3_600_000);
  const urlKey = input.url.split('#')[0];
  const dup = all.find((t) => t.id !== input.id && t.url.split('#')[0] === urlKey);
  const isDuplicate = Boolean(dup);

  let score = ageScore(ageHours);
  if (isDuplicate) score += 18;
  if (input.audible) score += 15;
  if (input.pinned && ageHours > 24 * 7) score += 12;
  if (input.pinned) score -= 8; // pinned tabs are intentional — a little less haunted
  if (!input.title) score += 5;

  const type = classifyGhost(input, isDuplicate, now);
  const finalScore = clampScore(score);
  return {
    ...input,
    ageHours: Math.round(ageHours * 10) / 10,
    score: finalScore,
    type,
    hauntLevel: hauntLevelFor(finalScore),
    duplicateOfId: dup ? dup.id : null,
    domain: domainOf(input.url),
  };
}

/** Most haunted first. Ties break by age (older first). Does not mutate the input. */
export function sortGhosts(ghosts: GhostTab[]): GhostTab[] {
  return [...ghosts].sort((a, b) => b.score - a.score || b.ageHours - a.ageHours);
}
