// Chrome built-in AI wrapper: detection, availability mapping, the download progress and cleanup.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHROME_AI_LABEL, checkChromeAIAvailability, downloadChromeAIModel, generateWithChromeAI, getLanguageModelApi } from '../src/lib/ai/chromeAi';
import { LOCAL_UNAVAILABLE_CODES } from '../src/lib/ai/types';

afterEach(() => vi.unstubAllGlobals());
const session = () => ({ prompt: vi.fn(async () => '1. ok'), destroy: vi.fn() });

describe('detection', () => {
  it('prefers LanguageModel, falls back to the legacy ai.languageModel, otherwise undefined', () => {
    const modern = { availability: async () => 'available', create: async () => session() };
    vi.stubGlobal('LanguageModel', modern);
    expect(getLanguageModelApi()).toBe(modern);
    vi.stubGlobal('LanguageModel', undefined);
    const legacy = { create: async () => session() };
    vi.stubGlobal('ai', { languageModel: legacy });
    expect(getLanguageModelApi()).toBe(legacy);
    vi.stubGlobal('ai', undefined);
    expect(getLanguageModelApi()).toBeUndefined();
  });
});

describe('availability', () => {
  it.each(['available', 'downloadable', 'downloading', 'unavailable'])('passes %s through', async (a) => {
    vi.stubGlobal('LanguageModel', { availability: async () => a, create: async () => session() });
    expect(await checkChromeAIAvailability()).toBe(a);
  });
  it('an unknown value or a thrown error means unavailable (never an exception)', async () => {
    vi.stubGlobal('LanguageModel', { availability: async () => 'maybe', create: async () => session() });
    expect(await checkChromeAIAvailability()).toBe('unavailable');
    vi.stubGlobal('LanguageModel', { availability: async () => { throw new Error('boom'); }, create: async () => session() });
    expect(await checkChromeAIAvailability()).toBe('unavailable');
  });
  it('no API at all is unavailable', async () => {
    vi.stubGlobal('LanguageModel', undefined);
    expect(await checkChromeAIAvailability()).toBe('unavailable');
  });
  it('old builds that only have capabilities() map readily and after-download', async () => {
    vi.stubGlobal('LanguageModel', { capabilities: async () => ({ available: 'readily' }), create: async () => session() });
    expect(await checkChromeAIAvailability()).toBe('available');
    vi.stubGlobal('LanguageModel', { capabilities: async () => ({ available: 'after-download' }), create: async () => session() });
    expect(await checkChromeAIAvailability()).toBe('downloadable');
    vi.stubGlobal('LanguageModel', { capabilities: async () => ({ available: 'no' }), create: async () => session() });
    expect(await checkChromeAIAvailability()).toBe('unavailable');
  });
  it('declares text in/out with a language (Chrome warns when no output language is given)', async () => {
    const availability = vi.fn(async () => 'available');
    vi.stubGlobal('LanguageModel', { availability, create: async () => session() });
    await checkChromeAIAvailability();
    expect(availability).toHaveBeenCalledWith(expect.objectContaining({ expectedOutputs: [{ type: 'text', languages: ['en'] }], expectedInputs: [{ type: 'text', languages: ['en'] }] }));
  });
});

describe('download (only ever started by a click in Settings)', () => {
  it('reports percentages, destroys the session and returns the new availability', async () => {
    const s = session();
    let state = 'downloadable';
    const create = vi.fn(async (opts: { monitor?: (m: { addEventListener: (t: string, cb: (e: { loaded: number; total: number }) => void) => void }) => void }) => {
      opts.monitor?.({ addEventListener: (_t, cb) => { cb({ loaded: 5, total: 10 }); cb({ loaded: 10, total: 10 }); } });
      state = 'available';
      return s;
    });
    vi.stubGlobal('LanguageModel', { availability: async () => state, create });
    const seen: number[] = [];
    const after = await downloadChromeAIModel((p) => seen.push(p));
    expect(seen).toEqual([50, 100, 100]);
    expect(s.destroy).toHaveBeenCalledTimes(1);
    expect(after).toBe('available');
  });
  it('rejects with a plain message when the browser has no Prompt API', async () => {
    vi.stubGlobal('LanguageModel', undefined);
    await expect(downloadChromeAIModel()).rejects.toThrow(/not supported/i);
  });
});

describe('generate', () => {
  it('labels results "Chrome on-device" and never auto-downloads', async () => {
    const create = vi.fn(async () => session());
    vi.stubGlobal('LanguageModel', { availability: async () => 'downloadable', create });
    const r = await generateWithChromeAI({ prompt: 'x' });
    expect(r).toMatchObject({ ok: false, code: 'DOWNLOAD_REQUIRED' });
    expect(create).not.toHaveBeenCalled();
    expect(CHROME_AI_LABEL).toBe('Chrome on-device');
  });
  it('an empty prompt is an error, not a model call', async () => {
    const create = vi.fn(async () => session());
    vi.stubGlobal('LanguageModel', { availability: async () => 'available', create });
    expect(await generateWithChromeAI({ prompt: '   ' })).toMatchObject({ ok: false, code: 'UNKNOWN' });
    expect(create).not.toHaveBeenCalled();
  });
  it('only "cannot run here" codes may be treated as unavailable', () => {
    expect([...LOCAL_UNAVAILABLE_CODES]).toEqual(['UNSUPPORTED', 'UNAVAILABLE', 'DOWNLOAD_REQUIRED']);
  });
});
