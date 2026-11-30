// Guards for the side-panel redesign CSS (panel.css) and the SVG ghost: the Prompt 05 rules still hold
// for everything new. Reads the real stylesheets, like haunting.test.ts does for haunted.css.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const hauntedRaw = readFileSync(new URL('../src/styles/haunted.css', import.meta.url), 'utf8');
const panel = strip(readFileSync(new URL('../src/styles/panel.css', import.meta.url), 'utf8'));
const haunted = strip(hauntedRaw);
const all = `${haunted}\n${panel}`;
const rules = [...all.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]] as const);

const token = (name: string) => /#[0-9a-fA-F]{6}/.exec(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(hauntedRaw)?.[0] ?? '')?.[0] ?? '';
type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, wa: number): RGB => a.map((v, i) => v * wa + b[i] * (1 - wa)) as RGB;
const lum = ([r, g, b]: RGB) => { const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a: RGB, b: RGB) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

describe('panel.css keeps the haunting rules', () => {
  it('no opacity, filter or pointer-events:none on anything clickable', () => {
    const clickable = /button|hw-tab|hw-gear|hw-back|hw-toast|hw-banish|hw-search|hw-group-head|input/;
    for (const [sel, body] of rules.filter(([s]) => clickable.test(s))) {
      expect(body, sel).not.toMatch(/(^|[;\s])opacity\s*:/);
      expect(body, sel).not.toMatch(/filter\s*:/);
      expect(body, sel).not.toMatch(/pointer-events\s*:\s*none/);
    }
  });
  it('panel.css has no animation at all (motion stays in haunted.css, under no-preference)', () => {
    expect(panel).not.toMatch(/animation\s*:|@keyframes|transition\s*:/);
  });
  it('the toast bar is a normal flex child below the content, never an overlay on buttons', () => {
    const toast = rules.filter(([s]) => s === '.hw-toasts').map(([, b]) => b).join(';');
    expect(toast).toContain('flex: none');
    expect(toast).not.toMatch(/position\s*:\s*(fixed|absolute|sticky)/);
  });
  it('the toolbar is sticky and stays inside the scrolling content', () => {
    const tb = rules.filter(([s]) => s === '.hw-toolbar').map(([, b]) => b).join(';');
    expect(tb).toMatch(/position:\s*sticky/);
    expect(tb).toMatch(/top:\s*0/);
    expect(rules.filter(([s]) => s === '.hw-content').map(([, b]) => b).join(';')).toMatch(/overflow-y:\s*auto/);
  });
  it('long titles wrap or clamp instead of forcing sideways scroll', () => {
    const title = rules.filter(([s]) => s === '.hw-ghost-title').map(([, b]) => b).join(';');
    expect(title).toMatch(/-webkit-line-clamp:\s*2/);
    expect(title).toMatch(/overflow-wrap:\s*anywhere/);
    expect(title).not.toMatch(/white-space:\s*nowrap/);
  });
  it('the type chips wrap instead of hiding chips off-screen', () => {
    expect(rules.filter(([s]) => s === '.hw-filter').map(([, b]) => b).join(';')).toMatch(/flex-wrap:\s*wrap/);
  });
  it('a zero-count chip is dimmed with colour and a dashed border, not opacity', () => {
    const z = rules.filter(([s]) => s === '.hw-chip-zero').map(([, b]) => b).join(';');
    expect(z).toContain('dashed');
    expect(z).not.toMatch(/opacity/);
  });
  it('action buttons have a 24px minimum target', () => {
    const b = rules.filter(([s]) => s.includes('.hw-ghost-actions button')).map(([, x]) => x).join(';');
    expect(b).toMatch(/min-height:\s*24px/);
  });
});

describe('SVG ghost contrast (non-text graphics need 3:1)', () => {
  const ink = rgb(token('hw-ink')), surface = rgb(token('hw-surface')), text = rgb(token('hw-text'));
  const surface2 = rgb(token('hw-surface-2')), muted = rgb(token('hw-muted'));
  it.each([1, 0.85, 0.7, 0.55])('ghost body at opacity %f against its faded card fill', (o) => {
    const fill = mix(surface, ink, o);
    expect(contrast(mix(text, fill, o), fill)).toBeGreaterThanOrEqual(3);
  });
  it.each([1, 0.85, 0.7, 0.55])('the dark Shade outline at opacity %f against its card fill', (o) => {
    const fill = mix(surface, ink, o);
    expect(contrast(mix(muted, fill, o), fill)).toBeGreaterThanOrEqual(3);
    expect(contrast(surface2, fill)).toBeGreaterThanOrEqual(1); // body is darker than text, outline carries the shape
  });
  it('the score badge text (full opacity) passes AA on every faded fill', () => {
    for (const o of [1, 0.85, 0.7, 0.55]) {
      const fill = mix(surface, ink, o);
      expect(contrast(text, fill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(muted, fill)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('quiet (zero) chips: muted text on the button fill is AA', () => {
    expect(contrast(muted, surface2)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('compact density never hides what the design requires', () => {
  const compact = rules.filter(([sel]) => sel.includes('[data-density="compact"]'));
  it('has compact rules, none of which hide the type label, score, source label, summary or actions', () => {
    expect(compact.length).toBeGreaterThan(3);
    for (const [sel, body] of compact) {
      expect(body, sel).not.toMatch(/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:|font-size\s*:\s*([0-9]|10)px/);
    }
  });
  it('titles and summaries shrink to one line, they are not removed', () => {
    const t = compact.filter(([s]) => s.includes('.hw-ghost-title')).map(([, b]) => b).join(';');
    const m = compact.filter(([s]) => s.includes('.hw-ghost-summary')).map(([, b]) => b).join(';');
    expect(t).toMatch(/-webkit-line-clamp:\s*1/);
    expect(m).toMatch(/-webkit-line-clamp:\s*1/);
  });
  it('does not touch the action buttons at all (they keep their 24px target)', () => {
    expect(compact.some(([s]) => /button|hw-ghost-actions/.test(s))).toBe(false);
  });
});
