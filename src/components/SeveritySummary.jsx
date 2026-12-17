import { SEVERITY } from '../utils.js';

// Counts for the whole country. Pressing a card filters the list (severity and above; level 4 shows lifted warnings only).
export default function SeveritySummary({ counts, minSeverity, onPick, loading }) {
  return (
    <ul className="severity-grid" aria-label="Current warnings by severity">
      {[1, 2, 3, 4].map((level) => {
        const info = SEVERITY[level];
        const active = String(minSeverity) === String(level);
        return (
          <li key={level}>
            <button
              type="button"
              className={`sev-card sev-${level}${active ? ' is-active' : ''}`}
              onClick={() => onPick(String(level))}
              aria-pressed={active}
            >
              <span className="sev-icon" aria-hidden="true">{info.icon}</span>
              <span className="sev-count">{loading ? '...' : counts[level]}</span>
              <span className="sev-label">{info.label}</span>
              <span className="sev-advice">{info.advice}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
