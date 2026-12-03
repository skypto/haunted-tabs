// The filled orange Settings buttons (Download model, Test connection): readable, never faded.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, '..', 'src/styles/haunted.css'), 'utf8');
const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]] as const);
const body = (selector: string) => rules.filter(([s]) => s === selector).map(([, b]) => b).join(';');

function token(name: string): string {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token ${name} not found`);
  return m[1];
}
function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('primary Settings buttons', () => {
  const base = body('.hw-settings button.hw-primary');
  const off = body('.hw-settings button.hw-primary:disabled');
  it('exist, with a glow made from box-shadow', () => {
    expect(base).toMatch(/background:\s*var\(--hw-orange\)/);
    expect(base).toMatch(/box-shadow:/);
    expect(base).toMatch(/font-weight:\s*700/);
  });
  it('dark text on the orange fill passes WCAG AA (4.5:1), also on hover', () => {
    expect(base).toMatch(/color:\s*var\(--hw-ink\)/);
    expect(contrast(token('hw-ink'), token('hw-orange'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('hw-ink'), '#ff9350')).toBeGreaterThanOrEqual(4.5);
  });
  it('disabled or busy changes colour and border, never opacity or a filter', () => {
    expect(off).toMatch(/border-style:\s*dashed/);
    expect(off).toMatch(/box-shadow:\s*none/);
    for (const b of [base, off, body('.hw-settings button.hw-primary:hover:not(:disabled)')]) {
      expect(b).not.toMatch(/(^|[;\s])opacity\s*:/);
      expect(b).not.toMatch(/filter\s*:/);
    }
  });
  it('is applied to exactly the two Summaries buttons', () => {
    const src = readFileSync(join(__dirname, '..', 'src/components/AiSettings.tsx'), 'utf8');
    expect(src.match(/className="hw-primary"/g)?.length).toBe(2);
  });
});
