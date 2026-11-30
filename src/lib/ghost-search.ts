// Search box matcher: every word must appear in the title, domain or summary (case-insensitive).
import type { GhostTab } from './ghosts';

export function matchesQuery(g: Pick<GhostTab, 'title' | 'domain'>, summary: string, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = `${g.title} ${g.domain} ${summary}`.toLowerCase();
  return words.every((w) => hay.includes(w));
}
