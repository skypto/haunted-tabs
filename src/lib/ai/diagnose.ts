// "Test connection" diagnostic for the on-device model. Sends one tiny fixed prompt, never tab data.
import { checkChromeAIAvailability, generateWithChromeAI, getLanguageModelApi } from './chromeAi';

export interface TestResult {
  provider: 'chrome_ai';
  ok: boolean;
  /** Plain-words outcome for the UI. */
  message: string;
  ms?: number;
}
const PING = 'Reply with the single word OK.';

function clip(s: string): string {
  return s.replace(/\s+/g, ' ').trim().slice(0, 40);
}

/** Checks the on-device requirements step by step, then runs one tiny prompt. */
export async function testChromeAi(): Promise<TestResult> {
  const provider = 'chrome_ai' as const;
  if (!getLanguageModelApi()) {
    return { provider, ok: false, message: 'This Chrome has no built-in AI (Prompt API). Update desktop Chrome. Summaries will use the rule-based fallback.' };
  }
  const availability = await checkChromeAIAvailability();
  if (availability === 'unavailable') {
    return { provider, ok: false, message: "The Prompt API exists, but this device can't run the on-device model (check disk space and hardware). Summaries will use the rule-based fallback." };
  }
  if (availability === 'downloadable') {
    return { provider, ok: false, message: 'The on-device model is not downloaded yet. Click "Download model", then test again.' };
  }
  if (availability === 'downloading') {
    return { provider, ok: false, message: 'The on-device model is still downloading. Test again when it finishes.' };
  }
  const t0 = Date.now();
  const res = await generateWithChromeAI({ prompt: PING });
  const ms = Date.now() - t0;
  return res.ok
    ? { provider, ok: true, ms, message: `Working. On-device model replied "${clip(res.text)}" in ${ms} ms.` }
    : { provider, ok: false, ms, message: `Model is installed but the test prompt failed: ${res.error}` };
}
