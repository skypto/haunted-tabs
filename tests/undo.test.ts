import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { freshEntries, nextUndoGroup, secondsLeft, UNDO_TTL_MS, type ClosedEntry } from '../src/lib/undo';

const e = (closedAt: number, url = `https://x.test/${closedAt}`, batchId?: string): ClosedEntry => ({ url, title: 't', closedAt, ...(batchId ? { batchId } : {}) });
const NOW = 1_000_000;

describe('undo stack', () => {
  it('keeps entries inside 30s and drops older ones', () => {
    const stack = [e(NOW - 31_000), e(NOW - 29_999), e(NOW - 1_000)];
    expect(freshEntries(stack, NOW)).toHaveLength(2);
    expect(freshEntries([e(NOW - UNDO_TTL_MS)], NOW)).toHaveLength(0);
  });
  it('a single exorcism restores just that tab', () => {
    const { restore, remaining } = nextUndoGroup([e(NOW - 5000, 'a'), e(NOW - 1000, 'b')], NOW);
    expect(restore.map((x) => x.url)).toEqual(['b']);
    expect(remaining.map((x) => x.url)).toEqual(['a']);
  });
  it('a banish group restores all its tabs with one undo and leaves other entries', () => {
    const stack = [e(NOW - 9000, 'solo'), e(NOW - 3000, 'd1', 'B'), e(NOW - 2900, 'd2', 'B'), e(NOW - 2800, 'd3', 'B')];
    const { restore, remaining } = nextUndoGroup(stack, NOW);
    expect(restore.map((x) => x.url)).toEqual(['d1', 'd2', 'd3']);
    expect(remaining.map((x) => x.url)).toEqual(['solo']);
  });
  it('never restores an expired entry, even if it is the only one', () => {
    expect(nextUndoGroup([e(NOW - 45_000, 'old')], NOW)).toEqual({ restore: [], remaining: [] });
  });
  it('counts seconds left from the oldest entry of the group, never below 0', () => {
    expect(secondsLeft([e(NOW - 10_000)], NOW)).toBe(20);
    expect(secondsLeft([e(NOW - 10_000), e(NOW - 2_000)], NOW)).toBe(20);
    expect(secondsLeft([e(NOW - 99_000)], NOW)).toBe(0);
    expect(secondsLeft([], NOW)).toBe(0);
  });
  it('property: nothing older than 30s is ever restored or kept', () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 120_000 }), { maxLength: 12 }), (ages) => {
      const stack = ages.map((a, i) => e(NOW - a, `u${i}`, i % 3 === 0 ? 'B' : undefined));
      const { restore, remaining } = nextUndoGroup(stack, NOW);
      return [...restore, ...remaining].every((x) => NOW - x.closedAt < UNDO_TTL_MS);
    }));
  });
});
