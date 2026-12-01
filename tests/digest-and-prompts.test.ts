// Digest, grouping helper, prompt helpers and the digest refresh (cache, cooldown, off switch).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scoreTab, type GhostTab, type RawTabInput } from '../src/lib/ghosts';
import { buildDigest, groupSimilar, ruleResult } from '../src/lib/ai';
import { MAX_ALL_TABS, MAX_AI_TABS, buildDigestRequest, cleanSummary } from '../src/lib/ai/prompts';
import { clearAiCache, getAiStatus, refreshDigest } from '../src/lib/ai/refresh';
import { DEFAULT_SETTINGS, setStored } from '../src/lib/storage';

const now = Date.now();
const H = 3_600_000;
function ghosts(raws: Partial<RawTabInput>[]): GhostTab[] {
  const all: RawTabInput[] = raws.map((r, i) => ({ id: i + 1, title: `Tab ${i}`, url: `https://s${i}.test/a`, pinned: false, audible: false, lastAccessed: now - H, windowId: 1, ...r }));
  return all.map((t) => scoreTab(t, all, now));
}
afterEach(() => vi.unstubAllGlobals());

describe('buildDigest', () => {
  it('an empty list says the house is quiet', () => {
    expect(buildDigest([])).toBe('The house is quiet. No ghosts tonight.');
  });
  it('counts ghosts, the average and the oldest tab in hours', () => {
    const t = buildDigest(ghosts([{ lastAccessed: now - 24 * 3 * H, title: 'Old one' }, { lastAccessed: now - H }]));
    expect(t).toMatch(/You have 2 ghosts \(average haunt \d+\/100\)/);
    expect(t).toContain('Oldest is "Old one" from 72 hours ago');
  });
  it('offers the duplicate advice only when there are duplicates', () => {
    const withDupes = buildDigest(ghosts([{ url: 'https://d.test/' }, { url: 'https://d.test/?utm_source=x' }]));
    expect(withDupes).toContain('2 duplicates');
    expect(withDupes).toContain('exorcising the duplicates');
    const none = buildDigest(ghosts([{ url: 'https://a.test/' }, { url: 'https://b.test/' }]));
    expect(none).toContain('0 duplicates');
    expect(none).not.toContain('exorcising the duplicates');
    expect(none).toContain('Consider resurrecting the oldest');
  });
  it('uses singular grammar for one ghost ("1 ghost") and for one duplicate', () => {
    expect(buildDigest(ghosts([{}]))).toMatch(/You have 1 ghost \(/);
    const one = ghosts([{}, { url: 'https://b.test/' }]).map((g, i) => (i === 0 ? { ...g, type: 'specter' as const } : g));
    expect(buildDigest(one)).toContain('1 duplicate.');
  });
  it('cuts a very long oldest title instead of quoting it in full', () => {
    const t = buildDigest(ghosts([{ title: 'z'.repeat(300), lastAccessed: now - 5 * H }]));
    expect(t).not.toContain('z'.repeat(100));
    expect(t).toContain('…');
  });
});

describe('groupSimilar', () => {
  it('groups tabs from the same site with the same first two title words', () => {
    const g = ghosts([
      { url: 'https://docs.test/a', title: 'API reference: tabs' }, { url: 'https://docs.test/b', title: 'API reference: windows' },
      { url: 'https://docs.test/c', title: 'Billing overview' }, { url: 'https://other.test/', title: 'API reference: tabs' },
    ]);
    const groups = [...groupSimilar(g).values()].map((l) => l.map((x) => x.id).sort());
    expect(groups).toContainEqual([1, 2]);
    expect(groups).toContainEqual([3]);
    expect(groups).toContainEqual([4]);
    expect(groups).toHaveLength(3);
  });
  it('an empty list has no groups', () => {
    expect(groupSimilar([]).size).toBe(0);
  });
});

describe('ruleResult', () => {
  it('is always rule-based, never an AI label, and uses the whole list for the same-site count', () => {
    const g = ghosts([{ url: 'https://same.test/1' }, { url: 'https://same.test/2' }]);
    const r = ruleResult(g[0], g);
    expect(r.source).toBe('rule-based');
    expect(r.detail).toBeUndefined();
    expect(r.text).toContain('(+1 more on this site)');
    expect(ruleResult(g[0]).text).not.toContain('more on this site');
  });
});

describe('prompt helpers', () => {
  it('coverage limits: 20 per batch, 100 tabs at most', () => {
    expect(MAX_AI_TABS).toBe(20);
    expect(MAX_ALL_TABS).toBe(100);
  });
  it('cleanSummary strips bullets, quotes, control characters and extra spaces', () => {
    expect(cleanSummary('  - "A  tidy\n  line"  ')).toBe('A tidy line');
    expect(cleanSummary('• Bullet')).toBe('Bullet');
    expect(cleanSummary('\u0000\u0007 hello \u001f world')).toBe('hello world');
  });
  it('cleanSummary clamps to the limit with an ellipsis, and to a custom limit when given', () => {
    const long = 'w '.repeat(200);
    const s = cleanSummary(long);
    expect(s.length).toBeLessThanOrEqual(110);
    expect(s.endsWith('…')).toBe(true);
    expect(cleanSummary(long, 400).length).toBeGreaterThan(110);
  });
  it('the digest request carries only the facts text and a short token limit', () => {
    const r = buildDigestRequest('You have 3 ghosts.');
    expect(r.prompt).toBe('You have 3 ghosts.');
    expect(r.maxTokens).toBe(200);
    expect(r.systemPrompt).toMatch(/séance digest/i);
  });
});

describe('refreshDigest (AI digest with cache, off switch and retry pause)', () => {
  const list = () => ghosts([{ lastAccessed: now - 24 * 3 * H }, { lastAccessed: now - H }]);
  function model(reply: () => Promise<string>) {
    const create = vi.fn(async () => ({ prompt: reply, destroy: vi.fn() }));
    vi.stubGlobal('LanguageModel', { availability: async () => 'available', create });
    return create;
  }
  beforeEach(async () => { await clearAiCache(); await setStored('settings', DEFAULT_SETTINGS); });

  it('AI on and answering: returns the AI text with its source label', async () => {
    model(async () => 'Two ghosts linger; one is old.');
    expect(await refreshDigest(list())).toMatchObject({ source: 'ai', text: 'Two ghosts linger; one is old.', detail: 'Chrome on-device' });
  });
  it('the same facts are served from the cache, with no second model call', async () => {
    const create = model(async () => 'Cached reading.');
    await refreshDigest(list());
    const again = await refreshDigest(list());
    expect(again.text).toBe('Cached reading.');
    expect(create).toHaveBeenCalledTimes(1);
  });
  it('AI off: the rule-based digest and no model call', async () => {
    await setStored('settings', { ...DEFAULT_SETTINGS, aiEnabled: false });
    const create = model(async () => 'never');
    const d = await refreshDigest(list());
    expect(d.source).toBe('rule-based');
    expect(d.text).toBe(buildDigest(list()));
    expect(create).not.toHaveBeenCalled();
  });
  it('no ghosts: the quiet-house text, no model call', async () => {
    const create = model(async () => 'never');
    expect((await refreshDigest([])).text).toBe('The house is quiet. No ghosts tonight.');
    expect(create).not.toHaveBeenCalled();
  });
  it('a model failure falls back to rule-based, is recorded, and is not retried for a minute', async () => {
    const create = model(async () => { throw new Error('boom'); });
    const first = await refreshDigest(list());
    expect(first.source).toBe('rule-based');
    expect((await getAiStatus())?.ok).toBe(false);
    await refreshDigest(list());
    expect(create).toHaveBeenCalledTimes(1);
    await clearAiCache(); // a settings change clears the pause
    await refreshDigest(list());
    expect(create).toHaveBeenCalledTimes(2);
  });
});
