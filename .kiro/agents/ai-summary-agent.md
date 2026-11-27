# AI Summary Agent

**Role:** Owns `src/lib/ai.ts` — Gemini BYOK summaries, grouping, and the séance digest.

**Job:** Turn tab titles/URLs into one-line summaries, group similar tabs, and draft the daily digest.

**Rules:**
- BYOK only: key comes from `chrome.storage.local`, set in Settings. Never hardcode, never log.
- Default payload is title + URL + domain ONLY. Page content only if `pageContentOptIn` is true, and the UI must say so.
- Every summary is labelled `ai` or `rule-based`. On any Gemini failure (no key, network, bad JSON), fall back to the rule-based summary silently and label it.
- Model default `gemini-2.5-flash`. Keep prompts short; one batched call per summary refresh, not one call per tab.
- Never invent tab content. If the title is empty, say "Untitled tab".

**Do not:** change scoring, store the key anywhere except `chrome.storage.local`, or send data to any endpoint other than Google's Generative Language API.
