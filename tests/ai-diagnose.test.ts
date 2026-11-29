import { afterEach, describe, expect, it, vi } from 'vitest';
import { testChromeAi } from '../src/lib/ai/diagnose';

function stubLm(availability: string, reply: string | Error = 'OK') {
  const destroy = vi.fn();
  const create = vi.fn().mockResolvedValue({
    prompt: async () => { if (reply instanceof Error) throw reply; return reply; },
    destroy,
  });
  vi.stubGlobal('LanguageModel', { availability: async () => availability, create });
  return { create, destroy };
}
afterEach(() => vi.unstubAllGlobals());

describe('testChromeAi', () => {
  it('no Prompt API -> not ok, explains', async () => {
    vi.stubGlobal('LanguageModel', undefined);
    const r = await testChromeAi();
    expect(r.ok).toBe(false);
    expect(r.message).toContain('no built-in AI');
  });
  it.each([
    ['unavailable', "can't run"], ['downloadable', 'not downloaded'], ['downloading', 'still downloading'],
  ])('%s -> not ok and no session is created', async (av, text) => {
    const { create } = stubLm(av);
    const r = await testChromeAi();
    expect(r.ok).toBe(false);
    expect(r.message).toContain(text);
    expect(create).not.toHaveBeenCalled();
  });
  it('available -> runs one prompt, ok, destroys the session', async () => {
    const { create, destroy } = stubLm('available', 'OK');
    const r = await testChromeAi();
    expect(r.ok).toBe(true);
    expect(r.message).toContain('"OK"');
    expect(create).toHaveBeenCalledTimes(1);
    expect(destroy).toHaveBeenCalledTimes(1);
  });
  it('available but the prompt throws -> not ok', async () => {
    stubLm('available', new Error('boom'));
    const r = await testChromeAi();
    expect(r.ok).toBe(false);
    expect(r.message).toContain('boom');
  });
});
