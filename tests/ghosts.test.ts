// Haunted Tabs — ghost scoring tests (Vitest + fast-check).
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { scoreTab, classifyGhost, hauntLevelFor, sortGhosts, domainOf, duplicateKey, type RawTabInput } from '../src/lib/ghosts';

const now = Date.now();
function tab(over: Partial<RawTabInput> = {}): RawTabInput {
  return {
    id: 1, title: 'Example', url: 'https://example.test/a',
    pinned: false, audible: false, lastAccessed: now - 3_600_000, windowId: 1, ...over,
  };
}

describe('scoreTab', () => {
  it('scores an old tab higher than a new tab (same other inputs)', () => {
    const oldT = scoreTab(tab({ lastAccessed: now - 24 * 9 * 3_600_000 }), [tab({ lastAccessed: now - 24 * 9 * 3_600_000 })], now);
    const newT = scoreTab(tab({ lastAccessed: now - 3_600_000 }), [tab({ lastAccessed: now - 3_600_000 })], now);
    expect(oldT.score).toBeGreaterThan(newT.score);
  });

  it('detects duplicates as Specters', () => {
    const a = tab({ id: 1 });
    const b = tab({ id: 2 });
    const scored = scoreTab(b, [a, b], now);
    expect(scored.type).toBe('specter');
    expect(scored.duplicateOfId).toBe(1);
  });

  it('classifies a pinned tab forgotten >7 days as a Shade', () => {
    const t = tab({ pinned: true, lastAccessed: now - 24 * 8 * 3_600_000 });
    expect(classifyGhost(t, false)).toBe('shade');
    expect(scoreTab(t, [t], now).type).toBe('shade');
  });

  it('classifies an audible tab as a Poltergeist', () => {
    expect(classifyGhost(tab({ audible: true }), false)).toBe('poltergeist');
  });

  it('clamps scores to 0–100', () => {
    const ancient = tab({ lastAccessed: now - 365 * 24 * 3_600_000, audible: true });
    const s = scoreTab(ancient, [ancient, tab({ id: 2, url: 'https://example.test/a' })], now);
    expect(s.score).toBeLessThanOrEqual(100);
    expect(s.score).toBeGreaterThanOrEqual(0);
  });

  it('haunt levels follow the thresholds', () => {
    expect(hauntLevelFor(10)).toBe('calm');
    expect(hauntLevelFor(40)).toBe('eerie');
    expect(hauntLevelFor(60)).toBe('haunted');
    expect(hauntLevelFor(90)).toBe('possessed');
  });

  it('property: score is monotonic with age (fast-check)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 24 * 30 }), fc.integer({ min: 0, max: 24 * 30 }), (h1, h2) => {
        const younger = Math.min(h1, h2);
        const older = Math.max(h1, h2);
        const a = scoreTab(tab({ lastAccessed: now - younger * 3_600_000 }), [tab({ lastAccessed: now - younger * 3_600_000 })], now);
        const b = scoreTab(tab({ lastAccessed: now - older * 3_600_000 }), [tab({ lastAccessed: now - older * 3_600_000 })], now);
        return b.score >= a.score;
      }),
      { numRuns: 100 },
    );
  });
  it('matches the spec age ramp: 3h≈18, 24h≈35, 72h≈55, 12d≈79', () => {
    const at = (h: number) => scoreTab(tab({ lastAccessed: now - h * 3_600_000 }), [], now).score;
    expect(at(3)).toBe(18);
    expect(at(24)).toBe(35);
    expect(at(72)).toBe(55);
    expect(at(24 * 12)).toBe(79);
  });
  it('applies duplicate +18, audible +15, untitled +5, pinned −8, pinned>7d +12', () => {
    const base = (over: Partial<RawTabInput>, all: RawTabInput[] = []) =>
      scoreTab(tab({ lastAccessed: now - 72 * 3_600_000, ...over }), all, now).score; // base 55
    expect(base({})).toBe(55);
    expect(base({ id: 1 }, [tab({ id: 2 })])).toBe(73);
    expect(base({ audible: true })).toBe(70);
    expect(base({ title: '' })).toBe(60);
    expect(base({ pinned: true })).toBe(47);
    // 8 days pinned: ramp 15+80*192/264 = 73.2, +12 −8 = 77.2
    expect(base({ pinned: true, lastAccessed: now - 192 * 3_600_000 })).toBe(77);
  });
  it('type precedence: specter > poltergeist > shade > wraith', () => {
    const old = now - 24 * 9 * 3_600_000;
    const t = tab({ audible: true, pinned: true, lastAccessed: old });
    expect(classifyGhost(t, true, now)).toBe('specter');
    expect(classifyGhost(t, false, now)).toBe('poltergeist');
    expect(classifyGhost({ ...t, audible: false }, false, now)).toBe('shade');
    expect(classifyGhost({ ...t, audible: false, pinned: false }, false, now)).toBe('wraith');
    expect(classifyGhost(tab({ pinned: true }), false, now)).toBe('wraith');
  });
  it('haunt level boundaries: 29/30, 54/55, 79/80', () => {
    expect(hauntLevelFor(29)).toBe('calm');
    expect(hauntLevelFor(30)).toBe('eerie');
    expect(hauntLevelFor(54)).toBe('eerie');
    expect(hauntLevelFor(55)).toBe('haunted');
    expect(hauntLevelFor(79)).toBe('haunted');
    expect(hauntLevelFor(80)).toBe('possessed');
  });
  it('sortGhosts orders by score descending without mutating input', () => {
    const all = [tab({ id: 1, lastAccessed: now - 3_600_000 }), tab({ id: 2, url: 'https://x.test/', lastAccessed: now - 240 * 3_600_000 })];
    const scored = all.map((t) => scoreTab(t, all, now));
    const copy = [...scored];
    const sorted = sortGhosts(scored);
    expect(sorted.map((g) => g.id)).toEqual([2, 1]);
    expect(scored).toEqual(copy);
  });
  it('domainOf strips www and tolerates bad URLs', () => {
    expect(domainOf('https://www.example.com/a?b=1')).toBe('example.com');
    expect(domainOf('not a url')).toBe('not a url');
  });
  it('property: score is always within 0–100 for any input', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 24 * 800 }), fc.boolean(), fc.boolean(), fc.string(), (h, pinned, audible, title) => {
        const t = tab({ lastAccessed: now - h * 3_600_000, pinned, audible, title });
        const s = scoreTab(t, [t, { ...t, id: 2 }], now).score;
        return Number.isInteger(s) && s >= 0 && s <= 100;
      }),
      { numRuns: 200 },
    );
  });
  it('property: monotonic with age when pinned/audible/title/duplicate are fixed', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 24 * 60 }), fc.integer({ min: 0, max: 24 * 60 }),
        fc.boolean(), fc.boolean(), fc.string(), fc.boolean(),
        (h1, h2, pinned, audible, title, dup) => {
          const mk = (h: number) => {
            const t = tab({ lastAccessed: now - h * 3_600_000, pinned, audible, title });
            return scoreTab(t, dup ? [t, { ...t, id: 2 }] : [t], now).score;
          };
          return mk(Math.max(h1, h2)) >= mk(Math.min(h1, h2));
        },
      ),
      { numRuns: 300 },
    );
  });
});

describe('duplicateKey', () => {
  const same = (a: string, b: string) => duplicateKey(a) === duplicateKey(b);
  it('treats the Yahoo redirect (guccounter) as the same page', () => {
    expect(same('https://ca.yahoo.com/?p=us&guccounter=1', 'https://ca.yahoo.com/?p=us')).toBe(true);
  });
  it('ignores fragment, trailing slash, www, scheme, host case, param order, tracking params', () => {
    expect(same('https://www.Example.test/a/#x', 'http://example.test/a')).toBe(true);
    expect(same('https://e.test/p?b=2&a=1', 'https://e.test/p?a=1&b=2')).toBe(true);
    expect(same('https://e.test/p?utm_source=x&id=7', 'https://e.test/p?id=7&gclid=abc')).toBe(true);
  });
  it('keeps real differences: other query params, different paths, different hosts', () => {
    expect(same('https://e.test/search?q=a', 'https://e.test/search?q=b')).toBe(false);
    expect(same('https://youtube.com/watch?v=1', 'https://youtube.com/watch?v=2')).toBe(false);
    expect(same('https://e.test/a', 'https://e.test/b')).toBe(false);
    expect(same('https://a.e.test/', 'https://b.e.test/')).toBe(false);
  });
  it('scoreTab flags the Yahoo pair as Specters', () => {
    const a = tab({ id: 1, url: 'https://ca.yahoo.com/?p=us&guccounter=1' });
    const b = tab({ id: 2, url: 'https://ca.yahoo.com/?p=us' });
    expect(scoreTab(a, [a, b], now).type).toBe('specter');
    expect(scoreTab(b, [a, b], now).type).toBe('specter');
  });
});
