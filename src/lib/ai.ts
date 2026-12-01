// Haunted Tabs — summaries and digest: on-device AI entry points + rule-based fallback.
// Rules:
// - No API keys and no network: AI is Chrome's on-device model only.
// - Payload is title + URL (no query string) + domain ONLY. Page content is never read.
// - Every summary is labelled with its source in the UI.
import type { GhostTab } from './ghosts';
import { ruleSummaryFor } from './summary-rules';
import type { Settings } from './storage';
import { generateAI, type Generator } from './ai/router';
import type { AIProvider, GenerateError, GenerateResult } from './ai/types';
import {
  MAX_AI_TABS,
  buildDigestRequest,
  buildSummaryRequest,
  cleanSummary,
  parseLineSummaries,
} from './ai/prompts';
export type SummarySource = 'ai' | 'rule-based';
/** One summary plus where it came from. `detail` is "Chrome on-device" for AI results. */
export interface SummaryResult {
  text: string;
  source: SummarySource;
  detail?: string;
  provider?: AIProvider;
}
/** Group similar tabs by domain + first words of title. Pure, testable. */
export function groupSimilar(ghosts: GhostTab[]): Map<string, GhostTab[]> {
  const groups = new Map<string, GhostTab[]>();
  for (const g of ghosts) {
    const key = `${g.domain}::${g.title.toLowerCase().split(/\s+/).slice(0, 2).join(' ')}`;
    const list = groups.get(key) ?? [];
    list.push(g);
    groups.set(key, list);
  }
  return groups;
}

/** Long titles (a pasted shell command, a 190-character page title) are cut for the digest sentence. */
function shorten(s: string, max = 70): string {
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}
/** Séance digest — rule-based version, used in demo mode and as AI fallback. */
export function buildDigest(ghosts: GhostTab[]): string {
  if (ghosts.length === 0) return 'The house is quiet. No ghosts tonight.';
  const dupes = ghosts.filter((g) => g.type === 'specter').length;
  const oldest = [...ghosts].sort((a, b) => b.ageHours - a.ageHours)[0];
  const avg = Math.round(ghosts.reduce((s, g) => s + g.score, 0) / ghosts.length);
  return (
    `You have ${ghosts.length} ghost${ghosts.length === 1 ? '' : 's'} (average haunt ${avg}/100), ` +
    `${dupes} duplicate${dupes === 1 ? '' : 's'}. ` +
    `Oldest is "${shorten(oldest.title || oldest.url)}" from ${Math.round(oldest.ageHours)} hours ago. ` +
    (dupes > 0
      ? 'Consider exorcising the duplicates and resurrecting the oldest.'
      : 'Consider resurrecting the oldest.')
  );
}

function fromSuccess(r: Extract<GenerateResult, { ok: true }>, text: string): SummaryResult {
  return { text, source: 'ai', detail: r.source, provider: r.provider };
}
/** Rule-based summary for one ghost. Pass the full list so same-site and duplicate counts work. */
export function ruleResult(g: GhostTab, all: GhostTab[] = [g]): SummaryResult {
  return { text: ruleSummaryFor(g, all), source: 'rule-based' };
}
/**
 * One batched AI call for the top ghosts, mapped back to tab ids. Any tab the AI
 * did not answer (or all of them, on failure) gets its rule-based summary and is labelled rule-based.
 */
export async function getSummaries(
  ghosts: GhostTab[],
  settings: Settings,
  generate: Generator = generateAI,
): Promise<{ summaries: Map<number, SummaryResult>; error: GenerateError | null }> {
  const summaries = new Map<number, SummaryResult>(ghosts.map((g) => [g.id, ruleResult(g, ghosts)]));
  const batch = ghosts.slice(0, MAX_AI_TABS);
  if (!settings.aiEnabled || batch.length === 0) return { summaries, error: null };
  const res = await generate(buildSummaryRequest(batch), { settings });
  if (!res.ok) return { summaries, error: res };
  for (const [i, text] of parseLineSummaries(res.text, batch.length)) {
    summaries.set(batch[i].id, fromSuccess(res, text));
  }
  return { summaries, error: null };
}
/** Séance digest: AI-drafted from the rule-based facts when a provider succeeds, else rule-based. */
export async function getDigest(
  ghosts: GhostTab[],
  settings: Settings,
  generate: Generator = generateAI,
): Promise<{ text: string; source: SummarySource; detail?: string; error: GenerateError | null }> {
  const facts = buildDigest(ghosts);
  if (!settings.aiEnabled || ghosts.length === 0) return { text: facts, source: 'rule-based', error: null };
  const res = await generate(buildDigestRequest(facts), { settings });
  if (!res.ok) return { text: facts, source: 'rule-based', error: res };
  const text = cleanSummary(res.text, 400) || facts; // digest is two sentences, not a one-liner
  return { text, source: text === facts ? 'rule-based' : 'ai', detail: res.source, error: null };
}
