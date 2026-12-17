// All calls go straight from the browser to the Environment Agency Flood Monitoring API.
// No key, no back-end and no database are needed. Data is under the Open Government Licence v3.0.

export const BASE = 'https://environment.data.gov.uk/flood-monitoring';

function buildUrl(pathOrUrl, params = {}) {
  // The API's own links start with http://. Browsers block those from an https page, so upgrade them.
  const full = pathOrUrl.startsWith('http') ? pathOrUrl.replace(/^http:/, 'https:') : BASE + pathOrUrl;
  const url = new URL(full);
  Object.entries(params).forEach(([key, value]) => {
    if (value === true) url.searchParams.set(key, ''); // flag such as _sorted
    else if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  return url.toString();
}

async function getJson(pathOrUrl, params, signal) {
  let res;
  try {
    res = await fetch(buildUrl(pathOrUrl, params), { signal, headers: { Accept: 'application/json' } });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Could not reach the Environment Agency service. Check your connection and try again.');
  }
  if (res.status === 404) throw new Error('That item is no longer available (it may have been removed).');
  if (!res.ok) throw new Error(`The service returned an error (${res.status}). Please try again shortly.`);
  return res.json();
}

// The API returns items as an array for lists and as a single object for one item.
const asArray = (items) => (Array.isArray(items) ? items : items ? [items] : []);

/** Call 1 and 2: current flood warnings, optionally filtered by county and minimum severity. */
export async function getWarnings({ county, minSeverity } = {}, signal) {
  const data = await getJson('/id/floods', { county, 'min-severity': minSeverity, _limit: 500 }, signal);
  return asArray(data.items);
}

/** Call 3: one flood area (gives a latitude/longitude for the warning). */
export async function getFloodArea(areaId, signal) {
  const data = await getJson(`/id/floodAreas/${encodeURIComponent(areaId)}`, {}, signal);
  return asArray(data.items)[0] || null;
}

/** Call 4: river level stations within a distance (km) of a point. */
export async function getStationsNear({ lat, long, dist = 15 }, signal) {
  const data = await getJson('/id/stations', { lat, long, dist, parameter: 'level', status: 'Active', _limit: 40 }, signal);
  return asArray(data.items);
}

/** Alternative route: search stations by name (river or town). */
export async function searchStations(term, signal) {
  const data = await getJson('/id/stations', { search: term, parameter: 'level', status: 'Active', _limit: 40 }, signal);
  return asArray(data.items);
}

/** Call 5: one station, including its typical range ("full" view). */
export async function getStation(stationId, signal) {
  const data = await getJson(`/id/stations/${encodeURIComponent(stationId)}`, { _view: 'full' }, signal);
  return asArray(data.items)[0] || null;
}

/** Call 6: readings for one measure over the last N hours, newest first. */
export async function getReadings(measureUrl, hours, signal) {
  const since = new Date(Date.now() - hours * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const data = await getJson(`${measureUrl}/readings`, { _sorted: true, since, _limit: 2000 }, signal);
  return asArray(data.items);
}
