import Status from './Status.jsx';
import { severityInfo, toText } from '../utils.js';

// Shows the chosen warning's message, then the river level stations near it (two extra API calls).
export default function AreaPanel({ warning, area, stations, onPickStation, selectedStationId }) {
  const info = severityInfo(warning.severityLevel);
  return (
    <div className="panel-inner">
      <h3>{warning.description || 'Flood area'}</h3>
      <p><span className={`badge sev-${warning.severityLevel}`}>{info.label}</span></p>
      {warning.message ? <p className="message">{toText(warning.message)}</p> : <p className="hint">No message has been published for this warning.</p>}

      <h4>River level stations nearby</h4>
      <Status state={area} />
      <Status state={stations} empty={stations.data && stations.data.length === 0 ? 'No active river level stations found within 15 km.' : null}>
        {stations.data && stations.data.length > 0 && (
          <StationButtons stations={stations.data} selectedId={selectedStationId} onPick={onPickStation} />
        )}
      </Status>
    </div>
  );
}

export function StationButtons({ stations, selectedId, onPick }) {
  return (
    <ul className="chip-list">
      {stations.map((s) => (
        <li key={s.notation}>
          <button
            type="button"
            className={`chip${selectedId === s.notation ? ' is-selected' : ''}`}
            onClick={() => onPick(s)}
            aria-pressed={selectedId === s.notation}
          >
            <strong>{toText(s.label)}</strong>
            <span>{[toText(s.riverName), toText(s.town)].filter(Boolean).join(' \u00b7 ') || 'River level'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
