import { describe, expect, it } from 'vitest';
import { scoreTab, sortGhosts, type RawTabInput } from '../src/lib/ghosts';
import { seanceStats, seanceSuggestions } from '../src/lib/seance';

const now = Date.now();
const H = 3_600_000;
function ghosts(raws: Partial<RawTabInput>[]) {
  const all: RawTabInput[] = raws.map((r, i) => ({ id: i + 1, title: `Tab ${i}`, url: `https://s${i}.test/a`, pinned: false, audible: false, lastAccessed: now - H, windowId: 1, ...r }));
  return sortGhosts(all.map((t) => scoreTab(t, all, now)));
}

describe('seanceStats', () => {
  const g = ghosts([{ lastAccessed: now - 24 * 14 * H }, { url: 'https://d.test/', lastAccessed: now - 24 * 3 * H }, { url: 'https://d.test/?utm_source=x' }, { audible: true }, { lastAccessed: now - 2 * H }]);
  it('counts types and levels that add up to the total', () => {
    const s = seanceStats(g);
    expect(s.total).toBe(5);
    expect(Object.values(s.byType).reduce((a, b) => a + b, 0)).toBe(5);
    expect(Object.values(s.byLevel).reduce((a, b) => a + b, 0)).toBe(5);
    expect(s.duplicates).toBe(2);
    expect(s.byType.poltergeist).toBe(1);
  });
  it('finds the oldest ghost and the rounded average', () => {
    const s = seanceStats(g);
    expect(s.oldest?.ageHours).toBe(Math.max(...g.map((x) => x.ageHours)));
    expect(s.average).toBe(Math.round(g.reduce((a, x) => a + x.score, 0) / g.length));
  });
  it('an empty list is safe', () => {
    expect(seanceStats([])).toMatchObject({ total: 0, average: 0, duplicates: 0, oldest: null });
  });
});

describe('seanceSuggestions', () => {
  it('suggests banishing only the extra copies, with the number that will really close', () => {
    const s = seanceSuggestions(ghosts([{ url: 'https://d.test/' }, { url: 'https://d.test/?utm_source=x' }, { url: 'https://d.test/#top' }]));
    expect(s[0]).toMatch(/Banish 2 duplicate tabs/);
  });
  it('mentions possessed and haunted tabs and sound, in plain words', () => {
    const s = seanceSuggestions(ghosts([{ lastAccessed: now - 24 * 20 * H }, { lastAccessed: now - 24 * 9 * H }, { audible: true }]));
    expect(s.join(' ')).toMatch(/possessed/);
    expect(s.join(' ')).toMatch(/haunted/);
    expect(s.join(' ')).toMatch(/playing sound/);
  });
  it('says nothing is urgent when nothing needs doing, and stays silent for an empty list', () => {
    expect(seanceSuggestions(ghosts([{ lastAccessed: now - H }]))).toEqual(['Nothing urgent. The house is quiet.']);
    expect(seanceSuggestions([])).toEqual([]);
  });
});
