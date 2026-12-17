import { useState, useMemo } from 'react';
import { useAsync } from './hooks.js';
import { getWarnings, getFloodArea, getStationsNear, searchStations } from './api.js';
import { countBySeverity, extractCounties, toNumber } from './utils.js';
import Status from './components/Status.jsx';
import SeveritySummary from './components/SeveritySummary.jsx';
import Filters, { SEVERITY_OPTIONS } from './components/Filters.jsx';
import WarningList from './components/WarningList.jsx';
import AreaPanel from './components/AreaPanel.jsx';
import StationSearch from './components/StationSearch.jsx';
import StationDetail from './components/StationDetail.jsx';
import Sitrep from './components/Sitrep.jsx';

export default function App() {
  const [county, setCounty] = useState('');
  const [minSeverity, setMinSeverity] = useState('');
  const [tab, setTab] = useState('warnings');
  const [selectedWarning, setSelectedWarning] = useState(null);
  const [station, setStation] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [detail, setDetail] = useState({ station: null, summary: null, measure: null, hours: 24 });

  // Call 1: every current warning in England (used for the national counts and the county list).
  const national = useAsync((signal) => getWarnings({}, signal), []);
  // Call 2: re-run whenever the user changes a filter.
  // "Recently lifted only" (level 4) cannot be asked of the API directly, so it asks for everything and filters here.
  const apiSeverity = minSeverity === '4' ? '' : minSeverity;
  const filtered = useAsync((signal) => getWarnings({ county, minSeverity: apiSeverity }, signal), [county, apiSeverity]);

  const counts = useMemo(() => countBySeverity(national.data || []), [national.data]);
  const counties = useMemo(() => extractCounties(national.data || []), [national.data]);

  // Calls 3 and 4: the warning's area, then river stations around it.
  const area = useAsync(
    selectedWarning ? (signal) => getFloodArea(selectedWarning.floodAreaID, signal) : null,
    [selectedWarning && selectedWarning.floodAreaID]
  );
  const areaItem = area.data;
  const nearby = useAsync(
    areaItem && toNumber(areaItem.lat) !== null
      ? (signal) => getStationsNear({ lat: toNumber(areaItem.lat), long: toNumber(areaItem.long), dist: 15 }, signal)
      : null,
    [areaItem && areaItem.notation]
  );

  // Alternative route to a station: search by river or town.
  const results = useAsync(searchTerm ? (signal) => searchStations(searchTerm, signal) : null, [searchTerm]);

  const severityLabel = (SEVERITY_OPTIONS.find((o) => o.value === minSeverity) || SEVERITY_OPTIONS[0]).label;
  const warnings = useMemo(() => {
    const all = filtered.data || [];
    return minSeverity === '4' ? all.filter((w) => w.severityLevel === 4) : all;
  }, [filtered.data, minSeverity]);

  function pickWarning(w) {
    setSelectedWarning(w);
    setStation(null);
  }
  function resetFilters() {
    setCounty('');
    setMinSeverity('');
  }

  return (
    <>
      <a className="skip-link" href="#explore">Skip to the tool</a>
      <div className="banner" role="note"><strong>UNCLASSIFIED</strong> &ndash; open source data only. Not for safety-critical use.</div>

      <header className="site-header">
        <div className="wrap header-inner">
          <a className="brand" href="#top"><span className="brand-mark" aria-hidden="true">&#9650;</span> UK Flood Watch</a>
          <nav aria-label="Main">
            <ul className="nav-list">
              <li><a href="#situation">Situation</a></li>
              <li><a href="#explore">Explore</a></li>
              <li><a href="#levels">River levels</a></li>
              <li><a href="#report">Report</a></li>
              <li><a href="#about">About</a></li>
            </ul>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>See the flood picture in seconds</h1>
              <p className="lead">
                Live flood warnings and river levels from the Environment Agency, in one place. Built to support early
                planning for Military Aid to the Civil Authorities (MACA): where is flooding, how severe, and are rivers still rising?
              </p>
              <a className="btn btn-primary" href="#situation">View the situation</a>
            </div>
            <HeroArt />
          </div>
        </section>

        <section id="situation" className="section">
          <div className="wrap">
            <h2>1. National situation</h2>
            <p className="section-intro">Current warnings across England. Press a card to filter the list below; press it again to clear.</p>
            <Status state={national} />
            <SeveritySummary counts={counts} minSeverity={minSeverity} onPick={(level) => setMinSeverity((prev) => (prev === level ? '' : level))} loading={national.status === 'loading' && !national.data} />
          </div>
        </section>

        <section id="explore" className="section section-alt">
          <div className="wrap">
            <h2>2. Explore warnings and stations</h2>
            <p className="section-intro">Filter by county or severity, choose a warning, then pick a nearby river station. Or search for a river directly.</p>

            <div className="explore-grid">
              <div className="panel">
                <div className="tabs" role="tablist" aria-label="How to explore">
                  <button type="button" role="tab" id="tab-warnings" aria-selected={tab === 'warnings'} aria-controls="pane-warnings" className={`tab${tab === 'warnings' ? ' is-active' : ''}`} onClick={() => setTab('warnings')}>Warnings</button>
                  <button type="button" role="tab" id="tab-stations" aria-selected={tab === 'stations'} aria-controls="pane-stations" className={`tab${tab === 'stations' ? ' is-active' : ''}`} onClick={() => setTab('stations')}>Find a station</button>
                </div>

                {tab === 'warnings' ? (
                  <div role="tabpanel" id="pane-warnings" aria-labelledby="tab-warnings">
                    <Filters counties={counties} county={county} minSeverity={minSeverity} onCounty={setCounty} onSeverity={setMinSeverity} onReset={resetFilters} disabled={national.status === 'loading' && !national.data} />
                    <Status state={filtered} empty={filtered.data && warnings.length === 0 ? 'No warnings match these filters. Good news, or try widening them.' : null}>
                      {warnings.length > 0 && (
                        <WarningList key={`${county}|${minSeverity}`} warnings={warnings} selectedId={selectedWarning && selectedWarning.floodAreaID} onSelect={pickWarning} />
                      )}
                    </Status>
                  </div>
                ) : (
                  <div role="tabpanel" id="pane-stations" aria-labelledby="tab-stations">
                    <StationSearch term={searchTerm} onSearch={setSearchTerm} results={results} onPickStation={setStation} selectedStationId={station && station.notation} />
                  </div>
                )}
              </div>

              <div className="panel" aria-live="polite">
                {tab === 'warnings' && selectedWarning ? (
                  <AreaPanel warning={selectedWarning} area={area} stations={nearby} onPickStation={setStation} selectedStationId={station && station.notation} />
                ) : tab === 'warnings' ? (
                  <p className="placeholder">Choose a warning on the left to see its message and the river stations nearby.</p>
                ) : (
                  <p className="placeholder">Search for a river or place on the left, then choose a station.</p>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="levels" className="section">
          <div className="wrap">
            <h2>3. River levels</h2>
            {station ? (
              <div className="panel">
                <StationDetail key={station.notation} stationSummary={station} onSummary={setDetail} />
              </div>
            ) : (
              <p className="placeholder">Pick a station in step 2 to see its readings, trend and chart.</p>
            )}
          </div>
        </section>

        <section id="report" className="section section-alt">
          <div className="wrap">
            <h2>4. Situation report</h2>
            <div className="panel">
              <Sitrep warnings={warnings} county={county} minSeverityLabel={severityLabel} detail={detail} />
            </div>
          </div>
        </section>

        <section id="about" className="section">
          <div className="wrap about">
            <h2>About this tool</h2>
            <ol className="steps">
              <li><strong>Start.</strong> One call loads every current flood warning and builds the national counts and the county list.</li>
              <li><strong>Filter.</strong> Each time you change the county or severity, a new call asks the API for exactly that selection.</li>
              <li><strong>Drill down.</strong> Choosing a warning calls the flood area, then searches for river stations within 15 km.</li>
              <li><strong>Read the river.</strong> Choosing a station loads its record and its readings for the period you pick.</li>
            </ol>
            <p className="note">
              Defence context: during floods the armed forces can be asked to help the civil authorities. Planners need a quick, shared picture of
              where the risk is. This is a teaching tool only. For official warnings use gov.uk/check-for-flooding.
            </p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <p>Contains Environment Agency flood and river level data from the real-time data API (Beta), licensed under the Open Government Licence v3.0.</p>
          <p><strong>UNCLASSIFIED</strong> &ndash; no back-end, no database, nothing is stored. Created: <time dateTime="2026-12-17">17 December 2026</time>.</p>
        </div>
      </footer>
    </>
  );
}

function HeroArt() {
  const houses = [
    { x: 8, y: 204, w: 34, h: 24, roof: 7 },
    { x: 58, y: 190, w: 46, h: 38, roof: 10 },
    { x: 116, y: 198, w: 36, h: 30, roof: 9 },
    { x: 438, y: 192, w: 48, h: 36, roof: 10 },
    { x: 500, y: 200, w: 40, h: 28, roof: 8 },
  ];
  return (
    <figure className="hero-figure">
      <svg viewBox="0 0 600 320" role="img" aria-labelledby="heroT heroD">
        <title id="heroT">Floodwater rising beside a village</title>
        <desc id="heroD">
          On a rainy evening a river has burst its banks. Brown floodwater laps at the lower walls of village houses and a church,
          almost covers the arches of a stone bridge, and nears the red danger mark on a river gauge.
        </desc>
        <defs>
          <linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#14263a" />
            <stop offset="0.55" stopColor="#4a6a85" />
            <stop offset="1" stopColor="#b9a68b" />
          </linearGradient>
          <linearGradient id="hWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7d9bb0" stopOpacity="0.95" />
            <stop offset="0.45" stopColor="#4b7396" />
            <stop offset="1" stopColor="#1c3f5e" />
          </linearGradient>
          <linearGradient id="hSilt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a6a42" stopOpacity="0.45" />
            <stop offset="1" stopColor="#8a6a42" stopOpacity="0" />
          </linearGradient>
          <pattern id="hRain" width="26" height="30" patternUnits="userSpaceOnUse">
            <path d="M6 0 L1 13 M19 15 L14 28" stroke="#d6e6f2" strokeWidth="1.1" strokeLinecap="round" />
          </pattern>
        </defs>

        <rect width="600" height="320" fill="url(#hSky)" />
        <g fill="#26394b" opacity="0.85">
          <ellipse cx="90" cy="34" rx="120" ry="30" />
          <ellipse cx="260" cy="22" rx="140" ry="26" />
          <ellipse cx="470" cy="38" rx="150" ry="32" />
        </g>

        <path d="M0 150 Q80 112 170 142 T340 130 T600 120 V240 H0Z" fill="#3e5a5c" />
        <path d="M0 178 Q110 144 220 172 T430 162 T600 166 V260 H0Z" fill="#33502f" />
        <path d="M0 196 Q100 184 200 200 T400 202 T600 198 V320 H0Z" fill="#41592f" />

        {/* church */}
        <g>
          <rect x="172" y="190" width="54" height="40" fill="#cfc8b8" />
          <path d="M166 190 L199 170 L232 190Z" fill="#6a4f47" />
          <rect x="204" y="156" width="24" height="74" fill="#d8d1c1" />
          <path d="M200 156 L216 118 L232 156Z" fill="#5b4a44" />
          <path d="M216 118 V104 M210 110 H222" stroke="#2b3036" strokeWidth="2" />
          <path d="M210 168 h12 v14 a6 6 0 0 1 -12 0z" fill="#f2c66d" />
          <rect x="182" y="200" width="8" height="14" rx="4" fill="#f2c66d" />
        </g>

        {/* houses */}
        {houses.map((h) => (
          <g key={h.x}>
            <rect x={h.x} y={h.y} width={h.w} height={h.h} fill="#ddd5c4" />
            <path d={`M${h.x - 6} ${h.y} L${h.x + h.w / 2} ${h.y - h.roof - 14} L${h.x + h.w + 6} ${h.y}Z`} fill="#8a4b3a" />
            <rect x={h.x + 6} y={h.y + 6} width="8" height="9" fill="#f2c66d" />
            <rect x={h.x + h.w - 14} y={h.y + 6} width="8" height="9" fill="#f2c66d" />
            <rect x={h.x + h.w / 2 - 4} y={h.y + h.h - 14} width="8" height="14" fill="#5a4636" />
          </g>
        ))}

        {/* tree */}
        <rect x="244" y="198" width="5" height="30" fill="#4a3a2a" />
        <circle cx="246" cy="190" r="17" fill="#2c4a2a" />
        <circle cx="236" cy="198" r="11" fill="#33552f" />

        {/* stone bridge */}
        <g>
          <rect x="262" y="198" width="158" height="40" fill="#8d8a84" />
          <rect x="258" y="194" width="166" height="6" fill="#a29f98" />
          {[290, 341, 392].map((cx) => (
            <path key={cx} d={`M${cx - 19} 240 V228 a19 19 0 0 1 38 0 V240Z`} fill="#2d5a80" />
          ))}
        </g>

        {/* river gauge */}
        <g>
          <rect x="558" y="112" width="16" height="190" fill="#e6e9ee" stroke="#2b3036" strokeWidth="1.5" />
          <rect x="559" y="113" width="14" height="34" fill="#b23a2a" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="558" x2={i % 2 ? 566 : 574} y1={150 + i * 13} y2={150 + i * 13} stroke="#2b3036" strokeWidth="1.5" />
          ))}
        </g>

        {/* floodwater */}
        <path d="M0 222 Q40 216 80 222 T160 222 T240 222 T320 222 T400 222 T480 222 T560 222 T600 222 V320 H0Z" fill="url(#hWater)" />
        <path d="M0 222 Q40 216 80 222 T160 222 T240 222 T320 222 T400 222 T480 222 T560 222 T600 222 V320 H0Z" fill="url(#hSilt)" />
        <g fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round">
          <path d="M20 236 q12 -5 24 0 t24 0" />
          <path d="M120 244 q12 -5 24 0 t24 0" />
          <path d="M210 232 q12 -5 24 0 t24 0" />
          <path d="M330 248 q12 -5 24 0 t24 0" />
          <path d="M450 238 q12 -5 24 0 t24 0" />
          <path d="M70 268 q14 -6 28 0 t28 0" />
          <path d="M260 274 q14 -6 28 0 t28 0" />
          <path d="M410 270 q14 -6 28 0 t28 0" />
          <path d="M510 290 q14 -6 28 0 t28 0" />
        </g>
        {/* reflections */}
        <g fill="#f2c66d" opacity="0.22">
          <rect x="64" y="226" width="8" height="16" rx="3" />
          <rect x="450" y="226" width="8" height="14" rx="3" />
          <rect x="182" y="232" width="8" height="12" rx="3" />
        </g>

        <rect width="600" height="250" fill="url(#hRain)" opacity="0.4" />
      </svg>
      <figcaption>Illustration: floodwater rising beside a village.</figcaption>
    </figure>
  );
}
