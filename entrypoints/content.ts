import { defineContentScript } from 'wxt/utils/define-content-script';
// Haunted Tabs — content script. OPT-IN ONLY, disabled by default.
// When the user enables "Page haunting" in Settings, this adds a subtle
// fog overlay to the current page. It never reads page content, never
// blocks clicks (pointer-events: none), and respects reduced motion.
// Prompt 05 left it disabled on purpose: Settings tells the user page haunting is off.
// Do NOT enable it by default.
export default defineContentScript({
  matches: [],
  // 'runtime' keeps this out of manifest.content_scripts: Chrome rejects an
  // empty `matches` array there, and we do not want any static injection.
  registration: 'runtime',
  main() {
    // Intentionally empty until the user opts in via Settings.
    // See docs/DESIGN_TOKENS.md — "Page haunting" section.
  },
});
