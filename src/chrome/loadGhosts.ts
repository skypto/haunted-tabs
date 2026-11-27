// Chrome-facing loader shared by popup, side panel and background.
// Reads tab metadata only (title, url, pinned, audible, lastAccessed). Never page content.
// src/lib stays chrome-free; this file is the thin adapter.
import { scoreTab, sortGhosts, type GhostTab, type RawTabInput } from '../lib/ghosts';
import { DEMO_TABS } from '../lib/demo-data';

export function hasTabsApi(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.tabs?.query);
}

export function toRawTab(t: chrome.tabs.Tab, now: number): RawTabInput {
  return {
    id: t.id ?? -1,
    title: t.title ?? '',
    url: t.url ?? '',
    pinned: Boolean(t.pinned),
    audible: Boolean(t.audible),
    lastAccessed: t.lastAccessed ?? now,
    windowId: t.windowId,
  };
}

const INTERNAL_PREFIXES = ['chrome://', 'chrome-extension://', 'about:', 'edge://', 'brave://'];

/** Chrome-internal pages and tabs with no URL are not ghosts (spec R1). */
export function isGhostCandidate(t: chrome.tabs.Tab): boolean {
  const url = t.url ?? '';
  return url !== '' && !INTERNAL_PREFIXES.some((p) => url.startsWith(p));
}

/** Filter out non-ghost tabs, then convert. Shared by popup, side panel and background. */
export function toRawTabs(tabs: chrome.tabs.Tab[], now: number): RawTabInput[] {
  return tabs.filter(isGhostCandidate).map((t) => toRawTab(t, now));
}

export function scoreAll(inputs: RawTabInput[], now: number): GhostTab[] {
  return sortGhosts(inputs.map((t) => scoreTab(t, inputs, now)));
}

/** Real tabs when chrome.tabs exists, otherwise the 12 demo ghosts. */
export async function loadGhosts(): Promise<{ ghosts: GhostTab[]; isDemo: boolean }> {
  const now = Date.now();
  if (hasTabsApi()) {
    const tabs = await chrome.tabs.query({});
    return { ghosts: scoreAll(toRawTabs(tabs, now), now), isDemo: false };
  }
  return { ghosts: scoreAll(DEMO_TABS, now), isDemo: true };
}
