// Search box matcher: every word must appear in the title, domain or summary (case-insensitive).
import type { GhostTab } from './ghosts';

export function matchesQuery(g: Pick<GhostTab, 'title' | 'domain'>, summary: string, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = `${g.title} ${g.domain} ${summary}`.toLowerCase();
  return words.every((w) => hay.includes(w));
}

export type LevelChoice = 'all' | GhostTab['hauntLevel'];
/** Haunt-level chip: 'all' shows everything, otherwise only ghosts of that level. */
export function matchesLevel(g: Pick<GhostTab, 'hauntLevel'>, level: LevelChoice): boolean {
  return level === 'all' || g.hauntLevel === level;
}
/** Chip counts: 'all' is the total, the four levels add up to it. */
export function countByLevel(ghosts: Pick<GhostTab, 'hauntLevel'>[]): Record<LevelChoice, number> {
  const c: Record<LevelChoice, number> = { all: ghosts.length, calm: 0, eerie: 0, haunted: 0, possessed: 0 };
  for (const g of ghosts) c[g.hauntLevel] += 1;
  return c;
}
