// The Séance tab: stat tiles and a by-type breakdown (same data as the Haunted tab) above the
// digest text, which is AI-drafted when the on-device model answers and rule-based otherwise.
import type { GhostTab } from '../lib/ghosts';
import type { DigestInfo } from '../lib/ai/refresh';
import { TYPE_INFO, TYPE_ORDER } from '../lib/ghost-info';
import EmptyState from './EmptyState';
import GhostIcon from './GhostIcon';

export default function SeanceView({ ghosts, isDemo, digest }: { ghosts: GhostTab[]; isDemo: boolean; digest: DigestInfo }) {
  if (ghosts.length === 0) {
    return (
      <div id="hw-panel-seance" role="tabpanel" aria-labelledby="hw-tab-seance">
        <EmptyState title="The house is quiet. No ghosts tonight." hint="The séance has nothing to read until tabs are open." />
      </div>
    );
  }
  const avg = Math.round(ghosts.reduce((s, g) => s + g.score, 0) / ghosts.length);
  const dupes = ghosts.filter((g) => g.type === 'specter').length;
  const oldest = Math.round(Math.max(...ghosts.map((g) => g.ageHours)));
  const tiles: [string, string][] = [['Ghosts', String(ghosts.length)], ['Average haunt', `${avg}/100`], ['Duplicates', String(dupes)], ['Oldest', `${oldest}h`]];
  return (
    <div id="hw-panel-seance" role="tabpanel" aria-labelledby="hw-tab-seance">
      <section className="hw-seance" aria-label="Séance digest">
        <h2>🔮 Séance digest</h2>
        <dl className="hw-tiles">
          {tiles.map(([k, v]) => (<div key={k} className="hw-tile"><dt>{k}</dt><dd>{v}</dd></div>))}
        </dl>
        <ul className="hw-types" aria-label="Ghosts by type">
          {TYPE_ORDER.map((t) => (
            <li key={t}><GhostIcon type={t} level="eerie" size={18} /> {TYPE_INFO[t].plural} <b>{ghosts.filter((g) => g.type === t).length}</b></li>
          ))}
        </ul>
        <p>{digest.text}</p>
        <p className="hw-muted">
          {isDemo ? 'Demo mode — 12 sample ghosts. ' : ''}
          {digest.source === 'ai' ? `✨ AI digest${digest.detail ? ` — ${digest.detail}` : ''}` : '📏 Rule-based digest'}
        </p>
      </section>
    </div>
  );
}
