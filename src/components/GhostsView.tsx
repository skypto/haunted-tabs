// The Ghosts tab: toolbar (search, type filter, haunt-level filter, Banish) pinned on top, then the ghost list
// grouped by haunt level. Grouping is by score band, so the order is the same as the flat list.
import { useMemo, useState } from 'react';
import type { GhostTab } from '../lib/ghosts';
import { ruleResult, type SummaryResult } from '../lib/ai';
import { archiveGhost } from '../chrome/archive';
import { closeWithUndo, focusGhost } from '../chrome/actions';
import { pickBanishable } from '../lib/banish';
import { defaultCollapsed, groupByLevel } from '../lib/group-ghosts';
import { countByLevel, matchesLevel, matchesQuery } from '../lib/ghost-search';
import { LEVEL_INFO, TYPE_INFO, type HauntLevel } from '../lib/ghost-info';
import GhostCard from './GhostCard';
import GhostFilter, { type GhostFilterValue } from './GhostFilter';
import LevelFilter, { type LevelFilterValue } from './LevelFilter';
import EmptyState from './EmptyState';

export default function GhostsView({
  ghosts, loading, isDemo, summaries, removeLocal, notify, filter, setFilter, open, setOpen,
}: {
  ghosts: GhostTab[];
  loading: boolean;
  isDemo: boolean;
  summaries: Map<number, SummaryResult>;
  removeLocal: (id: number) => void;
  notify: (text: string) => void;
  /** Remembered between openings (panel state). */
  filter: GhostFilterValue;
  setFilter: (f: GhostFilterValue) => void;
  open: Partial<Record<HauntLevel, boolean>>;
  setOpen: (o: Partial<Record<HauntLevel, boolean>>) => void;
}) {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<LevelFilterValue>('all');
  const [confirmBanish, setConfirmBanish] = useState(false);

  const summaryOf = (g: GhostTab): SummaryResult => summaries.get(g.id) ?? ruleResult(g, ghosts);
  const banishable = useMemo(() => pickBanishable(ghosts), [ghosts]);
  const counts = useMemo(() => {
    const c: Record<GhostFilterValue, number> = { all: ghosts.length, wraith: 0, specter: 0, poltergeist: 0, shade: 0 };
    for (const g of ghosts) c[g.type] += 1;
    return c;
  }, [ghosts]);
  const levelCounts = useMemo(() => countByLevel(ghosts), [ghosts]);
  const searching = query.trim() !== '';
  const visible = useMemo(
    () => ghosts.filter((g) => (filter === 'all' || g.type === filter) && matchesLevel(g, level) && matchesQuery(g, summaries.get(g.id)?.text ?? ruleResult(g, ghosts).text, query)),
    [ghosts, filter, level, query, summaries],
  );
  const groups = useMemo(() => groupByLevel(visible), [visible]);

  async function exorcise(g: GhostTab) {
    await closeWithUndo(g);
    removeLocal(g.id);
    if (isDemo) notify(`Exorcised "${g.title}" (demo mode: nothing was closed)`);
  }
  async function archive(g: GhostTab) {
    await archiveGhost(g, summaryOf(g).text);
    removeLocal(g.id);
    notify(`Archived "${g.title}". It now rests in the Graveyard.`);
  }
  async function banish() {
    setConfirmBanish(false);
    const batchId = String(Date.now());
    for (const g of banishable) { await closeWithUndo(g, batchId); removeLocal(g.id); }
  }

  return (
    <div id="hw-panel-ghosts" role="tabpanel" aria-labelledby="hw-tab-ghosts">
      <div className="hw-toolbar">
        <div className="hw-search">
          <input type="search" aria-label="Search ghosts" placeholder="Search title, site or summary" value={query} onChange={(e) => setQuery(e.target.value)} />
          {searching && <button onClick={() => setQuery('')} aria-label="Clear search">Clear</button>}
        </div>
        <GhostFilter value={filter} onChange={setFilter} counts={counts} />
        <LevelFilter value={level} onChange={setLevel} counts={levelCounts} />
        {(confirmBanish && banishable.length > 0 ? (
          <div className="hw-confirm" role="alertdialog" aria-label="Confirm banish">
            <p><strong>Banish {banishable.length} duplicate{banishable.length === 1 ? '' : 's'}?</strong></p>
            <p className="hw-muted">Closes the extra copies and keeps one of each page. Undo for 30s.</p>
            <button onClick={() => void banish()}>Banish</button>{' '}
            <button onClick={() => setConfirmBanish(false)}>Cancel</button>
          </div>
        ) : (
          <button className="hw-banish-all" disabled={banishable.length === 0} onClick={() => setConfirmBanish(true)} title={banishable.length === 0 ? 'No duplicate tabs right now' : 'Close the extra copies of duplicated pages (keeps one of each)'}>
            Banish all duplicates ({banishable.length})
          </button>
        ))}
        {searching && <p className="hw-muted hw-count" role="status">{visible.length} of {ghosts.length} ghosts</p>}
      </div>

      {isDemo && <div className="hw-notice" role="note">Demo mode — 12 sample ghosts, no key needed</div>}
      {loading && <EmptyState title="Summoning ghosts…" />}
      {!loading && ghosts.length === 0 && <EmptyState title="No ghosts. The house is quiet… for now." hint="Open a few tabs and they will show up here." />}
      {!loading && ghosts.length > 0 && visible.length === 0 && (
        <EmptyState title={query.trim() !== '' ? 'No ghosts match your search.' : level !== 'all' ? `No ${LEVEL_INFO[level].label.toLowerCase()} ghosts here.` : filter !== 'all' ? `No ${TYPE_INFO[filter].plural.toLowerCase()} here.` : 'No ghosts match.'} hint="Try All, or clear the search." />
      )}

      {groups.map((gr) => {
        const collapsed = !searching && (open[gr.level] === undefined ? defaultCollapsed(gr, groups) : !open[gr.level]);
        return (
          <section key={gr.level} className="hw-group" aria-label={`${gr.label} ghosts`}>
            <h3 className="hw-group-head">
              <button aria-expanded={!collapsed} aria-controls={`hw-group-${gr.level}`} onClick={() => setOpen({ ...open, [gr.level]: collapsed })}>
                <span className={`hw-group-dot hw-dot-${gr.level}`} aria-hidden="true" />
                {gr.label} <span className="hw-muted">score {gr.range}</span>
                <span className="hw-group-count">{gr.ghosts.length}</span>
                <span className="hw-group-toggle">{collapsed ? `Show ${gr.ghosts.length}` : 'Hide'}</span>
              </button>
            </h3>
            {!collapsed && (
              <div id={`hw-group-${gr.level}`}>
                {gr.ghosts.map((g) => {
                  const s = summaryOf(g);
                  return (
                    <GhostCard
                      key={`${g.id}-${g.url}`}
                      ghost={g}
                      summary={s.text}
                      summarySource={s.source}
                      sourceDetail={s.detail}
                      onResurrect={() => { if (isDemo) notify(`Demo mode: this would switch to "${g.title}".`); else void focusGhost(g); }}
                      onExorcise={() => void exorcise(g)}
                      onArchive={() => void archive(g)}
                    />
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
