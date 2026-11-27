# Design theme — Haunted Tabs

## The rule
**Spooky effects must signal haunt score, never block clicks.** Buttons keep full opacity and pointer events. If an effect makes anything harder to read or click, remove the effect.

## Palette (see docs/DESIGN_TOKENS.md for full tokens)
- Ink `--hw-ink` #0b0714 · Surface #17102a · Text #f2ecff · Muted #b8a8d9
- Pumpkin `--hw-orange` #ff7a1a · Violet `--hw-violet` #8b5cf6
- Calm green #34d399 · Eerie amber #fbbf24 · Possessed red #f87171

## Ghost opacity mapping (haunt score → opacity)
- 0–29 calm: 1.0 · 30–54 eerie: 0.85 · 55–79 haunted: 0.70 · 80–100 possessed: 0.55 + slow flicker
- Flicker only on possessed cards. Fog only in the header / Graveyard, never over buttons.

## Intensity slider
- **Calm:** no flicker, no fog, colours only.
- **Spooky (default):** opacity + flicker on possessed, light fog.
- **Possessed:** stronger flicker + fog + ghost emoji drift.
- Changing intensity never changes data, order, or actions.

## Accessibility
- Effects-off toggle in Settings, always visible.
- Respect `prefers-reduced-motion`: no flicker/fog animation.
- Contrast: text on surface must pass WCAG AA. Ghost opacity never applies to buttons or text inside actions.
- All actions are real `<button>`s with labels; ghost type is text, not colour alone.
