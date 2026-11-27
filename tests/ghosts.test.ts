// Haunted Tabs — ghost scoring tests (Vitest + fast-check).
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { scoreTab, classifyGhost, hauntLevelFor, type RawTabInput } from '../src/lib/ghosts';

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
});
