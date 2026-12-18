import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { cvPercent, buildColumns, midRankPercentiles, quantile, writeAll, releaseVersion, readMeta } from '../scripts/build-downloads.mjs';

const dir = mkdtempSync(join(tmpdir(), 'zl-dl-'));
writeAll(dir, { includeDownloads: true });
const dl = n => join(dir, 'downloads', n);
const meta = JSON.parse(readFileSync(dl('metadata.json'), 'utf8'));
const csvLines = readFileSync(dl('zip-lens-zcta.csv'), 'utf8').split('\n').filter(Boolean);

test('the CSV has one row per ZCTA and keeps ZIP codes as text', () => {
  assert.equal(csvLines.length - 1, readMeta().zips);
  assert.equal(meta.zctas, readMeta().zips);
  assert.match(csvLines[1], /^"?\d{5}"?,/);
  assert.ok(csvLines.some(l => l.startsWith('00601,') || l.startsWith('"00601"')), 'leading zeros survive');
});

test('the data dictionary describes every CSV column', () => {
  const header = csvLines[0].split(',').map(h => h.replace(/"/g, ''));
  const dict = JSON.parse(readFileSync(dl('data-dictionary.json'), 'utf8'));
  const names = new Set((dict.columns || dict).map(c => c.name || c.column));
  for (const h of header) assert.ok(names.has(h), 'column missing from dictionary: ' + h);
});

test('coefficient of variation uses the 90% margin divided by 1.645', () => {
  assert.equal(cvPercent(10, 1.645), 10);
  assert.equal(cvPercent(0, 1), null);
  assert.equal(cvPercent(null, 1), null);
  assert.equal(cvPercent(5, null), null);
});

test('mid-rank percentiles handle ties and gaps', () => {
  const p = midRankPercentiles([1, 2, 2, 3, null]);
  assert.equal(p[4], null);
  assert.equal(p[1], p[2]);
  assert.ok(p[0] < p[1] && p[1] < p[3]);
});

test('quantile cut points are monotone and benchmarks carry 101 points', () => {
  assert.equal(quantile([1, 2, 3, 4, 5], 0.5), 3);
  const b = JSON.parse(readFileSync(join(dir, 'benchmarks.json'), 'utf8'));
  for (const m of b.measures) {
    const q = b.us.q[m.key];
    assert.equal(q.length, 101, m.key);
    for (let i = 1; i < q.length; i++) assert.ok(q[i] >= q[i - 1], m.key + ' not monotone');
  }
});

test('metadata checksums match the files, and the version is a date', () => {
  assert.match(meta.version, /^\d{4}\.\d{2}\.\d{2}$/);
  assert.equal(meta.version, releaseVersion(readMeta()));
  for (const f of meta.files) {
    if (!existsSync(dl(f.name))) continue;
    assert.equal(createHash('sha256').update(readFileSync(dl(f.name))).digest('hex'), f.sha256, f.name);
  }
  assert.ok(meta.files.length >= 6);
});

test('the preview mode writes benchmarks only', () => {
  const d2 = mkdtempSync(join(tmpdir(), 'zl-dl2-'));
  writeAll(d2, { includeDownloads: false });
  assert.ok(existsSync(join(d2, 'benchmarks.json')));
  assert.ok(!existsSync(join(d2, 'downloads', 'zip-lens-zcta.csv')));
});

test('the dictionary names a license and the methods say how percentiles work', () => {
  assert.equal(meta.license.id, 'CC-BY-4.0');
  assert.ok(buildColumns().length >= 50);
  const tpl = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  for (const phrase of ['mid-rank', 'coefficient of variation', 'ecological fallacy', 'multilevel regression and poststratification']) assert.ok(tpl.toLowerCase().includes(phrase.toLowerCase()), phrase);
});

import { EXTRA_MEASURES } from '../scripts/build-downloads.mjs';
test('extra measures are fully specified and name a unique column', () => {
  const cols = new Set();
  for (const m of EXTRA_MEASURES) {
    for (const k of ['key', 'col', 'label', 'unit', 'source', 'formula', 'universe', 'moeMethod', 'moe']) assert.ok(m[k], m.key + ' lacks ' + k);
    assert.ok(!cols.has(m.col)); cols.add(m.col);
  }
});
