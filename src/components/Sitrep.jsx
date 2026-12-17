import { useState, useMemo } from 'react';
import { buildSitrep } from '../utils.js';

export default function Sitrep({ warnings, county, minSeverityLabel, detail }) {
  const [msg, setMsg] = useState('');
  const text = useMemo(
    () => buildSitrep({ warnings, county, minSeverityLabel, station: detail.station, summary: detail.summary, measure: detail.measure, hours: detail.hours }),
    [warnings, county, minSeverityLabel, detail]
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMsg('Copied. You can paste it into an email or a briefing note.');
    } catch {
      setMsg('Copying was blocked by the browser. Select the text and copy it by hand.');
    }
  }

  return (
    <div>
      <p className="hint">A short, plain-text summary of what is on screen, ready to paste into a briefing.</p>
      <pre className="sitrep" tabIndex="0" aria-label="Situation report text">{text}</pre>
      <button type="button" className="btn btn-primary" onClick={copy}>Copy report</button>
      <p className="hint" role="status" aria-live="polite">{msg}</p>
    </div>
  );
}
