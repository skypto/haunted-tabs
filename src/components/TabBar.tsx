// Tabs with the ARIA tabs pattern: arrow keys / Home / End move and select, only the selected
// tab is in the tab order. Counts are part of the visible label.
import { useRef } from 'react';
import { moveTab, PANEL_TABS, type PanelTab } from '../lib/panel-tabs';

export default function TabBar({ value, onChange, counts }: { value: PanelTab; onChange: (t: PanelTab) => void; counts: Record<PanelTab, number | null> }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  function onKeyDown(e: React.KeyboardEvent) {
    const next = moveTab(value, e.key);
    if (!next) return;
    e.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  }
  return (
    <div className="hw-tabs" role="tablist" aria-label="Haunted Tabs sections" onKeyDown={onKeyDown}>
      {PANEL_TABS.map((t) => (
        <button
          key={t.id}
          id={`hw-tab-${t.id}`}
          ref={(el) => { refs.current[t.id] = el; }}
          role="tab"
          aria-selected={value === t.id}
          aria-controls={`hw-panel-${t.id}`}
          tabIndex={value === t.id ? 0 : -1}
          className={`hw-tab ${value === t.id ? 'hw-tab-active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}{counts[t.id] !== null && <span className="hw-tab-count">{counts[t.id]}</span>}
        </button>
      ))}
    </div>
  );
}
