// Summaries settings: Local AI vs rule-based, coverage, Chrome AI status + download, Test connection.
// AI is on-device only (Chrome built-in AI). There are no keys and no network.
import { useEffect, useState } from 'react';
import { getSettings, saveSettings, type Settings } from '../lib/storage';
import { checkChromeAIAvailability, downloadChromeAIModel } from '../lib/ai/chromeAi';
import { clearAiCache } from '../lib/ai/refresh';
import { testChromeAi, type TestResult } from '../lib/ai/diagnose';
import type { LMAvailability } from '../lib/ai/types';

const BADGE: Record<LMAvailability, string> = {
  available: '✅ Available',
  downloadable: '⬇️ Downloadable',
  downloading: '⏳ Downloading',
  unavailable: '🚫 Unavailable on this device',
};

export default function AiSettings() {
  const [s, setS] = useState<Settings | null>(null);
  const [avail, setAvail] = useState<LMAvailability>('unavailable');
  const [progress, setProgress] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  async function load() {
    setS(await getSettings());
    setAvail(await checkChromeAIAvailability());
  }
  useEffect(() => { void load(); }, []);

  async function toggle(aiEnabled: boolean) {
    setS(await saveSettings({ aiEnabled }));
    await clearAiCache();
  }
  async function setCoverage(aiAllTabs: boolean) {
    // Cached summaries stay valid; the list refreshes and covers more (or fewer) tabs.
    setS(await saveSettings({ aiAllTabs }));
  }
  async function download() {
    setProgress(0);
    setNote('');
    try {
      await downloadChromeAIModel((p) => setProgress(p));
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Download failed.');
    }
    setProgress(null);
    setAvail(await checkChromeAIAvailability());
    await clearAiCache();
  }
  /** Runs from a click, so Chrome's user-activation rule for the on-device model is met. */
  async function runTest() {
    setTesting(true);
    setResult(null);
    setResult(await testChromeAi());
    setAvail(await checkChromeAIAvailability());
    setTesting(false);
  }

  if (!s) return null;
  return (
    <div className="hw-settings-block">
      <fieldset className="hw-row" aria-label="Summaries">
        <legend>Summary method</legend>
        <label>
          <input type="radio" name="summaries" checked={s.aiEnabled} onChange={() => void toggle(true)} />
          {' '}Local AI — Chrome built-in (free, on-device)
        </label>
        <label>
          <input type="radio" name="summaries" checked={!s.aiEnabled} onChange={() => void toggle(false)} />
          {' '}Rule-based only (no AI)
        </label>
      </fieldset>
      <label className="hw-row">
        <input type="checkbox" checked={s.aiAllTabs} disabled={!s.aiEnabled} onChange={(e) => void setCoverage(e.target.checked)} />
        {' '}Summarize every tab, not just the top 20 (extra on-device batches of 20, up to 100 tabs)
      </label>
      <p className="hw-row">
        Chrome AI status: <strong>{BADGE[avail]}</strong>
        {avail === 'downloadable' && progress === null && (
          <> <button className="hw-primary" onClick={() => void download()}>Download model</button></>
        )}
        {progress !== null && <> {progress}%</>}
      </p>
      <div className="hw-row">
        <button className="hw-primary" onClick={() => void runTest()} disabled={testing}>{testing ? 'Testing…' : 'Test connection'}</button>
        <span className="hw-muted"> Sends one tiny fixed prompt to the on-device model, no tab data.</span>
        {result && (
          <p role="status" className={result.ok ? 'hw-ok' : 'hw-error'}>
            {result.ok ? '✅' : '❌'} <strong>Chrome AI:</strong> {result.message}
          </p>
        )}
      </div>
      <p className="hw-muted">
        Only the tab title, URL (no query string) and domain go to the on-device model. Nothing leaves your
        computer, and there are no keys. With AI off or unavailable, summaries are rule-based.
      </p>
      {note && <p role="status" className="hw-muted">{note}</p>}
    </div>
  );
}
