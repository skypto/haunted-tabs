// Orchestration: settings -> cache -> one batched AI call for uncached tabs -> status.
// Runs in extension pages (popup, side panel). Storage goes through src/lib/storage.ts.
import type { GhostTab } from '../ghosts';
import { getDigest, getSummaries, buildDigest, ruleResult, type SummaryResult, type SummarySource } from '../ai';
import { getSettings, getStored, setStored, type Settings } from '../storage';
import { MAX_AI_TABS, MAX_ALL_TABS } from './prompts';
import type { AIErrorCode, AIProvider, GenerateError } from './types';

const CACHE_KEY = 'summaryCache';
const STATUS_KEY = 'aiStatus';
const DIGEST_KEY = 'digestCache';
const MAX_CACHE = 200;
const DIGEST_RETRY_MS = 60_000;

export interface AiStatus {
  ok: boolean;
  provider: AIProvider;
  code?: AIErrorCode;
  message?: string;
  at: number;
}
interface SummaryCache { sig: string; entries: Record<string, SummaryResult> }
interface DigestCache { sig: string; facts: string; text: string; detail?: string }

/** Cache signature: results are only reused for the same provider/model setup. */
function sigOf(_s: Settings): string {
  return 'chrome_ai';
}
function keyOf(g: GhostTab): string {
  return `${g.id}|${g.url}|${g.title}`;
}
function aiPossible(s: Settings): boolean {
  return s.aiEnabled;
}
async function recordStatus(error: GenerateError | null): Promise<void> {
  const status: AiStatus = error
    ? { ok: false, provider: 'chrome_ai', code: error.code, message: error.error, at: Date.now() }
    : { ok: true, provider: 'chrome_ai', at: Date.now() };
  await setStored(STATUS_KEY, status);
}
export async function getAiStatus(): Promise<AiStatus | null> {
  return getStored<AiStatus | null>(STATUS_KEY, null);
}
/** Call whenever provider, model, key or the AI switch changes. */
export async function clearAiCache(): Promise<void> {
  await setStored(CACHE_KEY, null);
  await setStored(DIGEST_KEY, null);
  await setStored(STATUS_KEY, null);
}

/**
 * Summaries for the visible ghosts. Rule-based lines are always filled in; AI lines replace
 * them for the covered tabs (top 20, or all up to MAX_ALL_TABS when `aiAllTabs` is on).
 * Uncached tabs go to the model in sequential batches of 20. `onUpdate` fires after each
 * batch so the UI can show results as they arrive. The first failed batch stops the run.
 */
export async function refreshSummaries(
  ghosts: GhostTab[],
  onUpdate?: (summaries: Map<number, SummaryResult>) => void,
): Promise<Map<number, SummaryResult>> {
  const settings = await getSettings();
  const out = new Map<number, SummaryResult>(ghosts.map((g) => [g.id, ruleResult(g, ghosts)]));
  if (!aiPossible(settings)) return out;
  const sig = sigOf(settings);
  const stored = await getStored<SummaryCache | null>(CACHE_KEY, null);
  const cache: SummaryCache = stored && stored.sig === sig ? stored : { sig, entries: {} };
  const target = ghosts.slice(0, settings.aiAllTabs ? MAX_ALL_TABS : MAX_AI_TABS);
  const missing: GhostTab[] = [];
  for (const g of target) {
    const hit = cache.entries[keyOf(g)];
    if (hit) out.set(g.id, hit);
    else missing.push(g);
  }
  if (missing.length === 0) return out;

  let firstError: GenerateError | null = null;
  for (let i = 0; i < missing.length; i += MAX_AI_TABS) {
    const chunk = missing.slice(i, i + MAX_AI_TABS);
    const { summaries, error } = await getSummaries(chunk, settings);
    if (error) { firstError = error; break; }
    for (const g of chunk) {
      const r = summaries.get(g.id);
      // Rule-based fills were computed from the chunk only; keep the full-list ones already in `out`.
      if (!r || r.source !== 'ai') continue;
      out.set(g.id, r);
      cache.entries[keyOf(g)] = r;
    }
    const keys = Object.keys(cache.entries);
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_CACHE))) delete cache.entries[k];
    await setStored(CACHE_KEY, cache);
    onUpdate?.(new Map(out));
  }
  await recordStatus(firstError);
  return out;
}

export interface DigestInfo { text: string; source: SummarySource; detail?: string }

export async function refreshDigest(ghosts: GhostTab[]): Promise<DigestInfo> {
  const facts = buildDigest(ghosts);
  const rule: DigestInfo = { text: facts, source: 'rule-based' };
  const settings = await getSettings();
  if (!aiPossible(settings) || ghosts.length === 0) return rule;
  const sig = sigOf(settings);
  const cached = await getStored<DigestCache | null>(DIGEST_KEY, null);
  if (cached && cached.sig === sig && cached.facts === facts) {
    return { text: cached.text, source: 'ai', detail: cached.detail };
  }
  // After a failure, wait before retrying so tab events cannot hammer the provider.
  const status = await getAiStatus();
  if (status && !status.ok && Date.now() - status.at < DIGEST_RETRY_MS) return rule;

  const res = await getDigest(ghosts, settings);
  await recordStatus(res.error);
  if (res.source === 'ai') {
    await setStored(DIGEST_KEY, { sig, facts, text: res.text, detail: res.detail } satisfies DigestCache);
    return { text: res.text, source: 'ai', detail: res.detail };
  }
  return rule;
}
