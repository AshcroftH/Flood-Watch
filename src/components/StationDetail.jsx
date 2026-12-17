import { useState, useEffect, useMemo } from 'react';
import Status from './Status.jsx';
import LevelChart from './LevelChart.jsx';
import { useAsync } from '../hooks.js';
import { getStation, getReadings } from '../api.js';
import { formatDayTime, cleanReadings, summarise, pickDefaultMeasure, measureLabel, toNumber, toText, formatDateTime } from '../utils.js';

const PERIODS = [
  { hours: 24, label: 'Last 24 hours' },
  { hours: 48, label: 'Last 48 hours' },
  { hours: 168, label: 'Last 7 days' },
];

const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);

// Two more API calls: the full station record, then readings for the chosen measure and period.
export default function StationDetail({ stationSummary, onSummary }) {
  const stationState = useAsync((signal) => getStation(stationSummary.notation, signal), [stationSummary.notation]);
  const station = stationState.data;
  const measures = useMemo(() => arr(station && station.measures), [station]);

  const [measureUrl, setMeasureUrl] = useState('');
  const [hours, setHours] = useState(24);

  useEffect(() => {
    const def = pickDefaultMeasure(measures);
    setMeasureUrl(def ? def['@id'] : '');
  }, [measures]);

  const measure = measures.find((m) => m['@id'] === measureUrl) || null;
  const readingsState = useAsync(
    measureUrl ? (signal) => getReadings(measureUrl, hours, signal) : null,
    [measureUrl, hours]
  );

  const points = useMemo(() => cleanReadings(readingsState.data || []), [readingsState.data]);
  const summary = useMemo(() => summarise(points), [points]);

  useEffect(() => {
    onSummary({ station, summary, measure, hours });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station, summary, measureUrl, hours]);

  const scale = station && station.stageScale && typeof station.stageScale === 'object' ? station.stageScale : null;
  const range = scale && measure && measure.parameter === 'level'
    ? { low: toNumber(scale.typicalRangeLow), high: toNumber(scale.typicalRangeHigh) }
    : null;
  const unit = measure ? toText(measure.unitName) : '';
  const periodLabel = PERIODS.find((p) => p.hours === hours).label.replace('Last ', '');

  return (
    <div className="panel-inner">
      <Status state={stationState} />
      {station && (
        <>
          <h3>{toText(station.label)}</h3>
          <p className="hint">
            {[toText(station.riverName), toText(station.town), toText(station.catchmentName)].filter(Boolean).join(' \u00b7 ')}
          </p>

          <div className="filters">
            {measures.length > 1 && (
              <div className="field">
                <label htmlFor="measure">Reading</label>
                <select id="measure" value={measureUrl} onChange={(e) => setMeasureUrl(e.target.value)}>
                  {measures.map((m) => (
                    <option key={m['@id']} value={m['@id']}>{measureLabel(m)}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="field">
              <label htmlFor="period">Time period</label>
              <select id="period" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
                {PERIODS.map((p) => (
                  <option key={p.hours} value={p.hours}>{p.label}</option>
                ))}
              </select>
            </div>
          </div>

          {!measure && <p className="status">This station has no readings available.</p>}
          <Status state={readingsState} empty={readingsState.data && readingsState.data.length === 0 ? 'No readings were published for this period.' : null}>
            {summary && (
              <>
                <dl className="stats">
                  <div><dt>Latest</dt><dd>{summary.latest.value.toFixed(2)} {unit}</dd></div>
                  <div><dt>Trend</dt><dd className={`trend trend-${summary.trend.replace(/\s/g, '-')}`}>{summary.trend}</dd></div>
                  <div><dt>Lowest ({periodLabel})</dt><dd>{summary.min.toFixed(2)}<small>{formatDayTime(new Date(summary.minTime).toISOString())}</small></dd></div>
                  <div><dt>Highest ({periodLabel})</dt><dd>{summary.max.toFixed(2)}<small>{formatDayTime(new Date(summary.maxTime).toISOString())}</small></dd></div>
                </dl>
                <p className="hint">Last reading at {formatDateTime(new Date(summary.latest.time).toISOString())}.</p>
                <LevelChart points={points} unit={unit} range={range} title={`${toText(station.label)} readings, ${PERIODS.find((p) => p.hours === hours).label.toLowerCase()}`} />
              </>
            )}
          </Status>
        </>
      )}
    </div>
  );
}
