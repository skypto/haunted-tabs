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
  geminiModel: string;
  pageContentOptIn: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  intensity: 'spooky',
  effectsEnabled: true,
  aiEnabled: true,
  geminiModel: 'gemini-2.5-flash',
  pageContentOptIn: false,
};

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
}

export async function getApiKey(): Promise<string | null> {
  return getStored<string | null>('geminiApiKey', null);
}

export async function setApiKey(key: string): Promise<void> {
  await setStored('geminiApiKey', key);
}
