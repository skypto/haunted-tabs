import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, getSettings, getStored, saveSettings, setStored } from '../src/lib/storage';
import { PANEL_STATE_KEY } from '../src/lib/panel-state';
import { INTENSITY_LABEL } from '../src/lib/haunt-visuals';

afterEach(() => vi.unstubAllGlobals());

describe('storage wrappers: in-memory fallback (no chrome.storage, as in the web demo and in tests)', () => {
  it('returns the fallback for a key that was never set', async () => {
    expect(await getStored('nothing-here', 'fallback')).toBe('fallback');
    expect(await getStored<number[]>('nothing-here-either', [])).toEqual([]);
  });
  it('round-trips values', async () => {
    await setStored('k-roundtrip', { a: 1, list: [1, 2] });
    expect(await getStored('k-roundtrip', null)).toEqual({ a: 1, list: [1, 2] });
  });
  it('setting null falls back again (how caches are cleared)', async () => {
    await setStored('k-clear', 'x');
    await setStored('k-clear', null);
    expect(await getStored('k-clear', 'default')).toBe('default');
  });
});

describe('storage wrappers: chrome.storage.local when it exists', () => {
  function stub() {
    const store: Record<string, unknown> = {};
    vi.stubGlobal('chrome', { storage: { local: {
      get: vi.fn(async (k: string) => ({ [k]: store[k] })),
      set: vi.fn(async (o: Record<string, unknown>) => { Object.assign(store, o); }),
    } } });
    return store;
  }
  it('reads and writes through chrome.storage.local', async () => {
    const store = stub();
    await setStored('chrome-key', [1]);
    expect(store['chrome-key']).toEqual([1]);
    expect(await getStored('chrome-key', [])).toEqual([1]);
    expect(await getStored('chrome-missing', 'fb')).toBe('fb');
  });
});

describe('settings', () => {
  it('start from the defaults: AI on, top-20 coverage, page content off', async () => {
    await setStored('settings', null);
    const s = await getSettings();
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect(s).toMatchObject({ aiEnabled: true, aiAllTabs: false, pageContentOptIn: false, intensity: 'possessed', effectsEnabled: true });
  });
  it('saveSettings merges a patch, persists it and returns the normalised result', async () => {
    await setStored('settings', null);
    const next = await saveSettings({ intensity: 'possessed', aiAllTabs: true });
    expect(next).toMatchObject({ intensity: 'possessed', aiAllTabs: true, aiEnabled: true });
    expect(await getSettings()).toEqual(next);
  });
  it('saving never keeps retired or unknown keys, and bad values fall back', async () => {
    await setStored('settings', { intensity: 'loud', aiEnabled: 'yes', openRouterApiKey: 'leftover', geminiModel: 'x', random: 1 });
    const s = await getSettings();
    expect(Object.keys(s).sort()).toEqual(['aiAllTabs', 'aiEnabled', 'effectsEnabled', 'intensity', 'pageContentOptIn']);
    expect(s.intensity).toBe('possessed');
    expect(s.aiEnabled).toBe(true);
  });
  it('one saved patch does not disturb the other fields', async () => {
    await setStored('settings', null);
    await saveSettings({ effectsEnabled: false });
    await saveSettings({ aiEnabled: false });
    expect(await getSettings()).toMatchObject({ effectsEnabled: false, aiEnabled: false, intensity: 'possessed' });
  });
});

describe('small constants', () => {
  it('the remembered-panel key and intensity labels are stable (they are stored / shown)', () => {
    expect(PANEL_STATE_KEY).toBe('panelState');
    expect(INTENSITY_LABEL).toEqual({ calm: 'Calm', spooky: 'Spooky', possessed: 'Possessed' });
  });
});
