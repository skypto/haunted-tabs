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

- Primary button (Settings → Summaries: Download model, Test connection): `--hw-orange` fill, `--hw-ink` bold text (about 7:1), soft glow via `box-shadow` only; busy or disabled switches to the muted dashed style. Never opacity or filter.
## Motion
- Flicker: `hw-flicker` 2.4s, possessed cards only. It pulses the ghost icon and a red glow, never the text (a dipping title would fail AA mid-flicker). A slow stutter (two quick dips, then a longer one) every 2.4s. Spooky dips to 30% of base, Possessed to 10%. Only cards scoring 80+ flicker.
- Fog: `hw-fog` slow translate, header / Graveyard only.
- All motion disabled under `prefers-reduced-motion` and with the effects-off toggle.

## Ghost opacity mapping (haunt score → card opacity)
- 0–29 calm: 1.00
- 30–54 eerie: 0.85
- 55–79 haunted: 0.70
- 80–100 possessed: 0.55 + flicker

Opacity applies to the ghost icon, the title and the card fill (the card blends toward the ink background). The meta line (type, domain, age, **haunt score**), summary and source label are never faded, so AA contrast holds even at 0.55. Buttons and action text are never faded.

## Intensity
- **Calm:** colours only (level-coloured edge bar and border), no fade, flicker or fog.
- **Spooky:** opacity + possessed flicker + light fog.
- **Possessed (default):** stronger flicker + stronger fog + ghost icon drift (haunted and possessed cards).
- **Effects off:** no fade, flicker, fog, drift or edge bar; borders and numbers still carry the score.
- **Edge bar (all intensities, not effects-off):** 6px static left edge on every card: green calm, amber eerie, orange haunted, red possessed.
- Changing intensity never changes data, order, or actions.

## Spacing and type scale (R16)
- Spacing: `--hw-space-1..5` = 4 / 8 / 12 / 16 / 24 px. Type: `--hw-fs-sm` 12, `--hw-fs-md` 13, `--hw-fs-lg` 18, `--hw-fs-xl` 22 (10–11 px only for badges and source labels).
- No new colours were added by the redesign.

## Side panel layout
- Header (logo, title, gear top right, one stat line with the average-haunt meter) → tabs **Ghosts · Séance · Graveyard** (counts in the labels) → scrolling content → toast bar (below the content, never over buttons).
- Ghosts: sticky toolbar (search, type chips, haunt-level chips, Banish when there is something to banish), then groups **Possessed 80+ · Haunted 55–79 · Eerie 30–54 · Calm 0–29**, each collapsible. Calm starts collapsed above 8 cards when other groups exist. Group order = score order.
- Card: icon, title (2-line clamp, full text in tooltip), score badge with level word, meta (type · domain · age), summary, source label, three actions in one row.
- Settings (gear): Summaries, Haunt effects, Display (Comfortable / Compact), Quick guide, About. Designed for 320–640 px wide.

## Ghost icons (R12)
Inline SVG, 32×32 viewBox: shared body + **type accessory** (Wraith wisp, Specter dashed twin, Poltergeist jolt + tilt, Shade pin on a dark body) + **face by level** (calm smile, eerie wide eyes, haunted hollow eyes + orange glow, possessed slanted eyes + jagged mouth + red glow). Decorative (`aria-hidden`); the type is always written as text. Body contrast ≥ 3:1 at every fade level (tested).
