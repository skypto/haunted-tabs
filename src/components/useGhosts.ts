// The live ghost list. Loads once, then reloads whenever the background rescores
// (it writes `ghostScores` after tab changes, debounced). Summaries are cached, so only new
// tabs reach the on-device model, and nothing runs in demo mode.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GhostTab } from '../lib/ghosts';
import type { SummaryResult } from '../lib/ai';
import { refreshSummaries } from '../lib/ai/refresh';
import { loadGhosts } from '../chrome/loadGhosts';

export interface GhostsState {
  ghosts: GhostTab[];
  isDemo: boolean;
  loading: boolean;
  summaries: Map<number, SummaryResult>;
  /** Hide a ghost right away (after Exorcise / Archive) without waiting for the next rescore. */
  removeLocal: (id: number) => void;
  /** Bumps when settings change, so views can re-run settings-dependent work. */
  settingsTick: number;
}

/** Everything a card shows. Equal signatures mean the list looks the same. */
function signature(ghosts: GhostTab[]): string {
  return ghosts.map((g) => `${g.id}|${g.url}|${g.title}|${g.score}|${g.type}|${Math.round(g.ageHours)}`).join(';');
}

export function useGhosts(): GhostsState {
  const [ghosts, setGhosts] = useState<GhostTab[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [summaries, setSummaries] = useState<Map<number, SummaryResult>>(new Map());
  const [settingsTick, setSettingsTick] = useState(0);
  const reloadTimer = useRef<number | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      const res = await loadGhosts();
      // Keep the same array when nothing visible changed, so views and effects do not re-run
      // on every background rescore (ages only move on the hour).
      setGhosts((prev) => (signature(prev) === signature(res.ghosts) ? prev : res.ghosts));
      setIsDemo(res.isDemo);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) return;
    const onChange = (changes: Record<string, unknown>) => {
      if ('settings' in changes) setSettingsTick((t) => t + 1);
      if ('ghostScores' in changes) {
        window.clearTimeout(reloadTimer.current);
        reloadTimer.current = window.setTimeout(() => void load(), 250);
      }
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => { chrome.storage.onChanged.removeListener(onChange); window.clearTimeout(reloadTimer.current); };
  }, [load]);

  // Re-ask the model only when tabs are added, removed or navigate (or a setting changes).
  // Title-only changes (an unread counter, a meeting timer) must not wake the model again and again.
  const key = useMemo(() => ghosts.map((g) => `${g.id}|${g.url}`).join(';'), [ghosts]);
  useEffect(() => {
    if (loading || isDemo) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      void refreshSummaries(ghosts, (m) => { if (!cancelled) setSummaries(m); })
        .then((m) => { if (!cancelled) setSummaries(m); })
        .catch(() => undefined);
    }, 1500);
    return () => { cancelled = true; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isDemo, key, settingsTick]);

  const removeLocal = useCallback((id: number) => setGhosts((prev) => prev.filter((g) => g.id !== id)), []);
  return { ghosts, isDemo, loading, summaries, removeLocal, settingsTick };
}
