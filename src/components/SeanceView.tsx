// The Séance tab, laid out as readable sections instead of one compressed block:
// At a glance · By type · By urgency · Heaviest sites · The reading · Oldest ghost · Suggested next steps.
// Numbers and suggestions are computed from the same ghost list as the Ghosts tab; only
// "The reading" can be drafted by the on-device AI, and its source is always shown.
import type { GhostTab } from '../lib/ghosts';
import type { DigestInfo } from '../lib/ai/refresh';
import { LEVEL_INFO, LEVEL_ORDER, TYPE_INFO, TYPE_ORDER } from '../lib/ghost-info';
import { heaviestSites, seanceStats, seanceSuggestions } from '../lib/seance';
import EmptyState from './EmptyState';
import GhostIcon from './GhostIcon';

function Bar({ value, total, className }: { value: number; total: number; className?: string }) {
  return <span className="hw-bar" aria-hidden="true"><span className={`hw-bar-fill ${className ?? ''}`} style={{ width: `${total ? (value / total) * 100 : 0}%` }} /></span>;
}

export default function SeanceView({ ghosts, isDemo, digest, onResurrect }: { ghosts: GhostTab[]; isDemo: boolean; digest: DigestInfo; onResurrect: (g: GhostTab) => void }) {
  if (ghosts.length === 0) {
    return (
      <div id="hw-panel-seance" role="tabpanel" aria-labelledby="hw-tab-seance">
        <EmptyState title="The house is quiet. No ghosts tonight." hint="The séance has nothing to read until tabs are open." />
      </div>
    );
  }
  const s = seanceStats(ghosts);
  const steps = seanceSuggestions(ghosts);
  const sites = heaviestSites(ghosts);
  const tiles: [string, string][] = [['Ghosts', String(s.total)], ['Average haunt', `${s.average}/100`], ['Duplicates', String(s.duplicates)], ['Oldest', `${Math.round(s.oldest?.ageHours ?? 0)}h`]];
  const source = digest.source === 'ai' ? `✨ AI digest${digest.detail ? ` — ${digest.detail}` : ''}` : '📏 Rule-based digest';
  return (
    <div id="hw-panel-seance" role="tabpanel" aria-labelledby="hw-tab-seance" className="hw-seance-page">
      <h2 className="hw-seance-title">🔮 Séance digest</h2>
      {isDemo && <p className="hw-muted">Demo mode — 12 sample ghosts.</p>}

      <section className="hw-seance-card" aria-labelledby="hw-s-glance">
        <h3 id="hw-s-glance">At a glance</h3>
        <dl className="hw-tiles">
          {tiles.map(([k, v]) => (<div key={k} className="hw-tile"><dt>{k}</dt><dd>{v}</dd></div>))}
        </dl>
      </section>

      <section className="hw-seance-card" aria-labelledby="hw-s-type">
        <h3 id="hw-s-type">By type</h3>
        <ul className="hw-rows">
          {TYPE_ORDER.map((t) => (
            <li key={t}><GhostIcon type={t} level="eerie" size={20} /><span className="hw-row-label">{TYPE_INFO[t].plural}</span><Bar value={s.byType[t]} total={s.total} /><b>{s.byType[t]}</b></li>
          ))}
        </ul>
      </section>

      <section className="hw-seance-card" aria-labelledby="hw-s-level">
        <h3 id="hw-s-level">By urgency <span className="hw-muted">(score bands)</span></h3>
        <ul className="hw-rows">
          {LEVEL_ORDER.map((l) => (
            <li key={l}><span className={`hw-group-dot hw-dot-${l}`} aria-hidden="true" /><span className="hw-row-label">{LEVEL_INFO[l].label} <span className="hw-muted">{LEVEL_INFO[l].range}</span></span><Bar value={s.byLevel[l]} total={s.total} className={`hw-dot-${l}`} /><b>{s.byLevel[l]}</b></li>
          ))}
        </ul>
      </section>

      <section className="hw-seance-card" aria-labelledby="hw-s-sites">
        <h3 id="hw-s-sites">Heaviest sites <span className="hw-muted">(average haunt)</span></h3>
        <ul className="hw-rows">
          {sites.map((x) => (
            <li key={x.domain}><span className={`hw-group-dot hw-dot-${x.level}`} aria-hidden="true" /><span className="hw-row-label">{x.domain} <span className="hw-muted">{x.count} {x.count === 1 ? 'tab' : 'tabs'}</span></span><Bar value={x.average} total={100} className={`hw-dot-${x.level}`} /><b>{x.average}</b></li>
          ))}
        </ul>
      </section>
      <section className="hw-seance-card hw-reading" aria-labelledby="hw-s-reading">
        <h3 id="hw-s-reading">The reading</h3>
        <p className="hw-digest-text">{digest.text}</p>
        <p className="hw-muted hw-digest-source">{source}</p>
      </section>

      {s.oldest && (
        <section className="hw-seance-card" aria-labelledby="hw-s-oldest">
          <h3 id="hw-s-oldest">Oldest ghost</h3>
          <p className="hw-oldest-title" title={`${s.oldest.title}\n${s.oldest.url}`}>{s.oldest.title || s.oldest.url}</p>
          <p className="hw-muted">{TYPE_INFO[s.oldest.type].label} · {s.oldest.domain} · {Math.round(s.oldest.ageHours)}h old · score {s.oldest.score} ({LEVEL_INFO[s.oldest.hauntLevel].label})</p>
          <button className="hw-resurrect" onClick={() => onResurrect(s.oldest as GhostTab)}>Resurrect</button>
        </section>
      )}

      <section className="hw-seance-card" aria-labelledby="hw-s-steps">
        <h3 id="hw-s-steps">Suggested next steps</h3>
        <ul className="hw-steps">{steps.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
    </div>
  );
}
