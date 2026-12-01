// Project-level guards, all runnable without a browser: manifest source, no popup, no secrets or cloud
// endpoints in live code, src/lib stays pure, no skipped tests, no oversized files.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = join(dir, name);
    if (statSync(join(ROOT, rel)).isDirectory()) out.push(...walk(rel, exts));
    else if (exts.some((e) => name.endsWith(e))) out.push(rel);
  }
  return out;
}
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

describe('manifest source (wxt.config.ts)', () => {
  const cfg = stripComments(read('wxt.config.ts'));
  it('has exactly the four permissions', () => {
    const m = /permissions:\s*\[([^\]]*)\]/.exec(cfg);
    expect(m).not.toBeNull();
    expect(m![1].split(',').map((x) => x.trim().replace(/['"]/g, '')).filter(Boolean).sort()).toEqual(['alarms', 'sidePanel', 'storage', 'tabs']);
  });
  it('has no host permissions, no <all_urls>, and no popup', () => {
    expect(cfg).toMatch(/host_permissions:\s*\[\s*\]/);
    expect(cfg).not.toContain('<all_urls>');
    expect(cfg).not.toContain('default_popup');
  });
  it('declares the side panel page and a toolbar action', () => {
    expect(cfg).toMatch(/side_panel:\s*\{\s*default_path:\s*'sidepanel\.html'/);
    expect(cfg).toMatch(/action:\s*\{/);
  });
  it('the icon-click behaviour is set in the background', () => {
    expect(read('entrypoints/background.ts')).toContain('openPanelOnActionClick: true');
  });
  it('the popup entrypoint is gone and the side panel is the only UI page', () => {
    expect(existsSync(join(ROOT, 'entrypoints/popup'))).toBe(false);
    expect(existsSync(join(ROOT, 'entrypoints/sidepanel/index.html'))).toBe(true);
  });
  it('the content script stays disabled (no static matches, runtime registration)', () => {
    const cs = stripComments(read('entrypoints/content.ts'));
    expect(cs).toMatch(/matches:\s*\[\s*\]/);
    expect(cs).toContain("registration: 'runtime'");
  });
});

describe('live code has no secrets and no cloud AI', () => {
  const live = [...walk('src', ['.ts', '.tsx', '.css']), ...walk('entrypoints', ['.ts', '.tsx', '.html']), ...walk('scripts', ['.mjs', '.ts']), 'wxt.config.ts', 'vite.demo.config.ts', 'demo/index.html', '.env.example', 'package.json'];
  it('no cloud endpoint or key shape anywhere', () => {
    for (const f of live) {
      const text = read(f);
      expect(text, f).not.toMatch(/openrouter\.ai/i);
      expect(text, f).not.toMatch(/generativelanguage/i);
      expect(text, f).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
      expect(text, f).not.toMatch(/\bsk-[A-Za-z0-9_-]{16,}/);
      expect(text, f).not.toMatch(/Bearer\s+[A-Za-z0-9._-]{12,}/);
      expect(text, f).not.toMatch(/x-goog-api-key/i);
    }
  });
  it('the names openrouter / gemini appear only in three known places, exactly once each', () => {
    const hits: Record<string, number> = {};
    for (const f of live) {
      const n = read(f).split('\n').filter((l) => /openrouter|gemini(?! nano)/i.test(l)).length;
      if (n) hits[f] = n;
    }
    expect(hits).toEqual({
      'src/lib/storage.ts': 1, // comment: retired settings fields are dropped
      'src/lib/summary-rules.ts': 1, // the gemini.google.com website, recognised as an "AI chat" page
      'entrypoints/background.ts': 1, // one-time cleanup of a key saved by an old build
    });
  });
  it('the only environment file holds no real value', () => {
    expect(read('.env.example')).not.toMatch(/=\s*\S+/);
  });
  it('the app makes no network call at all: no fetch / XMLHttpRequest / WebSocket / sendBeacon in the extension code', () => {
    for (const f of [...walk('src', ['.ts', '.tsx']), ...walk('entrypoints', ['.ts', '.tsx'])]) {
      expect(stripComments(read(f)), f).not.toMatch(/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource)\s*\(/);
    }
  });
  it('.gitignore never ignores .kiro (Kiroween needs it in the repo)', () => {
    const lines = read('.gitignore').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    expect(lines.some((l) => l === '.kiro' || l === '.kiro/' || l === '/.kiro')).toBe(false);
    expect(existsSync(join(ROOT, '.kiro/specs/haunted-tabs/requirements.md'))).toBe(true);
  });
});

describe('structure rules from .kiro/steering/structure.md', () => {
  it('src/lib has no React and no chrome.* API calls (only the guarded storage wrapper may touch chrome)', () => {
    for (const f of walk('src/lib', ['.ts', '.tsx'])) {
      const code = stripComments(read(f));
      expect(code, f).not.toMatch(/from\s+['"]react/);
      if (f !== join('src/lib', 'storage.ts')) expect(code, f).not.toMatch(/\bchrome\.\w+\.\w+\s*\(/);
    }
  });
  it('no source file is over 250 lines', () => {
    const big = [...walk('src', ['.ts', '.tsx', '.css']), ...walk('entrypoints', ['.ts', '.tsx'])]
      .map((f) => [f, read(f).split('\n').length] as const).filter(([, n]) => n > 250);
    expect(big).toEqual([]);
  });
});

describe('the test suite itself', () => {
  const me = relative(ROOT, __filename);
  const banned = ['.only(', '.skip(', '.todo(', 'xit(', 'xdescribe(', 'fit(', 'fdescribe('];
  it('has no focused, skipped or todo tests anywhere', () => {
    for (const f of walk('tests', ['.ts'])) {
      if (f === me) continue;
      const text = read(f);
      for (const b of banned) expect(text.includes(b), `${f} contains ${b}`).toBe(false);
    }
  });
  it('the property tests exist (fast-check is imported and used)', () => {
    const withProps = walk('tests', ['.ts']).filter((f) => /fc\.assert\(/.test(read(f)));
    expect(withProps.length).toBeGreaterThanOrEqual(5);
  });
});
