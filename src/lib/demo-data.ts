// Haunted Tabs — 12 sample ghost tabs for demo mode and the web demo.
// Fictional titles/URLs only. Used when chrome.tabs is unavailable and
// in scripts/eval.mjs. Ages are relative to "now" at load time.
import type { RawTabInput } from './ghosts';

const H = 3_600_000;
const now = Date.now();

function tab(id: number, title: string, url: string, ageH: number, extra: Partial<RawTabInput> = {}): RawTabInput {
  return {
    id, title, url, pinned: false, audible: false,
    lastAccessed: now - ageH * H, windowId: 1, ...extra,
  };
}

export const DEMO_TABS: RawTabInput[] = [
  tab(1, 'How to prune roses — Gardener\'s World', 'https://www.gardenersworld.com/how-to/grow-plants/how-to-prune-roses/', 24 * 9),
  tab(2, 'Cheap flights Toronto → Lisbon, November', 'https://example-travel.test/flights/yyz-lis', 24 * 6),
  tab(3, 'Cheap flights Toronto → Lisbon, November', 'https://example-travel.test/flights/yyz-lis', 24 * 6 + 2),
  tab(4, 'GitHub — kiroween 2026 rules', 'https://github.com/example/kiroween-rules', 3),
  tab(5, 'YouTube — lofi beats to haunt to', 'https://www.youtube.com/watch?v=example-lofi', 24 * 4, { audible: true }),
  tab(6, 'MDN — chrome.tabs API', 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs', 24 * 2),
  tab(7, 'Recipe: pumpkin soup', 'https://example-recipes.test/pumpkin-soup', 24 * 12, { pinned: true }),
  tab(8, 'Amazon — LED candles (pack of 12)', 'https://www.example-shop.test/led-candles', 30),
  tab(9, 'Devpost — Kiroween 2026', 'https://kiroween.devpost.com/', 5),
  tab(10, 'Stack Overflow — WXT side panel not opening', 'https://stackoverflow.com/questions/example-wxt-sidepanel', 24 * 3),
  tab(11, 'Wikipedia — Teletext', 'https://en.wikipedia.org/wiki/Teletext', 24 * 8),
  tab(12, 'Wikipedia — Teletext', 'https://en.wikipedia.org/wiki/Teletext', 24 * 8 + 1),
];
