// Séance digest. Rule-based text at once; the on-device AI draft replaces it when it answers.
// Only runs while the Séance tab is open, so tab churn elsewhere never triggers model calls.
// Stable by design: the AI text is kept while the tab list refreshes in the background and is
// re-asked only when the digest's FACTS change, so the text never flips between AI and rule-based.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GhostTab } from '../lib/ghosts';
import { buildDigest } from '../lib/ai';
import { refreshDigest, type DigestInfo } from '../lib/ai/refresh';

export function useDigest(ghosts: GhostTab[], isDemo: boolean, active: boolean, settingsTick: number): DigestInfo {
  const facts = useMemo(() => buildDigest(ghosts), [ghosts]);
  const [ai, setAi] = useState<{ facts: string; info: DigestInfo } | null>(null);
  const latest = useRef(ghosts);
  latest.current = ghosts;

  useEffect(() => {
    if (!active || isDemo || latest.current.length === 0) { setAi(null); return; }
    let cancelled = false;
    const t = window.setTimeout(() => {
      void refreshDigest(latest.current)
        .then((d) => { if (!cancelled) setAi(d.source === 'ai' ? { facts, info: d } : null); })
        .catch(() => undefined);
    }, 400);
    return () => { cancelled = true; window.clearTimeout(t); };
    // `facts` (not the ghosts array) is the trigger: same facts, same digest, no new request.
  }, [facts, isDemo, active, settingsTick]);

  // While a new draft is on its way, keep showing the previous AI text rather than flashing the rule-based one.
  return ai ? ai.info : { text: facts, source: 'rule-based' };
}
