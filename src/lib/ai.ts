// Haunted Tabs — AI summaries (Gemini BYOK) + rule-based fallback.
// Rules:
// - Never log the API key. Never store it except in chrome.storage.local.
// - Default payload is title + URL + domain ONLY. Page content is never
//   sent unless the user explicitly opts in (pageContentOptIn).
// - Every summary is labelled 'ai' or 'rule-based' in the UI.
import type { GhostTab } from './ghosts';

export type SummarySource = 'ai' | 'rule-based';

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent';

/** Rule-based fallback — works with no key, no network. */
export function ruleSummary(title: string, url: string): string {
  const domain = (() => {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
  })();
  const clean = (title || 'Untitled tab').trim().slice(0, 80);
  return `${clean} — ${domain}`;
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

/** Séance digest — rule-based version, used in demo mode and as AI fallback. */
export function buildDigest(ghosts: GhostTab[]): string {
  if (ghosts.length === 0) return 'The house is quiet. No ghosts tonight.';
  const dupes = ghosts.filter((g) => g.type === 'specter').length;
  const oldest = [...ghosts].sort((a, b) => b.ageHours - a.ageHours)[0];
  const avg = Math.round(ghosts.reduce((s, g) => s + g.score, 0) / ghosts.length);
  return (
    `You have ${ghosts.length} ghosts (average haunt ${avg}/100), ` +
    `${dupes} duplicate${dupes === 1 ? '' : 's'}. ` +
    `Oldest is "${oldest.title || oldest.url}" from ${Math.round(oldest.ageHours)} hours ago. ` +
    (dupes > 0
      ? 'Consider exorcising the duplicates and resurrecting the oldest.'
      : 'Consider resurrecting the oldest.')
  );
}

export interface AiSettings {
  apiKey: string | null;
  model: string;
  pageContentOptIn: boolean;
}

/** One Gemini call for a batch of tab summaries. Returns null on any failure. */
export async function geminiSummaries(
  ghosts: GhostTab[],
  settings: AiSettings,
): Promise<Map<number, string> | null> {
  if (!settings.apiKey) return null;
  const lines = ghosts
    .map((g) => `- [${g.id}] "${g.title}" (${g.url}) — ${g.type}, haunt ${g.score}`)
    .join('\n');
  const prompt =
    'You summarise forgotten browser tabs. For each tab below, write ONE short line ' +
    '(max 12 words), plain and useful, no spooky roleplay in the summary itself. ' +
    'Return JSON: {"id": "summary"}.\n' + lines;
  try {
    const res = await fetch(GEMINI_URL.replace('{model}', settings.model), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': settings.apiKey,
      },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!res.ok) return null;
    const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    const jsonText = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
    const parsed = JSON.parse(jsonText) as Record<string, string>;
    const out = new Map<number, string>();
    for (const [k, v] of Object.entries(parsed)) out.set(Number(k), v);
    return out;
  } catch {
    return null; // network / parse failure → caller falls back to rule-based
  }
}
