// Haunted Tabs — background service worker (Manifest V3).
// Rescores ghosts every 15 minutes, keeps the 30-second undo store,
// and answers messages from the popup / side panel.
// No network calls here. No tab content is read. Only chrome.tabs metadata.
import { defineBackground } from 'wxt/utils/define-background';
import { scoreTab, type RawTabInput } from '../src/lib/ghosts';

export default defineBackground(() => {

const RESCORE_ALARM = 'haunted-tabs-rescore';
const UNDO_TTL_MS = 30_000;

type ClosedEntry = { url: string; title: string; closedAt: number };

async function rescoreAll(): Promise<void> {
  const tabs = await chrome.tabs.query({});
  const now = Date.now();
  const inputs: RawTabInput[] = tabs.map((t) => ({
    id: t.id ?? -1,
    title: t.title ?? '',
    url: t.url ?? '',
    pinned: Boolean(t.pinned),
    audible: Boolean(t.audible),
    lastAccessed: t.lastAccessed ?? now,
    windowId: t.windowId,
  }));
  const scored = inputs.map((t) => scoreTab(t, inputs, now));
  await chrome.storage.local.set({ ghostScores: scored, lastRescoreAt: now });
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set({
    settings: {
      intensity: 'spooky',
      effectsEnabled: true,
      aiEnabled: true,
      geminiModel: 'gemini-2.5-flash',
      pageContentOptIn: false,
    },
  });
  chrome.alarms.create(RESCORE_ALARM, { periodInMinutes: 15 });
  await rescoreAll();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === RESCORE_ALARM) void rescoreAll();
});

chrome.tabs.onUpdated.addListener(() => void rescoreAll());
chrome.tabs.onRemoved.addListener(() => void rescoreAll());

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
