import { useState } from 'react';
import Status from './Status.jsx';
import { StationButtons } from './AreaPanel.jsx';

export default function StationSearch({ term, onSearch, results, onPickStation, selectedStationId }) {
  const [draft, setDraft] = useState(term);
  const [msg, setMsg] = useState('');

  function submit(e) {
    e.preventDefault();
    const clean = draft.trim();
    if (clean.length < 3) {
      setMsg('Type at least 3 letters, for example a river or a town.');
      return;
    }
    setMsg('');
    onSearch(clean);
  }

  return (
    <div>
      <form className="search" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="stationSearch">River or place name</label>
          <input
            id="stationSearch"
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. Thames, Severn, York"
            aria-describedby="searchMsg"
          />
          <span id="searchMsg" className="error" role="alert">{msg}</span>
        </div>
        <button type="submit" className="btn btn-primary">Search</button>
      </form>
      <Status
        state={results}
        empty={results.data && results.data.length === 0 ? `No active river level stations match "${term}".` : null}
      >
        {results.data && results.data.length > 0 && (
          <StationButtons stations={results.data} selectedId={selectedStationId} onPick={onPickStation} />
        )}
      </Status>
    </div>
  );
}
