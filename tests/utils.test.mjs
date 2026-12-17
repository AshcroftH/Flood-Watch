// Run with: npm test   (uses Node's built-in test runner, no extra packages)
import test from 'node:test';
import assert from 'node:assert/strict';
import { countBySeverity, extractCounties, sortWarnings, cleanReadings, summarise, toNumber, pickDefaultMeasure } from '../src/utils.js';

test('countBySeverity counts each level', () => {
  const c = countBySeverity([{ severityLevel: 1 }, { severityLevel: 3 }, { severityLevel: 3 }, { severityLevel: 4 }]);
  assert.deepEqual(c, { 1: 1, 2: 0, 3: 2, 4: 1 });
});

test('extractCounties splits comma lists and sorts', () => {
  const list = extractCounties([{ floodArea: { county: 'Somerset, Devon' } }, { floodArea: { county: 'Devon' } }, {}]);
  assert.deepEqual(list, ['Devon', 'Somerset']);
});

test('sortWarnings puts the most severe, newest first', () => {
  const s = sortWarnings([
    { severityLevel: 3, timeRaised: '2026-12-01T10:00:00' },
    { severityLevel: 2, timeRaised: '2026-12-01T09:00:00' },
    { severityLevel: 2, timeRaised: '2026-12-01T11:00:00' },
  ]);
  assert.deepEqual(s.map((w) => w.timeRaised), ['2026-12-01T11:00:00', '2026-12-01T09:00:00', '2026-12-01T10:00:00']);
});

test('toNumber handles arrays and bad values', () => {
  assert.equal(toNumber([1.5, 2]), 1.5);
  assert.equal(toNumber('2.25'), 2.25);
  assert.equal(toNumber(undefined), null);
});

test('summarise finds latest, range and rising trend', () => {
  const base = Date.parse('2026-12-01T12:00:00Z');
  const raw = [0, 15, 30, 45, 60, 75, 90].map((m, i) => ({
    dateTime: new Date(base + m * 60000).toISOString(),
    value: 1 + i * 0.1,
  }));
  const s = summarise(cleanReadings(raw.reverse()));
  assert.equal(s.latest.value.toFixed(1), '1.6');
  assert.equal(s.min.toFixed(1), '1.0');
  assert.equal(s.trend, 'rising');
});

test('pickDefaultMeasure prefers a Stage level', () => {
  const m = pickDefaultMeasure([{ parameter: 'flow' }, { parameter: 'level', qualifier: 'Downstream Stage' }, { parameter: 'level', qualifier: 'Stage' }]);
  assert.equal(m.qualifier, 'Stage');
});

test('summarise min and max follow the period of readings given', () => {
  const base = Date.parse('2026-12-01T12:00:00Z');
  const day = (d, v) => ({ time: base + d * 86400000, value: v });
  const week = [day(0, 0.2), day(3, 2.4), day(6, 1.0), day(6.9, 1.1)];
  const lastDay = week.filter((p) => p.time >= base + 6 * 86400000);
  assert.equal(summarise(week).max, 2.4);
  assert.equal(summarise(lastDay).max, 1.1);
  assert.equal(summarise(week).maxTime, base + 3 * 86400000);
});
