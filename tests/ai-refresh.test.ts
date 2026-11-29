import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scoreTab, type RawTabInput } from '../src/lib/ghosts';
import { refreshSummaries, getAiStatus, clearAiCache } from '../src/lib/ai/refresh';
import { DEFAULT_SETTINGS, setStored } from '../src/lib/storage';

const now = Date.now();
function ghosts(n: number) {
  const raw: RawTabInput[] = Array.from({ length: n }, (_, i) => ({
    id: i + 1, title: `Tab ${i}`, url: `https://site${i}.test/a`, pinned: false, audible: false,
    lastAccessed: now - (n - i) * 3_600_000, windowId: 1,
  }));
  return raw.map((t) => scoreTab(t, raw, now)).sort((a, b) => b.score - a.score);
}
/** Fake on-device model: answers one "N. ai-N" line per numbered input line; optionally fails on call k. */
function stubModel(failOnCall?: number) {
  let calls = 0;
  const create = vi.fn().mockImplementation(async () => ({
    prompt: async (text: string) => {
      calls += 1;
      if (calls === failOnCall) throw new Error('boom');
      const n = text.split('\n').filter((l) => /^\d+\. title:/.test(l)).length;
      return Array.from({ length: n }, (_, i) => `${i + 1}. ai line ${i + 1}`).join('\n');
    },
    destroy: vi.fn(),
  }));
  vi.stubGlobal('LanguageModel', { availability: async () => 'available', create });
  return create;
}
const aiCount = (m: Map<number, { source: string }>) => [...m.values()].filter((r) => r.source === 'ai').length;

beforeEach(async () => { await clearAiCache(); await setStored('settings', DEFAULT_SETTINGS); });
afterEach(() => vi.unstubAllGlobals());

describe('refreshSummaries coverage', () => {
  it('default: ONE call, only the top 20 get AI, the rest stay rule-based', async () => {
    const create = stubModel();
    const out = await refreshSummaries(ghosts(45));
    expect(create).toHaveBeenCalledTimes(1);
    expect(aiCount(out)).toBe(20);
    expect(out.size).toBe(45);
  });
  it('summarize-all: sequential batches of 20, every tab gets AI, progress after each batch', async () => {
    await setStored('settings', { ...DEFAULT_SETTINGS, aiAllTabs: true });
    const create = stubModel();
    const progress: number[] = [];
    const out = await refreshSummaries(ghosts(45), (m) => progress.push(aiCount(m)));
    expect(create).toHaveBeenCalledTimes(3); // 20 + 20 + 5
    expect(aiCount(out)).toBe(45);
    expect(progress).toEqual([20, 40, 45]);
  });
  it('summarize-all is capped at 100 tabs', async () => {
    await setStored('settings', { ...DEFAULT_SETTINGS, aiAllTabs: true });
    stubModel();
    expect(aiCount(await refreshSummaries(ghosts(130)))).toBe(100);
  });
  it('cached tabs are skipped; switching coverage on only summarises the extra tabs', async () => {
    const create = stubModel();
    await refreshSummaries(ghosts(45)); // top 20 cached
    expect(create).toHaveBeenCalledTimes(1);
    await refreshSummaries(ghosts(45)); // nothing new
    expect(create).toHaveBeenCalledTimes(1);
    await setStored('settings', { ...DEFAULT_SETTINGS, aiAllTabs: true });
    const out = await refreshSummaries(ghosts(45));
    expect(create).toHaveBeenCalledTimes(3); // the 25 uncached tabs: batches of 20 + 5
    expect(aiCount(out)).toBe(45);
  });
  it('a failed batch stops the run: earlier batches keep AI, the rest stay rule-based, status records the error', async () => {
    await setStored('settings', { ...DEFAULT_SETTINGS, aiAllTabs: true });
    const create = stubModel(2);
    const out = await refreshSummaries(ghosts(45));
    expect(create).toHaveBeenCalledTimes(2); // third batch never attempted
    expect(aiCount(out)).toBe(20);
    expect((await getAiStatus())?.ok).toBe(false);
  });
  it('AI off: no model call at all', async () => {
    await setStored('settings', { ...DEFAULT_SETTINGS, aiEnabled: false });
    const create = stubModel();
    const out = await refreshSummaries(ghosts(5));
    expect(create).not.toHaveBeenCalled();
    expect(aiCount(out)).toBe(0);
  });
});
