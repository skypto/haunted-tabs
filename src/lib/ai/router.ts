// Router: Chrome built-in AI only. The caller falls back to rule-based on any failure.
// Kept as one entry point so the rest of the app never touches the Prompt API directly.
import { getSettings, type Settings } from '../storage';
import { generateWithChromeAI } from './chromeAi';
import type { GenerateRequest, GenerateResult } from './types';

export interface RouteOptions {
  /** Explicit settings (tests, callers that already loaded them). Defaults to stored settings. */
  settings?: Settings;
}
export type Generator = (req: GenerateRequest, options?: RouteOptions) => Promise<GenerateResult>;

export async function generateAI(req: GenerateRequest, options: RouteOptions = {}): Promise<GenerateResult> {
  const s = options.settings ?? (await getSettings());
  if (!s.aiEnabled) return { ok: false, code: 'AI_DISABLED', error: 'AI summaries are turned off.' };
  return generateWithChromeAI(req);
}
