// Settings (gear, top right): Summaries, Haunt effects, quick guide, About. One place for every control.
import { useEffect, useRef } from 'react';
import AiSettings from './AiSettings';
import GhostGuide from './GhostGuide';
import HauntControls from './HauntControls';
import type { HauntState } from './useHaunt';
import type { Density } from '../lib/panel-state';

export default function SettingsView({ haunt, onBack, density, setDensity }: { haunt: HauntState; onBack: () => void; density: Density; setDensity: (d: Density) => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <div className="hw-settings-view" role="region" aria-labelledby="hw-settings-title">
      <div className="hw-settings-top">
        <button className="hw-back" onClick={onBack}>← Back</button>
        <h2 id="hw-settings-title" ref={heading} tabIndex={-1}>Settings</h2>
      </div>
      <section className="hw-settings" aria-labelledby="hw-set-summaries">
        <h3 id="hw-set-summaries">Summaries</h3>
        <AiSettings />
      </section>
      <section className="hw-settings" aria-labelledby="hw-set-effects">
        <h3 id="hw-set-effects">Haunt effects</h3>
        <HauntControls {...haunt} />
      </section>
      <section className="hw-settings" aria-labelledby="hw-set-display">
        <h3 id="hw-set-display">Display</h3>
        <fieldset className="hw-row" aria-label="Card density">
          <legend>Card density</legend>
          <label><input type="radio" name="density" checked={density === 'comfortable'} onChange={() => setDensity('comfortable')} /> Comfortable (two-line titles and summaries)</label>
          <label><input type="radio" name="density" checked={density === 'compact'} onChange={() => setDensity('compact')} /> Compact (one line each, more ghosts per screen)</label>
        </fieldset>
        <p className="hw-muted">Compact never hides the ghost type, the score, the summary source or any action.</p>
      </section>
      <section className="hw-settings" aria-labelledby="hw-set-guide">
        <h3 id="hw-set-guide">Quick guide</h3>
        <GhostGuide />
      </section>
      <section className="hw-settings" aria-labelledby="hw-set-about">
        <h3 id="hw-set-about">About</h3>
        <p className="hw-muted">
          Page haunting (fog over web pages) is <strong>off</strong>. It is an opt-in feature that is not enabled in
          this version: the content script is disabled and never reads page content.
        </p>
      </section>
    </div>
  );
}
