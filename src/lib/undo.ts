// Undo stack rules. Pure, so the 30-second window and grouping are testable.
// Entries are recorded (HT_RECORD_CLOSED) BEFORE a tab is closed; the side panel restores them.
export const UNDO_TTL_MS = 30_000;
export interface ClosedEntry {
  url: string;
  title: string;
  closedAt: number;
  /** Set by Banish All Duplicates so one Undo restores the whole group. */
  batchId?: string;
}
/** Entries still inside the 30-second window. Anything older can never be restored. */
export function freshEntries(stack: ClosedEntry[], now: number): ClosedEntry[] {
  return stack.filter((e) => now - e.closedAt < UNDO_TTL_MS);
}
/** The most recent undo group (one tab, or the whole banish batch) and what stays on the stack. */
export function nextUndoGroup(stack: ClosedEntry[], now: number): { restore: ClosedEntry[]; remaining: ClosedEntry[] } {
  const fresh = freshEntries(stack, now);
  const last = fresh[fresh.length - 1];
  if (!last) return { restore: [], remaining: [] };
  const restore = last.batchId ? fresh.filter((e) => e.batchId === last.batchId) : [last];
  return { restore, remaining: fresh.filter((e) => !restore.includes(e)) };
}
/** Whole seconds left before the oldest entry of the group expires (never below 0). */
export function secondsLeft(group: ClosedEntry[], now: number): number {
  if (group.length === 0) return 0;
  const oldest = Math.min(...group.map((e) => e.closedAt));
  return Math.max(0, Math.ceil((UNDO_TTL_MS - (now - oldest)) / 1000));
}
