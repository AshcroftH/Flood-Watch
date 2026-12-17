import { useState } from 'react';
import { severityInfo, sortWarnings, formatDateTime, toText } from '../utils.js';

const PAGE = 8;

export default function WarningList({ warnings, selectedId, onSelect }) {
  const [shown, setShown] = useState(PAGE);
  const sorted = sortWarnings(warnings);
  const visible = sorted.slice(0, shown);

  return (
    <div>
      <p className="hint" aria-live="polite">
        Showing {visible.length} of {sorted.length}, most severe first.
      </p>
      <ul className="card-list">
        {visible.map((w) => {
          const info = severityInfo(w.severityLevel);
          const area = w.floodArea || {};
          const selected = selectedId === w.floodAreaID;
          return (
            <li key={w.floodAreaID || w['@id']}>
              <button
                type="button"
                className={`warning sev-${w.severityLevel}${selected ? ' is-selected' : ''}`}
                onClick={() => onSelect(w)}
                aria-pressed={selected}
              >
                <span className="badge"><span aria-hidden="true">{info.icon} </span>{info.short}</span>
                <span className="warning-title">{w.description || 'Unnamed flood area'}</span>
                <span className="warning-meta">
                  {toText(area.county) || 'County unknown'}
                  {area.riverOrSea ? ` \u00b7 ${toText(area.riverOrSea)}` : ''}
                  {` \u00b7 raised ${formatDateTime(w.timeRaised)}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown < sorted.length && (
        <button type="button" className="btn btn-secondary" onClick={() => setShown(shown + PAGE)}>
          Show more
        </button>
      )}
    </div>
  );
}
