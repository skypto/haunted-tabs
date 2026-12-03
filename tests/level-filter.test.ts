// Haunt-level filter row: counts and matching. It only narrows the list; order and scores never change.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { scoreTab, sortGhosts, type GhostTab, type RawTabInput } from '../src/lib/ghosts';
import { groupByLevel } from '../src/lib/group-ghosts';
import { countByLevel, matchesLevel, type LevelChoice } from '../src/lib/ghost-search';

const now = 1_800_000_000_000;
const H = 3_600_000;
function ghosts(ages: number[]): GhostTab[] {
  const all: RawTabInput[] = ages.map((a, i) => ({ id: i + 1, title: `T${i}`, url: `https://s${i}.test/`, pinned: false, audible: false, lastAccessed: now - a * H, windowId: 1 }));
  return sortGhosts(all.map((t) => scoreTab(t, all, now)));
}
const LEVELS: LevelChoice[] = ['all', 'possessed', 'haunted', 'eerie', 'calm'];

describe('haunt-level filter', () => {
  it('"all" matches everything and a level matches only that level', () => {
    const g = ghosts([1, 30, 100, 400, 3000]);
    expect(g.every((x) => matchesLevel(x, 'all'))).toBe(true);
    for (const lv of LEVELS.slice(1)) for (const x of g.filter((y) => matchesLevel(y, lv))) expect(x.hauntLevel).toBe(lv);
  });
  it('counts add up: the four levels sum to "all"', () => {
    const c = countByLevel(ghosts([1, 30, 100, 400, 3000, 5]));
    expect(c.all).toBe(6);
    expect(c.calm + c.eerie + c.haunted + c.possessed).toBe(6);
  });
  it('an empty list gives zero everywhere', () => {
    expect(countByLevel([])).toEqual({ all: 0, calm: 0, eerie: 0, haunted: 0, possessed: 0 });
  });
  it('property: filtering keeps the score order, never adds ghosts, and one level means at most one group', () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 6000 }), { maxLength: 40 }), fc.constantFrom(...LEVELS), (ages, lv) => {
      const g = ghosts(ages);
      const shown = g.filter((x) => matchesLevel(x, lv));
      expect(shown.length).toBeLessThanOrEqual(g.length);
      for (let i = 1; i < shown.length; i++) expect(shown[i - 1].score).toBeGreaterThanOrEqual(shown[i].score);
      if (lv !== 'all') expect(groupByLevel(shown).length).toBeLessThanOrEqual(1);
      expect(shown.length).toBe(countByLevel(g)[lv]);
    }));
  });
});
