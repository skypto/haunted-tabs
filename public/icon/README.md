# Extension icons

`icon.svg` is the source ghost. The PNGs are already included in this pack,
exported from `icon.svg` on 2026-11-25 and verified in a clean build:

- `icon16.png` (16x16)
- `icon32.png` (32x32)
- `icon48.png` (48x48)
- `icon128.png` (128x128)

Keep the filenames exactly as listed — `wxt.config.ts` references them. If you
ever change `icon.svg`, re-export the four PNGs (any SVG-to-PNG tool works,
e.g. `rsvg-convert`, ImageMagick, or an online converter).
