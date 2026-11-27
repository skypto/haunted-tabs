# Design tokens — Haunted Tabs

## Palette
| Token | Value | Use |
|---|---|---|
| `--hw-ink` | #0b0714 | Page background |
| `--hw-surface` | #17102a | Cards |
| `--hw-surface-2` | #221741 | Buttons, meter track |
| `--hw-text` | #f2ecff | Primary text |
| `--hw-muted` | #b8a8d9 | Secondary text |
| `--hw-orange` | #ff7a1a | Pumpkin — primary accent, headers |
| `--hw-violet` | #8b5cf6 | Violet — secondary accent, séance |
| `--hw-green` | #34d399 | Calm (<30) |
| `--hw-amber` | #fbbf24 | Eerie (30–54) |
| `--hw-red` | #f87171 | Possessed (80+) |

## Type
- UI: system-ui stack. Display (headings): Georgia, serif — gives the séance / storybook feel without a webfont download.
- Ghost title 13px, meta 11px, summary 12px, source label 10px.

## Motion
- Flicker: `hw-flicker` 2.4s, possessed cards only, opacity dips to 75% of base.
- Fog: `hw-fog` slow translate, header / Graveyard only.
- All motion disabled under `prefers-reduced-motion` and with the effects-off toggle.

## Ghost opacity mapping (haunt score → card opacity)
- 0–29 calm: 1.00
- 30–54 eerie: 0.85
- 55–79 haunted: 0.70
- 80–100 possessed: 0.55 + flicker

Buttons and action text are never faded. Opacity applies to the card body only.

## Intensity
- **Calm:** colours only, no flicker, no fog.
- **Spooky (default):** opacity + possessed flicker + light fog.
- **Possessed:** stronger flicker + fog + ghost emoji drift.
- Changing intensity never changes data, order, or actions.

## Page haunting (content script, opt-in only)
Disabled by default. When enabled in Settings, a subtle fog overlay (`pointer-events: none`) on the current page. Never reads page content, never blocks clicks.
