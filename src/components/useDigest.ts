// Séance digest. Rule-based text at once; the on-device AI draft replaces it when it answers.
// Only runs while the Séance tab is open, so tab churn elsewhere never triggers model calls.
import { useEffect, useMemo, useState } from 'react';
import type { GhostTab } from '../lib/ghosts';
import { buildDigest } from '../lib/ai';
import { refreshDigest, type DigestInfo } from '../lib/ai/refresh';

export function useDigest(ghosts: GhostTab[], isDemo: boolean, active: boolean, settingsTick: number): DigestInfo {
  const rule = useMemo<DigestInfo>(() => ({ text: buildDigest(ghosts), source: 'rule-based' }), [ghosts]);
  const [ai, setAi] = useState<DigestInfo | null>(null);
  useEffect(() => {
    setAi(null);
    if (!active || isDemo || ghosts.length === 0) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      void refreshDigest(ghosts).then((d) => { if (!cancelled && d.source === 'ai') setAi(d); }).catch(() => undefined);
    }, 400);
    return () => { cancelled = true; window.clearTimeout(t); };
  }, [ghosts, isDemo, active, settingsTick]);
  return ai ?? rule;
}
