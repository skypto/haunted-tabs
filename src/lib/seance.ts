// Séance numbers and suggestions, derived from the same ghost list as the Haunted tab.
// Pure and rule-based: the AI only drafts the "reading"; these facts never come from a model.
import type { GhostTab } from './ghosts';
import { pickBanishable } from './banish';
import { LEVEL_ORDER, TYPE_ORDER, type HauntLevel } from './ghost-info';

export interface SeanceStats {
  total: number;
  average: number;
  duplicates: number;
  oldest: GhostTab | null;
  byType: Record<GhostTab['type'], number>;
  byLevel: Record<HauntLevel, number>;
}

export function seanceStats(ghosts: GhostTab[]): SeanceStats {
  const byType = Object.fromEntries(TYPE_ORDER.map((t) => [t, 0])) as SeanceStats['byType'];
  const byLevel = Object.fromEntries(LEVEL_ORDER.map((l) => [l, 0])) as SeanceStats['byLevel'];
  for (const g of ghosts) { byType[g.type] += 1; byLevel[g.hauntLevel] += 1; }
  const oldest = ghosts.reduce<GhostTab | null>((o, g) => (!o || g.ageHours > o.ageHours ? g : o), null);
  return {
    total: ghosts.length,
    average: ghosts.length ? Math.round(ghosts.reduce((s, g) => s + g.score, 0) / ghosts.length) : 0,
    duplicates: byType.specter,
    oldest,
    byType,
    byLevel,
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Plain next steps from the counts. Never invents anything about the pages themselves. */
export function seanceSuggestions(ghosts: GhostTab[]): string[] {
  const s = seanceStats(ghosts);
  const out: string[] = [];
  const banish = pickBanishable(ghosts).length;
  if (banish > 0) out.push(`Banish ${plural(banish, 'duplicate tab', 'duplicate tabs')} from the Haunted tab. One copy of each page is kept, and you can undo for 30 seconds.`);
  if (s.byLevel.possessed > 0) out.push(`${plural(s.byLevel.possessed, 'tab is', 'tabs are')} possessed (score 80+). Resurrect or archive ${s.byLevel.possessed === 1 ? 'it' : 'them'} first.`);
  if (s.byLevel.haunted > 0) out.push(`${plural(s.byLevel.haunted, 'tab is', 'tabs are')} haunted (score 55–79) and going stale. Skim for anything you still need.`);
  if (s.byType.poltergeist > 0) out.push(`${plural(s.byType.poltergeist, 'tab is', 'tabs are')} playing sound. Find ${s.byType.poltergeist === 1 ? 'it' : 'them'} and pause or close.`);
  if (out.length === 0 && s.total > 0) out.push('Nothing urgent. The house is quiet.');
  return out;
}
