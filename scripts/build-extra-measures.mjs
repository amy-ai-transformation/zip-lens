// Adds more ACS measures for every ZCTA, in a separate folder (data/zcta-extra/) so the main refresh is never put at risk.
//
//   CENSUS_API_KEY=... node scripts/build-extra-measures.mjs
//
// Measures (ACS 5-year detailed tables only): child poverty, deep poverty, Gini index, employment-population ratio,
// unemployment rate, renter share, vacancy rate, foreign-born share, and race and ethnicity shares.
// Every percentage carries a 90% margin of error from the Census Bureau's approximation formulas (root-sum-square for
// sums of components, then the proportion formula). Census codes for "not available" are written as null. Nothing is imputed.
// Before any data is written, a handful of variable labels are checked against the Census variable list, so a wrong
// table row number stops the run instead of producing wrong numbers.
import { mkdirSync, writeFileSync, readdirSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { apiUrl, moeSum, moeProportion } from './refresh-census.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = join(ROOT, 'data', 'zcta-extra');
export const BATCH = 24;

const pad = (n) => String(n).padStart(3, '0');
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const ids = (table, list) => list.map(n => `${table}_${pad(n)}`);

// Each measure: share = 100 x sum(numerator parts) / sum(denominator parts). The numerator parts are components of the
// denominator, which is what the Census proportion formula needs.
export const MEASURE_SPECS = [
  { key: 'child', name: 'Child poverty rate (under 18)', num: [...ids('B17001', range(4, 9)), ...ids('B17001', range(18, 23))],
    den: [...ids('B17001', range(4, 9)), ...ids('B17001', range(18, 23)), ...ids('B17001', range(33, 38)), ...ids('B17001', range(47, 52))] },
  { key: 'deep', name: 'People below 50 percent of the poverty line', num: ['C17002_002'], den: ['C17002_001'] },
  { key: 'emp', name: 'Employment-population ratio, 16 and over', num: ['B23025_004'], den: ['B23025_001'] },
  { key: 'unemp', name: 'Unemployment rate, civilian labor force', num: ['B23025_005'], den: ['B23025_002'] },
  { key: 'rentshare', name: 'Renter-occupied share of occupied homes', num: ['B25003_003'], den: ['B25003_001'] },
  { key: 'vac', name: 'Vacancy rate, all housing units', num: ['B25002_003'], den: ['B25002_001'] },
  { key: 'fb', name: 'Foreign-born share of the population', num: ['B05002_013'], den: ['B05002_001'] },
  { key: 'white', name: 'White alone, not Hispanic or Latino, share', num: ['B03002_003'], den: ['B03002_001'] },
  { key: 'black', name: 'Black or African American alone, share', num: ['B03002_004'], den: ['B03002_001'] },
  { key: 'asian', name: 'Asian alone, share', num: ['B03002_006'], den: ['B03002_001'] },
  { key: 'hisp', name: 'Hispanic or Latino (any race), share', num: ['B03002_012'], den: ['B03002_001'] }
];
// The Gini index is published directly.
export const DIRECT = [{ key: 'gini', name: 'Gini index of income inequality', variable: 'B19083_001', dec: 3 }];

export const VARIABLES = [...new Set([...MEASURE_SPECS.flatMap(m => [...m.num, ...m.den]), ...DIRECT.map(d => d.variable)])].sort();
export const FIELDS = [...MEASURE_SPECS.flatMap(m => [m.key, m.key + 'M']), ...DIRECT.flatMap(d => [d.key, d.key + 'M'])];

// Labels that must appear in the Census variable list. A mismatch means a row number moved.
export const LABEL_CHECKS = [
  ['B17001_004E', ['Male', 'Under 5 years']], ['B17001_009E', ['Male', '16 and 17 years']],
  ['B17001_018E', ['Female', 'Under 5 years']], ['B17001_023E', ['Female', '16 and 17 years']],
  ['B17001_033E', ['Male', 'Under 5 years']], ['B17001_038E', ['Male', '16 and 17 years']],
  ['B17001_047E', ['Female', 'Under 5 years']], ['B17001_052E', ['Female', '16 and 17 years']],
  ['B17001_004E', ['below poverty']], ['B17001_018E', ['below poverty']], ['B17001_033E', ['at or above poverty']], ['B17001_047E', ['at or above poverty']],
  ['C17002_002E', ['Under .50']], ['C17002_001E', ['Total']],
  ['B23025_004E', ['Employed']], ['B23025_005E', ['Unemployed']], ['B23025_002E', ['In labor force']],
  ['B25003_003E', ['Renter occupied']], ['B25002_003E', ['Vacant']], ['B05002_013E', ['Foreign born']],
  ['B03002_003E', ['Not Hispanic or Latino', 'White alone']], ['B03002_004E', ['Black or African American alone']],
  ['B03002_006E', ['Asian alone']], ['B03002_012E', ['Hispanic or Latino']], ['B19083_001E', ['Gini']]
];
export function labelOk(label, needles) {
  const flat = (t) => String(t || '').toLowerCase().replace(/[-\u2010-\u2015]/g, ' ').replace(/\s+/g, ' ');
  const text = flat(label);
  return needles.every(n => text.includes(flat(n)));
}

// "Not available" codes are large negative numbers (for example -666666666). Anything negative is treated as missing.
export const cleanNumber = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const sumValues = (rec, list, suffix) => {
  const vals = list.map(v => cleanNumber(rec[v + suffix]));
  return vals.some(v => v === null) ? null : vals.reduce((a, b) => a + b, 0);
};

export function computeRow(rec) {
  const out = {};
  const round = (v, d) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);
  for (const m of MEASURE_SPECS) {
    const num = sumValues(rec, m.num, 'E'), den = sumValues(rec, m.den, 'E');
    const numM = moeSum(m.num.map(v => cleanNumber(rec[v + 'M'])).filter(v => v !== null).length === m.num.length ? m.num.map(v => cleanNumber(rec[v + 'M'])) : []);
    const denM = moeSum(m.den.map(v => cleanNumber(rec[v + 'M'])).filter(v => v !== null).length === m.den.length ? m.den.map(v => cleanNumber(rec[v + 'M'])) : []);
    if (num === null || den === null || den === 0 || num > den) { out[m.key] = null; out[m.key + 'M'] = null; continue; }
    out[m.key] = round(100 * num / den, 1);
    const share = numM === null || denM === null ? null : moeProportion(num, numM, den, denM);
    out[m.key + 'M'] = share === null ? null : round(100 * share, 1);
  }
  for (const d of DIRECT) {
    out[d.key] = round(cleanNumber(rec[d.variable + 'E']), d.dec);
    out[d.key + 'M'] = round(cleanNumber(rec[d.variable + 'M']), d.dec);
  }
  return out;
}

export function shardRows(rows) {
  const files = {};
  for (const z of Object.keys(rows).sort()) (files[z.slice(0, 3)] ||= {})[z] = FIELDS.map(f => rows[z][f]);
  return files;
}

async function fetchBatch(year, key, variables) {
  const url = apiUrl(['*'], key, year, variables);
  const response = await fetch(url, { signal: AbortSignal.timeout(180000) });
  const body = await response.text();
  if (!response.ok) throw new Error('Census request failed: HTTP ' + response.status + ' ' + body.slice(0, 200));
  return JSON.parse(body);
}
async function checkLabels(year, key) {
  const bad = [];
  for (const [name, needles] of LABEL_CHECKS) {
    const url = `https://api.census.gov/data/${year}/acs/acs5/variables/${name}.json` + (key ? '?key=' + key : '');
    const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error('Could not read the Census label for ' + name + ' (HTTP ' + r.status + ')');
    const meta = await r.json();
    if (!labelOk(meta.label, needles)) bad.push(name + ' is "' + meta.label + '" (expected ' + needles.join(' + ') + ')');
  }
  if (bad.length) throw new Error('These Census labels do not match what this script expects. Nothing was written:\n  ' + bad.join('\n  '));
}

async function main() {
  const key = process.env.CENSUS_API_KEY;
  if (!key) throw new Error('CENSUS_API_KEY is required. Nothing was written.');
  const main = JSON.parse(readFileSync(join(ROOT, 'data', 'zcta', 'meta.json'), 'utf8'));
  const year = Number((String(main.acs).match(/20\d\d/) || [])[0]);
  if (!year) throw new Error('Could not read the ACS year from data/zcta/meta.json.');
  console.log('Checking Census variable labels for ' + year + '...');
  await checkLabels(year, key);
  const merged = new Map();
  for (let i = 0; i < VARIABLES.length; i += BATCH) {
    const rows = await fetchBatch(year, key, VARIABLES.slice(i, i + BATCH));
    const header = rows[0], geo = header.indexOf('zip code tabulation area');
    if (geo < 0) throw new Error('The Census response had no ZCTA column.');
    for (const row of rows.slice(1)) {
      const z = row[geo];
      if (!merged.has(z)) merged.set(z, {});
      header.forEach((name, idx) => { if (name !== 'NAME' && idx !== geo) merged.get(z)[name] = row[idx]; });
    }
    console.log('  batch ' + (i / BATCH + 1) + ': ' + (rows.length - 1) + ' ZCTAs');
  }
  const out = {};
  for (const [z, rec] of merged) if (/^\d{5}$/.test(z)) out[z] = computeRow(rec);
  const count = Object.keys(out).length;
  if (count < 30000) throw new Error('Only ' + count + ' ZCTAs came back; refusing to write partial data.');
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) rmSync(join(OUT, f));
  const files = shardRows(out);
  for (const [prefix, z] of Object.entries(files)) writeFileSync(join(OUT, prefix + '.json'), JSON.stringify({ f: FIELDS, z }));
  writeFileSync(join(OUT, 'meta.json'), JSON.stringify({ acs: main.acs, year, zctas: count, fields: FIELDS, measures: [...MEASURE_SPECS.map(m => ({ key: m.key, name: m.name })), ...DIRECT.map(d => ({ key: d.key, name: d.name }))], built: new Date().toISOString().slice(0, 10) }));
  console.log('Wrote ' + Object.keys(files).length + ' files for ' + count + ' ZCTAs to data/zcta-extra/.');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
