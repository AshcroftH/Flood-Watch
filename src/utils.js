// Small pure helper functions. Kept separate from the UI so they are easy to test.

export const SEVERITY = {
  1: { label: 'Severe flood warning', short: 'Severe', advice: 'Danger to life', icon: '!!' },
  2: { label: 'Flood warning', short: 'Warning', advice: 'Flooding expected, act now', icon: '!' },
  3: { label: 'Flood alert', short: 'Alert', advice: 'Flooding possible, be prepared', icon: 'i' },
  4: { label: 'No longer in force', short: 'Lifted', advice: 'Warning removed', icon: '-' },
};

export function severityInfo(level) {
  return SEVERITY[level] || { label: 'Unknown', short: 'Unknown', advice: '', icon: '?' };
}

/** Counts warnings by severity level. Returns { 1: n, 2: n, 3: n, 4: n }. */
export function countBySeverity(warnings) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  warnings.forEach((w) => {
    if (counts[w.severityLevel] !== undefined) counts[w.severityLevel] += 1;
  });
  return counts;
}

/** Unique, sorted list of counties from the warnings (the API sometimes joins them with commas). */
export function extractCounties(warnings) {
  const set = new Set();
  warnings.forEach((w) => {
    const county = w.floodArea && w.floodArea.county;
    if (county) county.split(',').forEach((c) => c.trim() && set.add(c.trim()));
  });
  return [...set].sort((a, b) => a.localeCompare(b));
}

/** Most severe first, then most recently raised first. */
export function sortWarnings(warnings) {
  return [...warnings].sort((a, b) => {
    if (a.severityLevel !== b.severityLevel) return a.severityLevel - b.severityLevel;
    return String(b.timeRaised || '').localeCompare(String(a.timeRaised || ''));
  });
}

/** The API occasionally returns a one-item array instead of a value. */
export function toNumber(value) {
  const v = Array.isArray(value) ? value[0] : value;
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

export function toText(value) {
  return Array.isArray(value) ? value.join(', ') : value == null ? '' : String(value);
}

export function formatDateTime(iso) {
  if (!iso) return 'unknown time';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unknown time';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatTimeOnly(iso) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatDayTime(iso) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

/** Turns raw readings (newest first) into clean { time, value } points, oldest first. */
export function cleanReadings(readings) {
  return readings
    .map((r) => ({ time: new Date(r.dateTime).getTime(), value: toNumber(r.value) }))
    .filter((p) => Number.isFinite(p.time) && p.value !== null)
    .sort((a, b) => a.time - b.time);
}

/** Latest, min, max and a simple trend over about the last hour. */
export function summarise(points) {
  if (!points.length) return null;
  const latest = points[points.length - 1];
  const lowPoint = points.reduce((a, b) => (b.value < a.value ? b : a));
  const highPoint = points.reduce((a, b) => (b.value > a.value ? b : a));
  const min = lowPoint.value;
  const max = highPoint.value;
  const hourAgo = latest.time - 60 * 60 * 1000;
  const earlier = [...points].reverse().find((p) => p.time <= hourAgo);
  let trend = 'steady';
  if (earlier) {
    const diff = latest.value - earlier.value;
    if (diff > 0.02) trend = 'rising';
    else if (diff < -0.02) trend = 'falling';
  } else {
    trend = 'not enough data';
  }
  return { latest, min, max, minTime: lowPoint.time, maxTime: highPoint.time, trend };
}

/** Pick the most useful measure to show first: a river level, else any level, else the first. */
export function pickDefaultMeasure(measures) {
  if (!measures.length) return null;
  const levels = measures.filter((m) => m.parameter === 'level');
  return levels.find((m) => m.qualifier === 'Stage') || levels[0] || measures[0];
}

export function measureLabel(m) {
  const name = toText(m.parameterName) || toText(m.parameter);
  const q = m.qualifier ? `, ${toText(m.qualifier)}` : '';
  return `${name}${q} (${toText(m.unitName) || 'units'})`;
}

/** Plain-text situation report that can be pasted into an email or a briefing note. */
export function buildSitrep({ warnings, county, minSeverityLabel, station, summary, measure, hours, now = new Date() }) {
  const counts = countBySeverity(warnings);
  const top = sortWarnings(warnings).slice(0, 8);
  const lines = [];
  lines.push('FLOOD SITREP - UNCLASSIFIED (open source data)');
  lines.push(`Generated: ${formatDateTime(now.toISOString())}`);
  lines.push(`Area: ${county || 'All of England'} | Showing: ${minSeverityLabel}`);
  lines.push(`Severe warnings: ${counts[1]} | Warnings: ${counts[2]} | Alerts: ${counts[3]} | Lifted: ${counts[4]}`);
  if (top.length) {
    lines.push('', 'Most significant warnings:');
    top.forEach((w, i) => {
      const a = w.floodArea || {};
      lines.push(`${i + 1}. [${severityInfo(w.severityLevel).short}] ${w.description || 'Unnamed area'} (${toText(a.county) || 'county unknown'}) - raised ${formatDateTime(w.timeRaised)}`);
    });
  } else {
    lines.push('', 'No warnings match this selection.');
  }
  if (station && summary) {
    lines.push('', `Selected station: ${toText(station.label)} (${toText(station.riverName) || 'river unknown'})`);
    lines.push(`${measure ? measureLabel(measure) : 'Reading'}: latest ${summary.latest.value.toFixed(2)} at ${formatDateTime(new Date(summary.latest.time).toISOString())}; ${hours} h range ${summary.min.toFixed(2)} to ${summary.max.toFixed(2)}; trend ${summary.trend}.`);
  }
  lines.push('', 'Source: Environment Agency flood and river level data (real-time API, beta). Open Government Licence v3.0. Not for safety-critical use; see gov.uk/check-for-flooding for official warnings.');
  return lines.join('\n');
}
