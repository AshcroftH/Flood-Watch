export const SEVERITY_OPTIONS = [
  { value: '', label: 'All, including recently lifted' },
  { value: '3', label: 'Alerts and above' },
  { value: '2', label: 'Warnings and above' },
  { value: '1', label: 'Severe warnings only' },
  { value: '4', label: 'Recently lifted only' },
];

export default function Filters({ counties, county, minSeverity, onCounty, onSeverity, onReset, disabled }) {
  return (
    <form className="filters" onSubmit={(e) => e.preventDefault()} aria-label="Filter warnings">
      <div className="field">
        <label htmlFor="county">County</label>
        <select id="county" value={county} onChange={(e) => onCounty(e.target.value)} disabled={disabled}>
          <option value="">All of England</option>
          {counties.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="severity">Show</label>
        <select id="severity" value={minSeverity} onChange={(e) => onSeverity(e.target.value)}>
          {SEVERITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <button type="button" className="btn btn-secondary" onClick={onReset}>Clear filters</button>
    </form>
  );
}
