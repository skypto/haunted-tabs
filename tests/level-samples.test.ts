import { describe, expect, it } from 'vitest';
import { LEVEL_SAMPLES } from '../src/lib/level-samples';
import { hauntLevelFor } from '../src/lib/ghosts';

describe('level preview samples', () => {
  it('has exactly one sample per haunt level, in order', () => {
    expect(LEVEL_SAMPLES.map((g) => g.hauntLevel)).toEqual(['calm', 'eerie', 'haunted', 'possessed']);
  });
  it('each stored level agrees with the real scoring thresholds', () => {
    for (const g of LEVEL_SAMPLES) expect(hauntLevelFor(g.score)).toBe(g.hauntLevel);
  });
  it('samples are labelled and cannot be mistaken for real tabs', () => {
    for (const g of LEVEL_SAMPLES) {
      expect(g.title.startsWith('Sample:')).toBe(true);
      expect(g.id).toBeLessThan(0);
    }
  });
});
