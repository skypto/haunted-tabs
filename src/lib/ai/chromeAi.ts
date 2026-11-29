// Chrome built-in AI (Prompt API, Gemini Nano). Runs on-device: nothing leaves the machine.
// Only available in extension pages (popup, side panel), not in the service worker.
import type {
  GenerateRequest,
  GenerateResult,
  LMAvailability,
  LanguageModelCreateOptions,
  LanguageModelSession,
  LanguageModelStatic,
} from './types';
declare const LanguageModel: LanguageModelStatic | undefined;
// Current Prompt API shape: declare text in/out and the languages. Without expectedOutputs,
// Chrome logs "No output language was specified in a LanguageModel API request".
const LANG: LanguageModelCreateOptions = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
};
export const CHROME_AI_LABEL = 'Chrome on-device';

/** Newer builds expose `LanguageModel`; older ones `ai.languageModel` (detection only). */
export function getLanguageModelApi(): LanguageModelStatic | undefined {
  if (typeof LanguageModel !== 'undefined') return LanguageModel;
  const g = globalThis as unknown as {
    LanguageModel?: LanguageModelStatic;
    ai?: { languageModel?: LanguageModelStatic };
  };
  return g.LanguageModel ?? g.ai?.languageModel;
}

export async function checkChromeAIAvailability(): Promise<LMAvailability> {
  try {
    const lm = getLanguageModelApi();
    if (!lm) return 'unavailable';
    if (typeof lm.availability === 'function') {
      const a = await lm.availability(LANG);
      return a === 'available' || a === 'downloadable' || a === 'downloading' ? a : 'unavailable';
    }
    if (typeof lm.capabilities === 'function') {
      const caps = await lm.capabilities(LANG);
      if (caps?.available === 'readily') return 'available';
      if (caps?.available === 'after-download') return 'downloadable';
    }
    return 'unavailable';
  } catch {
    return 'unavailable';
  }
}

/** Starts the model download. Call only from a user click (Chrome requires user activation). */
export async function downloadChromeAIModel(
  onProgress?: (percent: number) => void,
): Promise<LMAvailability> {
  const lm = getLanguageModelApi();
  if (!lm?.create) throw new Error("Chrome's built-in AI is not supported in this browser.");
  let session: LanguageModelSession | null = null;
  try {
    session = await lm.create({
      ...LANG,
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          const total = e?.total && e.total > 0 ? e.total : 1;
          onProgress?.(Math.min(100, Math.round(((e?.loaded ?? 0) / total) * 100)));
        });
      },
    });
    onProgress?.(100);
  } finally {
    try { session?.destroy(); } catch { /* ignore cleanup errors */ }
  }
  return checkChromeAIAvailability();
}

export async function generateWithChromeAI(req: GenerateRequest): Promise<GenerateResult> {
  const lm = getLanguageModelApi();
  if (!lm) {
    return { ok: false, code: 'UNSUPPORTED', error: "Chrome's built-in AI isn't supported in this browser." };
  }
  const availability = await checkChromeAIAvailability();
  if (availability === 'unavailable') {
    return { ok: false, code: 'UNAVAILABLE', error: "Chrome's built-in AI isn't available on this device." };
  }
  if (availability === 'downloadable' || availability === 'downloading') {
    return { ok: false, code: 'DOWNLOAD_REQUIRED', error: "Chrome's built-in AI model still needs to download." };
  }
  const text = [req.systemPrompt?.trim(), req.prompt?.trim()].filter(Boolean).join('\n\n');
  if (!text) return { ok: false, code: 'UNKNOWN', error: 'Prompt cannot be empty.' };
  let session: LanguageModelSession | null = null;
  try {
    session = await lm.create(LANG);
    const raw = await session.prompt(text);
    if (typeof raw !== 'string' || !raw.trim()) {
      return { ok: false, code: 'EMPTY_RESPONSE', error: "Chrome's built-in AI returned an empty response." };
    }
    return { ok: true, text: raw, provider: 'chrome_ai', source: CHROME_AI_LABEL };
  } catch (err) {
    return {
      ok: false,
      code: 'UNKNOWN',
      error: (err instanceof Error && err.message) || "Chrome's built-in AI could not complete that request.",
    };
  } finally {
    try { session?.destroy(); } catch { /* ignore cleanup errors */ }
  }
}
