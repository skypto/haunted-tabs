// Séance "Heaviest sites": average haunt per domain, strongest first.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { scoreTab, sortGhosts, type GhostTab, type RawTabInput } from '../src/lib/ghosts';
import { hauntLevelFor } from '../src/lib/ghosts';
import { heaviestSites } from '../src/lib/seance';

const now = 1_800_000_000_000;
const H = 3_600_000;
function ghosts(rows: { host: string; ageH: number; pinned?: boolean }[]): GhostTab[] {
  const all: RawTabInput[] = rows.map((r, i) => ({
    id: i + 1, title: `Tab ${i}`, url: `https://${r.host}/page-${i}`, pinned: !!r.pinned, audible: false, lastAccessed: now - r.ageH * H, windowId: 1,
  }));
  return sortGhosts(all.map((t) => scoreTab(t, all, now)));
}

describe('heaviestSites', () => {
  it('is empty for no ghosts', () => {
    expect(heaviestSites([])).toEqual([]);
  });
  it('groups by domain, averages the scores and counts the tabs', () => {
    const g = ghosts([{ host: 'a.test', ageH: 2 }, { host: 'a.test', ageH: 300 }, { host: 'b.test', ageH: 100 }]);
    const rows = heaviestSites(g);
    const a = g.filter((x) => x.domain === 'a.test');
    expect(rows.find((r) => r.domain === 'a.test')).toMatchObject({ count: 2, average: Math.round((a[0].score + a[1].score) / 2) });
    expect(rows.find((r) => r.domain === 'b.test')?.count).toBe(1);
  });
  it('colours a site by its most haunted tab, not by the average', () => {
    const g = ghosts([{ host: 'a.test', ageH: 1 }, { host: 'a.test', ageH: 2000 }]);
    const row = heaviestSites(g)[0];
    expect(row.level).toBe(hauntLevelFor(Math.max(...g.map((x) => x.score))));
  });
  it('sorts by average, then tab count, then name, and keeps at most five', () => {
    const g = ghosts([
      { host: 'z.test', ageH: 500 }, { host: 'm.test', ageH: 500 }, { host: 'm.test', ageH: 500 },
      { host: 'c.test', ageH: 10 }, { host: 'd.test', ageH: 20 }, { host: 'e.test', ageH: 30 }, { host: 'f.test', ageH: 40 },
    ]);
    const rows = heaviestSites(g);
    expect(rows).toHaveLength(5);
    expect(rows.map((r) => r.domain).slice(0, 2)).toEqual(['m.test', 'z.test']);
  });
  it('property: at most five rows, sorted, counts never exceed the ghosts, averages within 0-100', () => {
    const row = fc.record({ host: fc.constantFrom('a.test', 'b.test', 'c.test', 'd.test', 'e.test', 'f.test', 'g.test'), ageH: fc.integer({ min: 0, max: 5000 }), pinned: fc.boolean() });
    fc.assert(fc.property(fc.array(row, { maxLength: 40 }), (rows) => {
      const g = ghosts(rows);
      const out = heaviestSites(g);
      expect(out.length).toBeLessThanOrEqual(5);
      expect(out.reduce((n, r) => n + r.count, 0)).toBeLessThanOrEqual(g.length);
      for (let i = 1; i < out.length; i++) expect(out[i - 1].average).toBeGreaterThanOrEqual(out[i].average);
      for (const r of out) { expect(r.average).toBeGreaterThanOrEqual(0); expect(r.average).toBeLessThanOrEqual(100); }
    }));
  });
});
