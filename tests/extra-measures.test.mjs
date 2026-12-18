import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeRow, cleanNumber, labelOk, shardRows, FIELDS, VARIABLES, MEASURE_SPECS, BATCH } from '../scripts/build-extra-measures.mjs';

const rec = {};
for (const v of VARIABLES) { rec[v + 'E'] = 0; rec[v + 'M'] = 0; }
// 1,000 children, 250 below poverty (spread over the numerator rows), all denominators filled
MEASURE_SPECS[0].den.forEach((v, i) => { rec[v + 'E'] = 100; rec[v + 'M'] = 30; });
rec['B17001_004E'] = 50; rec['B17001_005E'] = 50;
rec['C17002_001E'] = 2000; rec['C17002_002E'] = 100; rec['C17002_001M'] = 150; rec['C17002_002M'] = 60;
rec['B19083_001E'] = 0.4567; rec['B19083_001M'] = 0.031;
rec['B23025_001E'] = 1000; rec['B23025_004E'] = 600; rec['B23025_001M'] = 90; rec['B23025_004M'] = 80;

test('percentages are 100 x numerator over denominator, with a margin of error', () => {
  const r = computeRow(rec);
  assert.equal(r.deep, 5);
  assert.ok(r.deepM > 0 && r.deepM < 10);
  assert.equal(r.emp, 60);
  assert.ok(r.empM > 0);
});
test('child poverty sums the male and female under-18 rows', () => {
  const r = computeRow(rec);
  const num = 50 + 50 + 4 * 100 + 6 * 100; // rows 004..009 and 018..023
  const den = 24 * 100 - 100; // rows 004 and 005 were set to 50 each
  assert.equal(r.child, Math.round((100 * num / den) * 10) / 10);
});
test('the Gini index is passed through with its margin', () => {
  const r = computeRow(rec);
  assert.equal(r.gini, 0.457);
  assert.equal(r.giniM, 0.031);
});
test('Census not-available codes become null, and a zero denominator gives null', () => {
  assert.equal(cleanNumber(-666666666), null);
  assert.equal(cleanNumber(''), null);
  assert.equal(cleanNumber('12.5'), 12.5);
  const bad = { ...rec, 'B23025_001E': -666666666 };
  assert.equal(computeRow(bad).emp, null);
  assert.equal(computeRow(bad).empM, null);
  const zero = { ...rec, 'B25003_001E': 0 };
  assert.equal(computeRow(zero).rentshare, null);
});
test('a numerator larger than its denominator is rejected, not published', () => {
  const r = computeRow({ ...rec, 'B25003_003E': 50, 'B25003_001E': 10 });
  assert.equal(r.rentshare, null);
});
test('shards hold the fields in a fixed order and requests stay under the 50-field limit', () => {
  const files = shardRows({ '32304': computeRow(rec), '90210': computeRow(rec) });
  assert.deepEqual(Object.keys(files).sort(), ['323', '902']);
  assert.equal(files['323']['32304'].length, FIELDS.length);
  assert.ok(BATCH * 2 + 1 <= 50);
});
test('label checks accept the expected wording and reject a moved row', () => {
  assert.ok(labelOk('Estimate!!Total:!!Employed', ['Employed']));
  assert.ok(!labelOk('Estimate!!Total:!!Unemployed', ['Not in labor force']));
});

test('label checks treat hyphens and spaces alike', async () => {
  const { labelOk } = await import('../scripts/build-extra-measures.mjs');
  assert.ok(labelOk('Estimate!!Total:!!Foreign-born:', ['Foreign born']));
  assert.ok(!labelOk('Estimate!!Total:!!Native', ['Foreign born']));
});
