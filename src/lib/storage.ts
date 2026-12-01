// Haunted Tabs — storage wrappers.
// chrome.storage.local in the extension; in-memory fallback in the web demo.
export interface ArchiveEntry {
  id: string;
  title: string;
  url: string;
  domain: string;
  summary: string;
  archivedAt: number;
}

export interface Settings {
  intensity: 'calm' | 'spooky' | 'possessed';
  effectsEnabled: boolean;
  aiEnabled: boolean;
  /** false: AI for the top 20 ghosts only. true: all tabs, in sequential batches of 20. */
  aiAllTabs: boolean;
  pageContentOptIn: boolean;
}
export const DEFAULT_SETTINGS: Settings = {
  intensity: 'possessed',
  effectsEnabled: true,
  aiEnabled: true,
  aiAllTabs: false,
  pageContentOptIn: false,
};
/**
 * Merge stored settings over defaults: only fields that are `undefined` get a default,
 * unknown legacy fields (geminiModel, aiProvider, openRouter*) are dropped, bad values fall back.
 */
export function normalizeSettings(stored: unknown): Settings {
  const o = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  const bool = (v: unknown, f: boolean) => (typeof v === 'boolean' ? v : f);
  return {
    intensity: o.intensity === 'calm' || o.intensity === 'spooky' || o.intensity === 'possessed' ? o.intensity : d.intensity,
    effectsEnabled: bool(o.effectsEnabled, d.effectsEnabled),
    aiEnabled: bool(o.aiEnabled, d.aiEnabled),
    aiAllTabs: bool(o.aiAllTabs, d.aiAllTabs),
    pageContentOptIn: bool(o.pageContentOptIn, d.pageContentOptIn),
  };
}
const memory = new Map<string, unknown>();

export async function getStored<T>(key: string, fallback: T): Promise<T> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const out = await chrome.storage.local.get(key);
    return (out[key] as T | undefined) ?? fallback;
  }
  return (memory.get(key) as T | undefined) ?? fallback;
}

export async function setStored(key: string, value: unknown): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  memory.set(key, value);
  // No chrome.storage.onChanged outside the extension (the web demo): tell the page instead.
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ht-storage', { detail: { key } }));
}

export async function getSettings(): Promise<Settings> {
  return normalizeSettings(await getStored<unknown>('settings', {}));
}
export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = normalizeSettings({ ...(await getSettings()), ...patch });
  await setStored('settings', next);
  return next;
}
