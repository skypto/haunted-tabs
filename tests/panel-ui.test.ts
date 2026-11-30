// New side-panel UI logic: tabs, grouping, search, banish choice, ghost icons, guide definitions.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { scoreTab, sortGhosts, type GhostTab, type RawTabInput } from '../src/lib/ghosts';
import { DEFAULT_TAB, PANEL_TABS, moveTab, parseTab } from '../src/lib/panel-tabs';
import { DEFAULT_PANEL_STATE, normalizePanelState } from '../src/lib/panel-state';
import { CALM_COLLAPSE_THRESHOLD, defaultCollapsed, groupByLevel } from '../src/lib/group-ghosts';
import { matchesQuery } from '../src/lib/ghost-search';
import { pickBanishable } from '../src/lib/banish';
import { ghostIconSpec } from '../src/lib/ghost-icon';
import { LEVEL_INFO, LEVEL_ORDER, TYPE_INFO, TYPE_ORDER, TYPE_PRECEDENCE } from '../src/lib/ghost-info';
import { buildDigest } from '../src/lib/ai';

const now = Date.now();
const H = 3_600_000;
function ghosts(raws: Partial<RawTabInput>[]): GhostTab[] {
  const all: RawTabInput[] = raws.map((r, i) => ({ id: i + 1, title: `Tab ${i}`, url: `https://s${i}.test/a`, pinned: false, audible: false, lastAccessed: now - H, windowId: 1, ...r }));
  return sortGhosts(all.map((t) => scoreTab(t, all, now)));
}

describe('panel tabs', () => {
  it('are Ghosts · Séance · Graveyard and open on Ghosts', () => {
    expect(PANEL_TABS.map((t) => t.label)).toEqual(['Ghosts', 'Séance', 'Graveyard']);
    expect(DEFAULT_TAB).toBe('ghosts');
  });
  it('parseTab accepts known ids, still accepts the old name "haunted", and falls back to Ghosts', () => {
    expect(parseTab('haunted')).toBe('ghosts');
    expect(parseTab('seance')).toBe('seance');
    expect(parseTab('graveyard')).toBe('graveyard');
    expect(parseTab('nonsense')).toBe('ghosts');
    expect(parseTab(null)).toBe('ghosts');
    expect(parseTab(undefined)).toBe('ghosts');
  });
  it('arrow keys wrap, Home/End jump, other keys do nothing', () => {
    expect(moveTab('ghosts', 'ArrowRight')).toBe('seance');
    expect(moveTab('graveyard', 'ArrowRight')).toBe('ghosts');
    expect(moveTab('ghosts', 'ArrowLeft')).toBe('graveyard');
    expect(moveTab('seance', 'Home')).toBe('ghosts');
    expect(moveTab('seance', 'End')).toBe('graveyard');
    expect(moveTab('seance', 'Enter')).toBeNull();
  });
});

describe('grouping by haunt level', () => {
  const mixed = ghosts([
    { lastAccessed: now - 24 * 14 * H }, { lastAccessed: now - 24 * 9 * H }, { lastAccessed: now - 30 * H },
    { lastAccessed: now - 5 * H }, { lastAccessed: now - 2 * H },
  ]);
  it('lists possessed, haunted, eerie, calm in that order and drops empty groups', () => {
    const levels = groupByLevel(mixed).map((g) => g.level);
    expect(levels).toEqual([...LEVEL_ORDER].filter((l) => levels.includes(l)));
    expect(groupByLevel(ghosts([{ lastAccessed: now - H }])).map((g) => g.level)).toEqual(['calm']);
  });
  it('property: reading the groups top to bottom gives exactly the flat score-sorted order', () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 24 * 40 }), { minLength: 1, maxLength: 30 }), fc.array(fc.boolean(), { maxLength: 30 }), (ages, pins) => {
      const list = ghosts(ages.map((a, i) => ({ lastAccessed: now - a * H, pinned: pins[i] ?? false })));
      const flat = groupByLevel(list).flatMap((g) => g.ghosts.map((x) => x.id));
      return JSON.stringify(flat) === JSON.stringify(list.map((x) => x.id));
    }));
  });
  it('Calm collapses only above 8 cards and only when other groups exist', () => {
    const calm = (n: number) => ghosts(Array.from({ length: n }, () => ({ lastAccessed: now - H })));
    const old = { lastAccessed: now - 24 * 14 * H };
    const withOthers = (n: number) => groupByLevel([...ghosts([old]), ...calm(n)]);
    const calmOf = (gs: ReturnType<typeof groupByLevel>) => gs.find((g) => g.level === 'calm')!;
    expect(CALM_COLLAPSE_THRESHOLD).toBe(8);
    expect(defaultCollapsed(calmOf(withOthers(8)), withOthers(8))).toBe(false);
    expect(defaultCollapsed(calmOf(withOthers(9)), withOthers(9))).toBe(true);
    const onlyCalm = groupByLevel(calm(30));
    expect(defaultCollapsed(onlyCalm[0], onlyCalm)).toBe(false); // everything calm: never hide the whole list
    const w = withOthers(20);
    expect(defaultCollapsed(w.find((g) => g.level === 'possessed')!, w)).toBe(false);
  });
});

describe('search', () => {
  const g = { title: 'Pull request #482 · haunted-tabs', domain: 'github.com' };
  it('matches title, domain and summary, case-insensitively, all words required', () => {
    expect(matchesQuery(g, 'Pull request — going stale', 'GITHUB')).toBe(true);
    expect(matchesQuery(g, 'Pull request — going stale', 'stale request')).toBe(true);
    expect(matchesQuery(g, 'Pull request — going stale', 'stale youtube')).toBe(false);
  });
  it('an empty or blank query matches everything', () => {
    expect(matchesQuery(g, '', '')).toBe(true);
    expect(matchesQuery(g, '', '   ')).toBe(true);
  });
});

describe('banish choice (unchanged rule: one survivor per duplicate page)', () => {
  it('three copies close two and keep the most recently used', () => {
    const list = ghosts([
      { url: 'https://a.test/x', lastAccessed: now - 5 * H }, { url: 'https://a.test/x?utm_source=m', lastAccessed: now - 1 * H }, { url: 'https://www.a.test/x/#top', lastAccessed: now - 9 * H },
    ]);
    const closed = pickBanishable(list);
    expect(closed).toHaveLength(2);
    expect(list.find((x) => !closed.includes(x))?.lastAccessed).toBe(now - 1 * H);
  });
  it('different pages and non-duplicates are never banished', () => {
    expect(pickBanishable(ghosts([{ url: 'https://a.test/1' }, { url: 'https://a.test/2' }, { url: 'https://b.test/', audible: true }]))).toEqual([]);
  });
});

describe('ghost icons', () => {
  it('each type has its own accessory and each level its own face', () => {
    expect(TYPE_ORDER.map((t) => ghostIconSpec(t, 'calm').accessory)).toEqual(['wisp', 'twin', 'jolt', 'pin']);
    expect(LEVEL_ORDER.map((l) => ghostIconSpec('wraith', l).face)).toEqual(['possessed', 'hollow', 'wide', 'smile']);
  });
  it('glow follows the level; only the poltergeist tilts; only the shade is dark', () => {
    expect(ghostIconSpec('wraith', 'possessed').glow).toBe('red');
    expect(ghostIconSpec('wraith', 'haunted').glow).toBe('orange');
    expect(ghostIconSpec('wraith', 'eerie').glow).toBe('none');
    expect(TYPE_ORDER.filter((t) => ghostIconSpec(t, 'calm').tilt)).toEqual(['poltergeist']);
    expect(TYPE_ORDER.filter((t) => ghostIconSpec(t, 'calm').dark)).toEqual(['shade']);
  });
  it('all 16 type x level combinations are distinct', () => {
    const keys = new Set(TYPE_ORDER.flatMap((t) => LEVEL_ORDER.map((l) => JSON.stringify(ghostIconSpec(t, l)))));
    expect(keys.size).toBe(16); // accessory (by type) x face (by level) never collide
  });
});

describe('quick guide wording matches the spec', () => {
  it('Wraith is the default type; precedence is Specter > Poltergeist > Shade > Wraith', () => {
    expect(TYPE_INFO.wraith.definition).toMatch(/default type/i);
    expect(TYPE_INFO.wraith.definition).not.toMatch(/24/); // the old "unclicked >24h" wording is gone
    expect(TYPE_PRECEDENCE).toBe('Specter, then Poltergeist, then Shade, then Wraith.');
    expect(TYPE_INFO.shade.definition).toMatch(/7 days/);
    expect(TYPE_INFO.poltergeist.definition).toMatch(/audio/);
    expect(TYPE_INFO.specter.definition).toMatch(/same page/);
  });
  it('level ranges match the thresholds in hauntLevelFor', () => {
    expect(LEVEL_ORDER.map((l) => LEVEL_INFO[l].range)).toEqual(['80–100', '55–79', '30–54', '0–29']);
  });
});

describe('digest sentence', () => {
  it('cuts a very long oldest title instead of quoting it in full', () => {
    const long = 'x'.repeat(200);
    const text = buildDigest(ghosts([{ title: long, lastAccessed: now - 24 * 3 * H }]));
    expect(text).not.toContain(long);
    expect(text).toContain('…');
    expect(text).toContain('You have 1 ghost');
  });
});

describe('remembered panel state (R20) and density (R19)', () => {
  it('defaults: Ghosts tab, all types, nothing overridden, comfortable', () => {
    expect(normalizePanelState(undefined)).toEqual(DEFAULT_PANEL_STATE);
    expect(DEFAULT_PANEL_STATE).toEqual({ tab: 'ghosts', filter: 'all', open: {}, density: 'comfortable' });
  });
  it('keeps valid values', () => {
    const s = normalizePanelState({ tab: 'seance', filter: 'specter', open: { calm: true, haunted: false }, density: 'compact' });
    expect(s).toEqual({ tab: 'seance', filter: 'specter', open: { calm: true, haunted: false }, density: 'compact' });
  });
  it('an old saved tab name still works', () => {
    expect(normalizePanelState({ tab: 'haunted' }).tab).toBe('ghosts');
  });
  it('drops anything invalid instead of breaking the panel', () => {
    const s = normalizePanelState({ tab: 42, filter: 'dragon', open: { calm: 'yes', nonsense: true }, density: 'huge', extra: 1 });
    expect(s).toEqual(DEFAULT_PANEL_STATE);
    expect(normalizePanelState('garbage')).toEqual(DEFAULT_PANEL_STATE);
    expect(normalizePanelState(null)).toEqual(DEFAULT_PANEL_STATE);
  });
  it('never stores the search text or the Settings view', () => {
    const keys = Object.keys(normalizePanelState({ query: 'secret', settingsOpen: true }));
    expect(keys.sort()).toEqual(['density', 'filter', 'open', 'tab']);
  });
  it('property: any junk input normalises to a valid state', () => {
    fc.assert(fc.property(fc.anything(), (x) => {
      const s = normalizePanelState(x);
      return ['ghosts', 'seance', 'graveyard'].includes(s.tab) && ['all', 'wraith', 'specter', 'poltergeist', 'shade'].includes(s.filter) && ['comfortable', 'compact'].includes(s.density);
    }));
  });
});
