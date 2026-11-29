import { describe, expect, it, vi } from 'vitest';
import { scoreTab, type RawTabInput } from '../src/lib/ghosts';
import { getDigest, getSummaries, ruleResult } from '../src/lib/ai';
import { buildSummaryRequest, parseLineSummaries, safeUrl, MAX_AI_TABS } from '../src/lib/ai/prompts';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/lib/storage';
import type { Generator } from '../src/lib/ai/router';

const now = Date.now();
function ghosts(n: number, over: Partial<RawTabInput> = {}) {
  const raw: RawTabInput[] = Array.from({ length: n }, (_, i) => ({
    id: 100 + i, title: `Tab ${i}`, url: `https://site${i}.test/a?token=SECRET${i}#frag`,
    pinned: false, audible: false, lastAccessed: now - (i + 1) * 3_600_000, windowId: 1, ...over,
  }));
  return raw.map((t) => scoreTab(t, raw, now));
}

describe('parsing', () => {
  it('parses numbered lines and ignores preamble', () => {
    const m = parseLineSummaries('Sure! Here you go:\n1. First thing\n2) Second thing\n3: "Third"', 3);
    expect([...m.entries()]).toEqual([[0, 'First thing'], [1, 'Second thing'], [2, 'Third']]);
  });
  it('accepts unnumbered lines only when the count matches', () => {
    expect(parseLineSummaries('a\nb', 2).size).toBe(2);
    expect(parseLineSummaries('a\nb\nc', 2).size).toBe(0);
  });
  it('drops out-of-range numbers and duplicates', () => {
    const m = parseLineSummaries('1. one\n1. again\n9. far', 2);
    expect([...m.entries()]).toEqual([[0, 'one']]);
  });
});

describe('payload', () => {
  it('sends title/domain/url only, never query strings or hashes', () => {
    const req = buildSummaryRequest(ghosts(2));
    expect(req.prompt).not.toContain('{');
    const all = JSON.stringify(req);
    expect(all).not.toContain('SECRET');
    expect(all).not.toContain('frag');
    expect(all).toContain('site0.test');
    expect(safeUrl('https://a.test/p?q=1#h')).toBe('https://a.test/p');
  });
  it('caps the batch and says Untitled tab for empty titles', () => {
    const req = buildSummaryRequest(ghosts(MAX_AI_TABS + 5, { title: '' }));
    expect(req.prompt.split('\n')).toHaveLength(MAX_AI_TABS);
    expect(req.prompt).toContain('Untitled tab');
  });
});

describe('getSummaries', () => {
  const s = { ...DEFAULT_SETTINGS };
  it('makes ONE call for many tabs and labels Chrome results', async () => {
    const gen = vi.fn<Generator>().mockResolvedValue({ ok: true, text: '1. alpha\n2. beta', provider: 'chrome_ai', source: 'Chrome on-device' });
    const g = ghosts(3);
    const { summaries, error } = await getSummaries(g, s, gen);
    expect(gen).toHaveBeenCalledTimes(1);
    expect(error).toBeNull();
    expect(summaries.get(g[0].id)).toMatchObject({ text: 'alpha', source: 'ai', detail: 'Chrome on-device' });
    // Tab 3 had no line: rule-based for that tab only.
    expect(summaries.get(g[2].id)).toEqual(ruleResult(g[2], g));
  });
  it('on failure everything is rule-based and the error is returned', async () => {
    const g = ghosts(2);
    const gen: Generator = async () => ({ ok: false, code: 'UNAVAILABLE', error: 'not available' });
    const { summaries, error } = await getSummaries(g, s, gen);
    expect(error?.code).toBe('UNAVAILABLE');
    expect([...summaries.values()].every((r) => r.source === 'rule-based')).toBe(true);
  });
  it('aiEnabled=false makes no call', async () => {
    const gen = vi.fn<Generator>();
    const { summaries } = await getSummaries(ghosts(2), { ...s, aiEnabled: false }, gen);
    expect(gen).not.toHaveBeenCalled();
    expect(summaries.size).toBe(2);
  });
});

describe('getDigest', () => {
  it('labels AI when drafted, rule-based on failure', async () => {
    const g = ghosts(3);
    const ok: Generator = async () => ({ ok: true, text: 'Three ghosts roam.', provider: 'chrome_ai', source: 'Chrome on-device' });
    expect(await getDigest(g, DEFAULT_SETTINGS, ok)).toMatchObject({ source: 'ai', detail: 'Chrome on-device', text: 'Three ghosts roam.' });
    const bad: Generator = async () => ({ ok: false, code: 'UNAVAILABLE', error: 'x' });
    const r = await getDigest(g, DEFAULT_SETTINGS, bad);
    expect(r.source).toBe('rule-based');
    expect(r.text).toContain('You have 3 ghosts');
  });
});

describe('normalizeSettings', () => {
  it('fills only missing fields, keeps user values, drops retired cloud/gemini fields (and any key)', () => {
    const n = normalizeSettings({ intensity: 'calm', aiEnabled: false, aiProvider: 'openrouter', openRouterApiKey: 'secret', geminiModel: 'g' });
    expect(n).toMatchObject({ intensity: 'calm', aiEnabled: false, pageContentOptIn: false });
    expect(JSON.stringify(n)).not.toContain('secret');
    for (const k of ['geminiModel', 'aiProvider', 'openRouterApiKey', 'openRouterModel']) expect(k in n).toBe(false);
  });
  it('defaults: AI on, page content off', () => {
    expect(normalizeSettings(undefined)).toMatchObject({ aiEnabled: true, aiAllTabs: false, pageContentOptIn: false });
  });
});

describe('digest length', () => {
  it('keeps a full two-sentence AI digest (not cut to one-liner length)', async () => {
    const long = 'Twenty-one ghosts linger, averaging 48 out of 100 haunt, with no duplicates among them. The oldest has slept for 262 hours, so resurrect it or let it go.';
    const gen: Generator = async () => ({ ok: true, text: long, provider: 'chrome_ai', source: 'Chrome on-device' });
    const r = await getDigest(ghosts(3), DEFAULT_SETTINGS, gen);
    expect(r.text).toBe(long);
  });
});
