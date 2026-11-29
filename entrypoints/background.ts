// Haunted Tabs — background service worker (Manifest V3).
// Rescores ghosts every 15 minutes, keeps the 30-second undo store,
// and answers messages from the popup / side panel.
// No network calls here. No tab content is read. Only chrome.tabs metadata.
import { defineBackground } from 'wxt/utils/define-background';
import { scoreAll, toRawTabs } from '../src/chrome/loadGhosts';
import { normalizeSettings } from '../src/lib/storage';

export default defineBackground(() => {

const RESCORE_ALARM = 'haunted-tabs-rescore';
const UNDO_TTL_MS = 30_000;

type ClosedEntry = { url: string; title: string; closedAt: number };

async function rescoreAll(): Promise<void> {
  const tabs = await chrome.tabs.query({});
  const now = Date.now();
  const scored = scoreAll(toRawTabs(tabs, now), now);
  await chrome.storage.local.set({ ghostScores: scored, lastRescoreAt: now });
}
// Tab events fire in bursts (every title/favicon/loading change), so debounce.
let rescoreTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleRescore(): void {
  if (rescoreTimer) clearTimeout(rescoreTimer);
  rescoreTimer = setTimeout(() => void rescoreAll(), 500);
}
chrome.runtime.onInstalled.addListener(async () => {
  // Only fill fields that are missing, so an update never resets the user's settings
  // (also drops retired cloud-AI fields, including any saved API key).
  const { settings } = await chrome.storage.local.get('settings');
  await chrome.storage.local.set({ settings: normalizeSettings(settings) });
  // Cloud AI was removed: delete any API keys and AI caches left behind by earlier builds.
  await chrome.storage.local.remove(['geminiApiKey', 'summaryCache', 'digestCache', 'aiStatus']);
  chrome.alarms.create(RESCORE_ALARM, { periodInMinutes: 15 });
  await rescoreAll();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === RESCORE_ALARM) void rescoreAll();
});

chrome.tabs.onUpdated.addListener((_id, change) => {
  if (change.status === 'complete' || change.title || change.url || change.pinned !== undefined || change.audible !== undefined) scheduleRescore();
});
chrome.tabs.onCreated.addListener(scheduleRescore);
chrome.tabs.onRemoved.addListener(scheduleRescore);

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'HT_RESCORE') {
    void rescoreAll().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === 'HT_UNDO_CLOSE') {
    const entry = msg.entry as ClosedEntry | undefined;
    if (!entry) { sendResponse({ ok: false }); return true; }
    void chrome.tabs.create({ url: entry.url }).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === 'HT_RECORD_CLOSED') {
    void (async () => {
      const { undoStack = [] } = await chrome.storage.local.get('undoStack');
      const stack = [...(undoStack as ClosedEntry[]), msg.entry as ClosedEntry].filter(
        (e) => Date.now() - e.closedAt < UNDO_TTL_MS,
      );
      await chrome.storage.local.set({ undoStack: stack });
      sendResponse({ ok: true });
    })();
    return true;
  }
  return false;
});

});
