// The 30-second undo for Exorcise and Banish, driven by the same `undoStack` as before.
// Only entries inside the window are ever offered or restored; a banish restores as one group.
import { useCallback, useEffect, useState } from 'react';
import { freshEntries, nextUndoGroup, secondsLeft, type ClosedEntry } from '../lib/undo';

export interface UndoState { group: ClosedEntry[]; secondsLeft: number; undo: () => Promise<void> }

const hasStorage = () => typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);

export function useUndo(): UndoState {
  const [group, setGroup] = useState<ClosedEntry[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const read = useCallback(async () => {
    if (!hasStorage()) return;
    const { undoStack = [] } = await chrome.storage.local.get('undoStack');
    const t = Date.now();
    const stack = undoStack as ClosedEntry[];
    const fresh = freshEntries(stack, t);
    // Drop expired entries from storage too, so nothing lingers past 30s.
    if (fresh.length !== stack.length) await chrome.storage.local.set({ undoStack: fresh });
    setNow(t);
    setGroup(nextUndoGroup(fresh, t).restore);
  }, []);

  useEffect(() => {
    void read();
    if (!hasStorage() || !chrome.storage.onChanged) return;
    const onChange = (changes: Record<string, unknown>) => { if ('undoStack' in changes) void read(); };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, [read]);

  // While an undo is on offer, tick once a second so the countdown moves and the offer ends at 30s.
  useEffect(() => {
    if (group.length === 0 || !hasStorage()) return;
    const timer = window.setInterval(() => void read(), 1000);
    return () => window.clearInterval(timer);
  }, [group.length, read]);

  const undo = useCallback(async () => {
    if (!hasStorage()) return;
    const { undoStack = [] } = await chrome.storage.local.get('undoStack');
    // Entries older than 30s are never restored; a banish restores its whole group at once.
    const { restore, remaining } = nextUndoGroup(undoStack as ClosedEntry[], Date.now());
    for (const [i, e] of restore.entries()) await chrome.tabs.create({ url: e.url, active: i === 0 });
    await chrome.storage.local.set({ undoStack: remaining });
    await read();
  }, [read]);

  return { group, secondsLeft: secondsLeft(group, now), undo };
}
