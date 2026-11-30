// Which tabs "Banish all duplicates" closes: every duplicate except one survivor per page
// (the most recently used), so banishing never removes the last copy. Unchanged rule, now testable.
import { duplicateKey, type GhostTab } from './ghosts';

export function pickBanishable(ghosts: GhostTab[]): GhostTab[] {
  const keep = new Map<string, GhostTab>();
  for (const g of ghosts) {
    if (g.type !== 'specter') continue;
    const key = duplicateKey(g.url);
    const cur = keep.get(key);
    if (!cur || g.lastAccessed > cur.lastAccessed) keep.set(key, g);
  }
  return ghosts.filter((g) => g.type === 'specter' && keep.get(duplicateKey(g.url))?.id !== g.id);
}
