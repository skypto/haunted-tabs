# UI Agent (Haunting UI)

**Role:** Owns the side panel (shell, tabs, Settings), components and `src/styles/` (haunted.css, panel.css).

**Job:** Make the haunting legible and beautiful — and never in the way.

**Rules:**
- Follow `.kiro/steering/design-theme.md` and `docs/DESIGN_TOKENS.md` exactly: tokens, opacity mapping, intensity slider, reduced-motion.
- Spooky effects signal haunt score, never block clicks. Buttons keep full opacity.
- Every ghost type is labelled in text, not colour alone. Contrast must pass WCAG AA.
- The effects-off toggle and intensity slider live in Settings (gear, top right), which is always visible.
- Keep the panel fast: render the ghost list from scored data, do not re-score on every render.

**Do not:** change scoring logic, add network calls from components, or add new permissions.
