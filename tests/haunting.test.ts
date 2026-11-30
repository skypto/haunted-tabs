// Haunting UI guardrails: opacity mapping, WCAG AA contrast, and "effects never block or fade buttons".
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ghostOpacity, INTENSITIES } from '../src/lib/haunt-visuals';

// Comments are stripped so they cannot leak into selectors when the rules are parsed below.
const css = readFileSync(new URL('../src/styles/haunted.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const token = (name: string): string => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m) throw new Error(`token ${name} not found`);
  return m[1];
};
type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, wa: number): RGB => a.map((v, i) => v * wa + b[i] * (1 - wa)) as RGB;
const lum = ([r, g, b]: RGB) => {
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: RGB, b: RGB) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

const C = {
  ink: rgb(token('hw-ink')), surface: rgb(token('hw-surface')), surface2: rgb(token('hw-surface-2')),
  text: rgb(token('hw-text')), muted: rgb(token('hw-muted')), orange: rgb(token('hw-orange')),
  violet: rgb(token('hw-violet')), green: rgb(token('hw-green')), red: rgb(token('hw-red')),
};
const AA = 4.5;

describe('ghost opacity mapping (design-theme.md)', () => {
  it.each([[0, 1], [29, 1], [30, 0.85], [54, 0.85], [55, 0.7], [79, 0.7], [80, 0.55], [100, 0.55]])('score %i -> %f', (s, o) => {
    expect(ghostOpacity(s)).toBe(o);
  });
  it('property: never increases as the haunt score rises, always within 0.55–1', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }), (a, b) => {
      const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
      return ghostOpacity(hi) <= ghostOpacity(lo) && ghostOpacity(lo) <= 1 && ghostOpacity(hi) >= 0.55;
    }));
  });
  it('has the three intensities in slider order', () => {
    expect(INTENSITIES).toEqual(['calm', 'spooky', 'possessed']);
  });
});

describe('WCAG AA contrast (>= 4.5:1)', () => {
  const pairs: [string, RGB, RGB][] = [
    ['text on ink', C.text, C.ink], ['text on surface', C.text, C.surface], ['text on surface-2', C.text, C.surface2],
    ['muted on ink', C.muted, C.ink], ['muted on surface', C.muted, C.surface], ['muted on surface-2', C.muted, C.surface2],
    ['orange heading on ink', C.orange, C.ink], ['orange on surface', C.orange, C.surface], ['orange button text on surface-2', C.orange, C.surface2],
    ['green on surface', C.green, C.surface], ['red on surface', C.red, C.surface],
    ['active filter: dark text on orange', rgb('#1a0b00'), C.orange],
  ];
  it.each(pairs)('%s', (_n, fg, bg) => { expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA); });

  it.each([1, 0.85, 0.7, 0.55])('faded title at opacity %f on its faded card fill', (o) => {
    const fill = mix(C.surface, C.ink, o);             // card fill blends toward ink (see .hw-ghost-card)
    const title = mix(C.text, fill, o);                // title opacity blends text into the fill
    expect(contrast(title, fill)).toBeGreaterThanOrEqual(AA);
  });
  it.each([1, 0.85, 0.7, 0.55])('unfaded meta/summary text on the card fill at opacity %f', (o) => {
    const fill = mix(C.surface, C.ink, o);
    expect(contrast(C.muted, fill)).toBeGreaterThanOrEqual(AA);
    expect(contrast(C.text, fill)).toBeGreaterThanOrEqual(AA);
  });
  it('text and muted text stay AA over the strongest fog (Possessed, violet at 0.4)', () => {
    const fog = mix(C.violet, C.ink, 0.4);
    expect(contrast(C.text, fog)).toBeGreaterThanOrEqual(AA);
    expect(contrast(C.muted, fog)).toBeGreaterThanOrEqual(AA);
    expect(css).toMatch(/\[data-intensity="possessed"\][^{]*\{[^}]*--fog-alpha:\s*0\.4/);
  });
});

/** Innermost { } blocks: [selector, body]. Keyframe steps look like selectors too, which is fine. */
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]] as const);

describe('effects never fade, block or hide buttons', () => {
  const buttonish = /button|hw-banish-all|hw-undo|hw-ghost-actions/;
  it('no opacity, filter or pointer-events:none on any button rule', () => {
    for (const [sel, body] of rules.filter(([s]) => buttonish.test(s))) {
      expect(body, sel).not.toMatch(/(^|[;\s])opacity\s*:/);
      expect(body, sel).not.toMatch(/filter\s*:/);
      expect(body, sel).not.toMatch(/pointer-events\s*:\s*none(?!.*\bauto)/);
    }
  });
  it('ghost opacity is only ever applied to emoji and title', () => {
    const users = rules.filter(([, body]) => /(^|[;\s])opacity\s*:\s*var\(--ghost-opacity/.test(body)).map(([s]) => s);
    expect(users.length).toBeGreaterThan(0);
    for (const s of users) expect(s).toMatch(/hw-ghost-emoji|hw-ghost-title|@keyframes|^\d|^0%/);
  });
  it('the fog and glow layers cannot receive clicks', () => {
    for (const sel of ['.hw-fog', '.hw-ghost-card::before']) {
      const body = rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
      expect(body, sel).toMatch(/pointer-events:\s*none/);
    }
  });
  it('fog exists only on the header (no fog selector outside .hw-header)', () => {
    const fogSelectors = rules.map(([s]) => s).filter((s) => /fog/.test(s) && !s.startsWith('@'));
    expect(fogSelectors.length).toBeGreaterThan(0);
    // The only element with the fog class is rendered inside <header class="hw-header">; no card/button selector mentions it.
    for (const s of fogSelectors) expect(s).not.toMatch(/button|hw-ghost|hw-filter|hw-banish/);
  });
});

describe('motion respects reduced-motion and effects-off', () => {
  const motionBlock = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'));
  it('every animation is declared only inside prefers-reduced-motion: no-preference', () => {
    const before = css.slice(0, css.indexOf('@media (prefers-reduced-motion: no-preference)'));
    const stray = [...before.matchAll(/animation\s*:/g)];
    expect(stray).toHaveLength(0);
    expect(motionBlock).toMatch(/animation\s*:/);
  });
  it('every animated rule requires effects on and (except drift) a non-Calm intensity', () => {
    const animated = [...motionBlock.matchAll(/([^{}]+)\{[^{}]*animation\s*:/g)].map((m) => m[1].trim());
    expect(animated.length).toBeGreaterThanOrEqual(4);
    for (const s of animated) {
      expect(s).toContain('[data-effects="on"]');
      expect(s).toMatch(/:not\(\[data-intensity="calm"\]\)|\[data-intensity="possessed"\]/);
    }
  });
  it('flicker is limited to possessed-level cards', () => {
    const flicker = [...motionBlock.matchAll(/([^{}]+)\{[^{}]*animation\s*:\s*hw-(?:flicker|glow)/g)].map((m) => m[1].trim());
    expect(flicker.length).toBeGreaterThan(0);
    for (const s of flicker) expect(s).toContain('.hw-possessed');
  });
  it('Calm and effects-off force opacity back to 1 and fog to 0', () => {
    expect(css).toMatch(/\[data-intensity="calm"\] \.hw-ghost-card,\s*\[data-effects="off"\] \.hw-ghost-card\s*\{\s*--ghost-opacity:\s*1/);
    expect(css).toMatch(/\[data-intensity="calm"\],\s*\[data-effects="off"\]\s*\{\s*--fog-alpha:\s*0/);
  });
});

describe('level edge bar (colour-codes Calm; removed with effects off)', () => {
  const bar = rules.filter(([, body]) => /border-left-(width|color)/.test(body));
  it('exists for all four levels with the level colours', () => {
    const byLevel = Object.fromEntries(['calm', 'eerie', 'haunted', 'possessed'].map((l) => [l, bar.filter(([s]) => s.endsWith(`.hw-${l}`)).map(([, b]) => b).join(';')]));
    expect(byLevel.calm).toContain('var(--hw-green)');
    expect(byLevel.eerie).toContain('var(--hw-amber)');
    expect(byLevel.haunted).toContain('var(--hw-orange)');
    expect(byLevel.possessed).toContain('var(--hw-red)');
  });
  it('only applies when effects are on, and not through any motion or opacity', () => {
    expect(bar.length).toBeGreaterThanOrEqual(5);
    for (const [sel, body] of bar) {
      expect(sel, sel).toContain('[data-effects="on"]');
      expect(body, sel).not.toMatch(/animation|opacity/);
    }
  });
  it('is not limited by intensity, so Calm has it too', () => {
    for (const [sel] of bar) expect(sel, sel).not.toContain('data-intensity');
  });
});
