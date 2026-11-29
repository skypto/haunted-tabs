import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { scoreTab, type GhostTab, type RawTabInput } from '../src/lib/ghosts';
import { kindOf, ruleSummaryFor } from '../src/lib/summary-rules';

const now = Date.now();
const H = 3_600_000;
function ghostList(raws: Partial<RawTabInput>[]): GhostTab[] {
  const all: RawTabInput[] = raws.map((r, i) => ({
    id: i + 1, title: `Title ${i}`, url: `https://site${i}.test/a`, pinned: false, audible: false,
    lastAccessed: now - 3 * H, windowId: 1, ...r,
  }));
  return all.map((t) => scoreTab(t, all, now));
}
const one = (r: Partial<RawTabInput>) => { const g = ghostList([r]); return ruleSummaryFor(g[0], g); };

describe('kindOf', () => {
  it.each([
    ['https://mail.google.com/mail/u/0/', 'Inbox', 'Email'],
    ['https://www.youtube.com/watch?v=1', 'x', 'Video'],
    ['https://github.com/o/r/pull/12', 'x', 'Pull request'],
    ['https://github.com/o/r/issues/3', 'x', 'Issue'],
    ['https://github.com/o/r', 'x', 'Code repo'],
    ['https://vscode.dev/', 'x', 'Code editor'],
    ['https://kdp.amazon.com/en_US/', 'x', 'Shopping page'],
    ['https://stackoverflow.com/questions/1', 'x', 'Q&A thread'],
    ['https://example.test/login', 'Sign in', 'Sign-in page'],
    ['https://example.test/x', 'Reset Your Password', 'Sign-in page'],
    ['https://example.test/x', 'Plain', 'Web page'],
  ])('%s -> %s', (url, title, kind) => {
    const g = ghostList([{ url, title }])[0];
    expect(kindOf(g)).toBe(kind);
  });
});

describe('ruleSummaryFor', () => {
  it('does not repeat the title or the domain already on the card', () => {
    const s = one({ title: 'Quarterly planning notes', url: 'https://notes.example.test/q' });
    expect(s).not.toContain('Quarterly');
    expect(s).not.toContain('notes.example.test');
  });
  it('specter: says how many copies and to keep one', () => {
    const g = ghostList([{ url: 'https://a.test/x' }, { url: 'https://a.test/x' }, { url: 'https://a.test/x' }]);
    const s = ruleSummaryFor(g[0], g);
    expect(s).toContain('open 3 times');
    expect(s).toContain('Keep one');
  });
  it('poltergeist tells you to pause it', () => {
    expect(one({ audible: true, url: 'https://www.youtube.com/watch?v=1' })).toMatch(/^Video — making noise/);
  });
  it('shade mentions days pinned', () => {
    expect(one({ pinned: true, lastAccessed: now - 24 * 12 * H })).toContain('pinned, untouched for 12 days');
  });
  it('wraith hint follows haunt level', () => {
    expect(one({ lastAccessed: now - 1 * H })).toContain('still fresh');
    expect(one({ lastAccessed: now - 30 * H })).toContain('idle for a while');
    expect(one({ lastAccessed: now - 24 * 4 * H })).toContain('going stale');
    expect(one({ lastAccessed: now - 24 * 14 * H })).toContain('long forgotten'); // 12d scores 79 (haunted); 14d scores 81 (possessed)
  });
  it('counts other tabs on the same site', () => {
    const g = ghostList([{ url: 'https://docs.example.test/a' }, { url: 'https://docs.example.test/b' }, { url: 'https://docs.example.test/c' }]);
    expect(ruleSummaryFor(g[0], g)).toContain('(+2 more on this site)');
  });
  it('flags untitled tabs', () => {
    expect(one({ title: '' })).toContain('Untitled tab.');
  });
  it('property: never empty, never over 110 chars, deterministic', () => {
    fc.assert(fc.property(fc.string(), fc.webUrl(), fc.integer({ min: 0, max: 24 * 400 }), fc.boolean(), fc.boolean(), (title, url, h, pinned, audible) => {
      const g = ghostList([{ title, url, lastAccessed: now - h * H, pinned, audible }]);
      const a = ruleSummaryFor(g[0], g);
      return a.length > 0 && a.length <= 110 && a === ruleSummaryFor(g[0], g);
    }), { numRuns: 200 });
  });
});

describe('regressions', () => {
  it('a portal title that merely lists "Search" is not Search results', () => {
    const g = ghostList([{ title: 'Yahoo! Canada | Mail, Weather, Search, Politics, News', url: 'https://ca.yahoo.com/' }])[0];
    expect(kindOf(g)).toBe('Web page');
  });
  it('real search pages still are', () => {
    expect(kindOf(ghostList([{ title: 'cats - Search', url: 'https://example.test/search?q=cats' }])[0])).toBe('Search results');
  });
});
