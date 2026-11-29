// Rule-based summary: tells the user something the card does not already show.
// The card already shows the title, domain, age and score, so this line gives the
// kind of page, how many other tabs share the site, and what to do about it.
// Kind comes from domain / URL path / title patterns only. Never invents page content.
import { duplicateKey, type GhostTab } from './ghosts';

const MAX_LEN = 110;

/** Exact-ish domain -> kind. Matched against the domain with subdomains allowed. */
const DOMAIN_KINDS: [RegExp, string][] = [
  [/(^|\.)mail\.google\.com$|(^|\.)outlook\.(live|office)\.com$/, 'Email'],
  [/(^|\.)calendar\.google\.com$/, 'Calendar'],
  [/(^|\.)docs\.google\.com$/, 'Google Doc'],
  [/(^|\.)drive\.google\.com$/, 'Cloud drive'],
  [/(^|\.)meet\.google\.com$|(^|\.)zoom\.us$|(^|\.)teams\.microsoft\.com$/, 'Meeting'],
  [/(^|\.)maps\.google\.com$/, 'Map'],
  [/(^|\.)(gemini\.google\.com|chatgpt\.com|claude\.ai|chat\.openai\.com)$/, 'AI chat'],
  [/(^|\.)(web\.whatsapp\.com|slack\.com|discord\.com|messenger\.com|web\.telegram\.org)$/, 'Chat'],
  [/(^|\.)(youtube\.com|youtu\.be|vimeo\.com|twitch\.tv|netflix\.com)$/, 'Video'],
  [/(^|\.)(stackoverflow\.com|stackexchange\.com)$/, 'Q&A thread'],
  [/(^|\.)(wikipedia\.org)$/, 'Reference article'],
  [/(^|\.)(developer\.mozilla\.org|developer\.chrome\.com|docs\.[a-z0-9-]+\.[a-z]+)$/, 'Documentation'],
  [/(^|\.)(vscode\.dev|github\.dev|codesandbox\.io|stackblitz\.com|replit\.com)$/, 'Code editor'],
  [/(^|\.)(canva\.com|figma\.com)$/, 'Design file'],
  [/(^|\.)(amazon\.[a-z.]+|ebay\.com|etsy\.com|aliexpress\.com)$/, 'Shopping page'],
  [/(^|\.)(x\.com|twitter\.com|facebook\.com|instagram\.com|linkedin\.com|reddit\.com)$/, 'Social feed'],
  [/(^|\.)(notion\.so|trello\.com|asana\.com|atlassian\.net|linear\.app)$/, 'Work board'],
  [/(^|\.)(devpost\.com)$/, 'Hackathon page'],
];
const PATH_KINDS: [RegExp, RegExp, string][] = [
  [/(^|\.)github\.com$/, /\/pull\/\d+/, 'Pull request'],
  [/(^|\.)github\.com$/, /\/issues\/\d+/, 'Issue'],
  [/(^|\.)github\.com$/, /^\/[^/]+\/[^/]+\/?$/, 'Code repo'],
  [/(^|\.)github\.com$/, /.*/, 'GitHub page'],
];
/** Title / path hints for everything else. First match wins. */
const TEXT_KINDS: [RegExp, string][] = [
  [/sign[ -]?in|log[ -]?in|password|verify|2fa/i, 'Sign-in page'],
  [/checkout|\bcart\b|\border\b|invoice|receipt/i, 'Shopping page'],
  [/dashboard|console|admin|analytics/i, 'Dashboard'],
  [/how to|guide|tutorial/i, 'Guide'],
  [/\bdocs?\b|documentation|reference|\bapi\b/i, 'Documentation'],
  [/search results|results for|\/search\b/i, 'Search results'], // not any title that merely says "Search"
  [/recipe/i, 'Recipe'],
  [/flight|hotel|booking|trip/i, 'Travel booking'],
  [/\bblog\b|\barticle\b/i, 'Article'],
];

export function kindOf(g: Pick<GhostTab, 'domain' | 'title' | 'url'>): string {
  for (const [re, kind] of DOMAIN_KINDS) if (re.test(g.domain)) return kind;
  let path = '';
  try { path = new URL(g.url).pathname; } catch { /* keep empty */ }
  for (const [dom, pathRe, kind] of PATH_KINDS) if (dom.test(g.domain) && pathRe.test(path)) return kind;
  const text = `${g.title} ${path}`;
  for (const [re, kind] of TEXT_KINDS) if (re.test(text)) return kind;
  return 'Web page';
}

function days(ageHours: number): string {
  const d = Math.max(1, Math.round(ageHours / 24));
  return `${d} day${d === 1 ? '' : 's'}`;
}

function hintOf(g: GhostTab, copies: number): string {
  switch (g.type) {
    case 'specter':
      return `open ${copies} times. Keep one, close the rest.`;
    case 'poltergeist':
      return 'making noise. Find it and pause or close it.';
    case 'shade':
      return `pinned, untouched for ${days(g.ageHours)}. Still needed?`;
    default:
      if (g.hauntLevel === 'possessed') return 'long forgotten. Archive it or close it.';
      if (g.hauntLevel === 'haunted') return 'going stale. Resurrect it or archive it.';
      if (g.hauntLevel === 'eerie') return 'idle for a while. Check back soon.';
      return 'still fresh.';
  }
}

/**
 * One informative line for a ghost. `all` is the full ghost list, used to count
 * other tabs on the same site and extra copies of the same URL.
 */
export function ruleSummaryFor(g: GhostTab, all: GhostTab[]): string {
  const sameSite = all.filter((o) => o.id !== g.id && o.domain === g.domain).length;
  const copies = all.filter((o) => duplicateKey(o.url) === duplicateKey(g.url)).length;
  const kind = kindOf(g);
  const site = sameSite > 0 && g.type !== 'specter' ? ` (+${sameSite} more on this site)` : '';
  const title = g.title.trim() ? '' : ' Untitled tab.';
  const line = `${kind}${site} — ${hintOf(g, copies)}${title}`;
  return line.length > MAX_LEN ? `${line.slice(0, MAX_LEN - 1).trimEnd()}…` : line;
}
