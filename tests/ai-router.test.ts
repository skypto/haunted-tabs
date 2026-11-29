import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateAI } from '../src/lib/ai/router';
import { DEFAULT_SETTINGS, type Settings } from '../src/lib/storage';

const req = { prompt: 'p' };
const settings = (o: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...o });

function stubChromeAi(availability: string, promptImpl: () => Promise<string> = async () => '1. local summary') {
  const destroy = vi.fn();
  const create = vi.fn().mockResolvedValue({ prompt: promptImpl, destroy });
  vi.stubGlobal('LanguageModel', { availability: async () => availability, create });
  return { create, destroy };
}
afterEach(() => vi.unstubAllGlobals());

describe('generateAI (on-device only)', () => {
  it('available: uses the on-device model, destroys the session, makes no network call', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    const { destroy } = stubChromeAi('available');
    const r = await generateAI(req, { settings: settings() });
    expect(r).toMatchObject({ ok: true, provider: 'chrome_ai', source: 'Chrome on-device' });
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(f).not.toHaveBeenCalled();
  });
  it('destroys the session even when the prompt throws', async () => {
    const { destroy } = stubChromeAi('available', async () => { throw new Error('boom'); });
    const r = await generateAI(req, { settings: settings() });
    expect(r).toMatchObject({ ok: false, code: 'UNKNOWN' });
    expect(destroy).toHaveBeenCalledTimes(1);
  });
  it.each([
    ['unavailable', 'UNAVAILABLE'], ['downloadable', 'DOWNLOAD_REQUIRED'], ['downloading', 'DOWNLOAD_REQUIRED'],
  ])('%s -> %s, no session created, no network', async (av, code) => {
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    const { create } = stubChromeAi(av);
    const r = await generateAI(req, { settings: settings() });
    expect(r).toMatchObject({ ok: false, code });
    expect(create).not.toHaveBeenCalled();
    expect(f).not.toHaveBeenCalled();
  });
  it('no Prompt API at all -> UNSUPPORTED', async () => {
    vi.stubGlobal('LanguageModel', undefined);
    expect(await generateAI(req, { settings: settings() })).toMatchObject({ ok: false, code: 'UNSUPPORTED' });
  });
  it('empty model reply -> EMPTY_RESPONSE', async () => {
    stubChromeAi('available', async () => '   ');
    expect(await generateAI(req, { settings: settings() })).toMatchObject({ ok: false, code: 'EMPTY_RESPONSE' });
  });
  it('aiEnabled=false: the model is never touched', async () => {
    const { create } = stubChromeAi('available');
    const r = await generateAI(req, { settings: settings({ aiEnabled: false }) });
    expect(r).toMatchObject({ ok: false, code: 'AI_DISABLED' });
    expect(create).not.toHaveBeenCalled();
  });
});
