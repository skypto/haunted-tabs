// Group the score-sorted ghost list by haunt level. Groups are score bands, so reading the
// groups top to bottom gives exactly the same order as the flat list.
import type { GhostTab } from './ghosts';
import { LEVEL_INFO, LEVEL_ORDER, type HauntLevel } from './ghost-info';

export interface GhostGroup { level: HauntLevel; label: string; range: string; ghosts: GhostTab[] }
/** The Calm group starts collapsed when it has more than this many cards. */
export const CALM_COLLAPSE_THRESHOLD = 8;

export function groupByLevel(ghosts: GhostTab[]): GhostGroup[] {
  return LEVEL_ORDER
    .map((level) => ({ level, label: LEVEL_INFO[level].label, range: LEVEL_INFO[level].range, ghosts: ghosts.filter((g) => g.hauntLevel === level) }))
    .filter((g) => g.ghosts.length > 0);
}
/**
 * Calm starts collapsed when it has more than 8 cards AND other groups exist. If every tab is calm
 * the list stays open: a first impression of one collapsed header would hide all the ghosts.
 */
export function defaultCollapsed(group: GhostGroup, all: GhostGroup[]): boolean {
  return group.level === 'calm' && group.ghosts.length > CALM_COLLAPSE_THRESHOLD && all.length > 1;
}
