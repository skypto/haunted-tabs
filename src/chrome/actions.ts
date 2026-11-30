// Tab actions used by the side panel. Same mechanism as before the redesign:
// the undo entry is recorded (HT_RECORD_CLOSED) BEFORE the tab closes.
import type { GhostTab } from '../lib/ghosts';

export async function closeWithUndo(g: GhostTab, batchId?: string): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.tabs?.remove) {
    await chrome.runtime.sendMessage({
      type: 'HT_RECORD_CLOSED',
      entry: { url: g.url, title: g.title, closedAt: Date.now(), ...(batchId ? { batchId } : {}) },
    });
    await chrome.tabs.remove(g.id);
  }
}
/** Resurrect: focus the tab and its window. */
export async function focusGhost(g: GhostTab): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.tabs?.update) {
    await chrome.tabs.update(g.id, { active: true });
    await chrome.windows.update(g.windowId, { focused: true });
  }
}
