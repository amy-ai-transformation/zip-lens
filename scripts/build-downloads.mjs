// Builds the complete, versioned dataset that researchers can download, plus the benchmark table the Research
// view reads. Everything is computed from the files in data/zcta/, which the monthly refresh writes from the
// Census API, CDC PLACES and the Census relationship and Gazetteer files. Nothing here calls the network and
// nothing is estimated or imputed: a missing value stays missing.
//
//   node scripts/build-downloads.mjs <outDir>      writes <outDir>/downloads/* and <outDir>/benchmarks.json
//
// The output is deterministic: the same data files give byte-identical output (no build timestamps).
import { readFileSync, readdirSync, writeFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parquetWriteBuffer } from 'hyparquet-writer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const Z90 = 1.645; // 90% confidence: the Census publishes margins of error at this level

// Where the licence and citation text lives. Change here and every file follows.
export const DATASET = Object.freeze({
  title: 'Zip Lens ZCTA dataset: Census ACS and CDC PLACES measures for every ZIP Code Tabulation Area',
  creator: 'Amy Smith',
  publisher: 'Zip Lens (independent project)',
  url: 'https://amy-ai-transformation.github.io/zip-lens/',
  repository: 'https://github.com/amy-ai-transformation/zip-lens',
  license: 'CC-BY-4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  licenseNote: 'The compiled dataset is released under CC BY 4.0: reuse it, including commercially, with credit. The figures themselves come from the U.S. Census Bureau and the CDC, whose public data carry no copyright restriction in the United States. Cite the original source as well.'
});

// One entry per measure. `key` is the short name used in data/zcta/*.json. `moe` and `ci` name the shard fields that
// carry the uncertainty. `benchmark` marks the measures that get percentiles.
export const MEASURES = [
  { key: 'pop', col: 'population', label: 'Total population', unit: 'persons', source: 'ACS 5-year, B01003_001', formula: 'Published estimate', universe: 'Total population', moeMethod: 'Not carried', benchmark: false, dec: 0 },
  { key: 'age', col: 'median_age_years', label: 'Median age', unit: 'years', source: 'ACS 5-year, B01002_001', formula: 'Published estimate', universe: 'Total population', moeMethod: 'Published 90% margin of error', moe: 'ageM', benchmark: true, dec: 1 },
  { key: 'inc', col: 'median_household_income_usd', label: 'Median household income', unit: 'US dollars, inflation-adjusted to the final year of the ACS period', source: 'ACS 5-year, B19013_001', formula: 'Published estimate', universe: 'Households', moeMethod: 'Published 90% margin of error', moe: 'incM', benchmark: true, dec: 0 },
  { key: 'pci', col: 'per_capita_income_usd', label: 'Per capita income', unit: 'US dollars, inflation-adjusted to the final year of the ACS period', source: 'ACS 5-year, B19301_001', formula: 'Published estimate', universe: 'Total population', moeMethod: 'Published 90% margin of error', moe: 'pciM', benchmark: true, dec: 0 },
  { key: 'pov', col: 'poverty_rate_pct', label: 'Poverty rate', unit: 'percent', source: 'ACS 5-year, B17001_001 and B17001_002', formula: '100 x B17001_002 / B17001_001', universe: 'Persons for whom poverty status is determined (excludes institutionalized people, military group quarters and college dormitories)', moeMethod: 'Census approximation for a proportion; conservative sum when the radicand is negative', moe: 'povM', benchmark: true, dec: 1 },
  { key: 'povN', col: 'people_below_poverty', label: 'People below the poverty line', unit: 'persons', source: 'ACS 5-year, B17001_002', formula: 'Published estimate', universe: 'Persons for whom poverty status is determined', moeMethod: 'Published 90% margin of error', moe: 'povNM', benchmark: false, dec: 0 },
  { key: 'ba', col: 'bachelors_or_higher_pct', label: 'Adults 25+ with a bachelor\u2019s degree or higher', unit: 'percent', source: 'ACS 5-year, B15003_001 and B15003_022 to B15003_025', formula: '100 x (B15003_022 + B15003_023 + B15003_024 + B15003_025) / B15003_001', universe: 'Population 25 years and over', moeMethod: 'Census approximation for a proportion, numerator margin by root sum of squares', moe: 'baM', benchmark: true, dec: 1 },
  { key: 'rent', col: 'median_gross_rent_usd', label: 'Median gross rent', unit: 'US dollars per month, inflation-adjusted to the final year of the ACS period', source: 'ACS 5-year, B25064_001', formula: 'Published estimate', universe: 'Renter-occupied housing units paying cash rent', moeMethod: 'Published 90% margin of error', moe: 'rentM', benchmark: true, dec: 0 },
  { key: 'rb', col: 'renter_cost_burdened_pct', label: 'Renter households paying 30% or more of income on rent', unit: 'percent', source: 'ACS 5-year, B25070_001 to B25070_011', formula: '100 x (B25070_007 + B25070_008 + B25070_009 + B25070_010) / (renter households where the share can be computed)', universe: 'Renter-occupied housing units, excluding those where the share was not computed', moeMethod: 'Census approximation for a proportion, component margins by root sum of squares', moe: 'rbM', benchmark: true, dec: 1 },
  { key: 'com', col: 'mean_commute_minutes', label: 'Mean one-way commute', unit: 'minutes', source: 'ACS 5-year, B08013_001 and B08303_001', formula: 'B08013_001 / B08303_001 (aggregate travel time divided by workers)', universe: 'Workers 16 years and over who do not work from home', moeMethod: 'Census ratio approximation, numerator and denominator treated as independent', moe: 'comM', benchmark: true, dec: 1 },
  { key: 'nov', col: 'households_no_vehicle_pct', label: 'Households with no vehicle available', unit: 'percent', source: 'ACS 5-year, B08201_001 and B08201_002', formula: '100 x B08201_002 / B08201_001', universe: 'Households', moeMethod: 'Census approximation for a proportion', moe: 'novM', benchmark: true, dec: 1 },
  { key: 'earn', col: 'median_earnings_usd', label: 'Median earnings, workers with earnings', unit: 'US dollars per year, inflation-adjusted to the final year of the ACS period', source: 'ACS 5-year, B20002_001', formula: 'Published estimate', universe: 'Population 16 years and over with earnings', moeMethod: 'Published 90% margin of error', moe: 'earnM', benchmark: true, dec: 0 },
  { key: 'mh', col: 'places_frequent_mental_distress_pct', label: 'Frequent mental distress (14 or more poor mental health days a month), adults', unit: 'percent', source: 'CDC PLACES, measure MHLTH, crude prevalence', formula: 'Model-based estimate', universe: 'Adults 18 and over', moeMethod: 'CDC 95% confidence interval from 1,000 simulated datasets', ci: ['mhLo', 'mhHi'], benchmark: true, dec: 1, places: true },
  { key: 'dep', col: 'places_depression_pct', label: 'Depression, adults', unit: 'percent', source: 'CDC PLACES, measure DEPRESSION, crude prevalence', formula: 'Model-based estimate', universe: 'Adults 18 and over', moeMethod: 'CDC 95% confidence interval from 1,000 simulated datasets', ci: ['depLo', 'depHi'], benchmark: true, dec: 1, places: true },
  { key: 'bin', col: 'places_binge_drinking_pct', label: 'Binge drinking, adults', unit: 'percent', source: 'CDC PLACES, measure BINGE, crude prevalence', formula: 'Model-based estimate', universe: 'Adults 18 and over', moeMethod: 'CDC 95% confidence interval from 1,000 simulated datasets', ci: ['binLo', 'binHi'], benchmark: true, dec: 1, places: true },
  { key: 'uni', col: 'places_no_health_insurance_pct', label: 'Current lack of health insurance, adults 18 to 64', unit: 'percent', source: 'CDC PLACES, measure ACCESS2, crude prevalence', formula: 'Model-based estimate', universe: 'Adults 18 to 64', moeMethod: 'CDC 95% confidence interval from 1,000 simulated datasets', ci: ['uniLo', 'uniHi'], benchmark: true, dec: 1, places: true },
  { key: 'dis', col: 'places_any_disability_pct', label: 'Any disability, adults', unit: 'percent', source: 'CDC PLACES, measure DISABILITY, crude prevalence', formula: 'Model-based estimate', universe: 'Adults 18 and over', moeMethod: 'CDC 95% confidence interval from 1,000 simulated datasets', ci: ['disLo', 'disHi'], benchmark: true, dec: 1, places: true },
  { key: 'smk', col: 'places_current_smoking_pct', label: 'Current cigarette smoking, adults', unit: 'percent', source: 'CDC PLACES, measure CSMOKING, crude prevalence', formula: 'Model-based estimate', universe: 'Adults 18 and over', moeMethod: 'CDC 95% confidence interval from 1,000 simulated datasets', ci: ['smkLo', 'smkHi'], benchmark: true, dec: 1, places: true }
];
// Extra ACS measures, built by scripts/build-extra-measures.mjs into data/zcta-extra/. They join the dataset only when
// that folder exists, so the dataset never lists a column that has no values behind it.
const EXTRA_DIR = join(ROOT, 'data', 'zcta-extra');
export const hasExtras = (dir = EXTRA_DIR) => existsSync(join(dir, 'meta.json'));
const EX_SRC = (t) => 'ACS 5-year, ' + t;
const EXTRA_MEASURES = [
  { key: 'child', col: 'child_poverty_rate_pct', label: 'Child poverty rate (people under 18 below the poverty line)', unit: 'percent', source: EX_SRC('B17001_004 to 009, 018 to 023, 033 to 038, 047 to 052'), formula: '100 x (below-poverty rows for ages under 18) / (all rows for ages under 18)', universe: 'People under 18 for whom poverty status is determined', moeMethod: 'Census approximation for a proportion, numerator and denominator margins combined by root-sum-square', moe: 'childM', benchmark: true, dec: 1 },
  { key: 'deep', col: 'deep_poverty_pct', label: 'People below 50 percent of the poverty line', unit: 'percent', source: EX_SRC('C17002_001 and C17002_002'), formula: '100 x C17002_002 / C17002_001', universe: 'Persons for whom poverty status is determined', moeMethod: 'Census approximation for a proportion', moe: 'deepM', benchmark: true, dec: 1 },
  { key: 'gini', col: 'gini_index', label: 'Gini index of income inequality', unit: 'index, 0 (equal) to 1 (one household has all income)', source: EX_SRC('B19083_001'), formula: 'Published estimate', universe: 'Households', moeMethod: 'Published 90% margin of error', moe: 'giniM', benchmark: true, dec: 3 },
  { key: 'emp', col: 'employment_population_ratio_pct', label: 'Employment-population ratio, 16 and over', unit: 'percent', source: EX_SRC('B23025_001 and B23025_004'), formula: '100 x B23025_004 / B23025_001', universe: 'Population 16 years and over', moeMethod: 'Census approximation for a proportion', moe: 'empM', benchmark: true, dec: 1 },
  { key: 'unemp', col: 'unemployment_rate_pct', label: 'Unemployment rate, civilian labor force', unit: 'percent', source: EX_SRC('B23025_002 and B23025_005'), formula: '100 x B23025_005 / B23025_002', universe: 'Civilian labor force 16 years and over', moeMethod: 'Census approximation for a proportion', moe: 'unempM', benchmark: true, dec: 1 },
  { key: 'rentshare', col: 'renter_occupied_pct', label: 'Renter-occupied share of occupied homes', unit: 'percent', source: EX_SRC('B25003_001 and B25003_003'), formula: '100 x B25003_003 / B25003_001', universe: 'Occupied housing units', moeMethod: 'Census approximation for a proportion', moe: 'rentshareM', benchmark: true, dec: 1 },
  { key: 'vac', col: 'vacancy_rate_pct', label: 'Vacancy rate, all housing units', unit: 'percent', source: EX_SRC('B25002_001 and B25002_003'), formula: '100 x B25002_003 / B25002_001', universe: 'Housing units', moeMethod: 'Census approximation for a proportion', moe: 'vacM', benchmark: true, dec: 1 },
  { key: 'fb', col: 'foreign_born_pct', label: 'Foreign-born share of the population', unit: 'percent', source: EX_SRC('B05002_001 and B05002_013'), formula: '100 x B05002_013 / B05002_001', universe: 'Total population', moeMethod: 'Census approximation for a proportion', moe: 'fbM', benchmark: true, dec: 1 },
  { key: 'white', col: 'white_non_hispanic_pct', label: 'White alone, not Hispanic or Latino, share', unit: 'percent', source: EX_SRC('B03002_001 and B03002_003'), formula: '100 x B03002_003 / B03002_001', universe: 'Total population', moeMethod: 'Census approximation for a proportion', moe: 'whiteM', benchmark: true, dec: 1 },
  { key: 'black', col: 'black_alone_pct', label: 'Black or African American alone, share', unit: 'percent', source: EX_SRC('B03002_001 and B03002_004'), formula: '100 x B03002_004 / B03002_001', universe: 'Total population', moeMethod: 'Census approximation for a proportion', moe: 'blackM', benchmark: true, dec: 1 },
  { key: 'asian', col: 'asian_alone_pct', label: 'Asian alone, share', unit: 'percent', source: EX_SRC('B03002_001 and B03002_006'), formula: '100 x B03002_006 / B03002_001', universe: 'Total population', moeMethod: 'Census approximation for a proportion', moe: 'asianM', benchmark: true, dec: 1 },
  { key: 'hisp', col: 'hispanic_latino_pct', label: 'Hispanic or Latino (any race), share', unit: 'percent', source: EX_SRC('B03002_001 and B03002_012'), formula: '100 x B03002_012 / B03002_001', universe: 'Total population', moeMethod: 'Census approximation for a proportion', moe: 'hispM', benchmark: true, dec: 1 }
];
if (hasExtras()) MEASURES.push(...EXTRA_MEASURES);
export { EXTRA_MEASURES };
export const BENCHMARKED = MEASURES.filter(m => m.benchmark);

const round = (v, d) => (v === null || v === undefined ? null : Math.round(v * 10 ** d) / 10 ** d);

// ---------- read every shard ----------
export function loadZctas(dataDir = join(ROOT, 'data', 'zcta')) {
  const rows = [];
  for (const file of readdirSync(dataDir).filter(f => /^\d{3}\.json$/.test(f)).sort()) {
    const shard = JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
    const extraFile = join(dataDir, '..', 'zcta-extra', file);
    const extra = hasExtras(join(dataDir, '..', 'zcta-extra')) && existsSync(extraFile) ? JSON.parse(readFileSync(extraFile, 'utf8')) : null;
    for (const [zcta, row] of Object.entries(shard.z)) {
      const o = Object.fromEntries(shard.f.map((k, i) => [k, row[i]]));
      o.zcta = zcta;
      if (extra && extra.z[zcta]) extra.f.forEach((k, i) => { o[k] = extra.z[zcta][i]; });
      rows.push(o);
    }
  }
  rows.sort((a, b) => (a.zcta < b.zcta ? -1 : a.zcta > b.zcta ? 1 : 0));
  return rows;
}
export const readMeta = (dataDir = join(ROOT, 'data', 'zcta')) => JSON.parse(readFileSync(join(dataDir, 'meta.json'), 'utf8'));

// Coefficient of variation in percent: standard error (margin / 1.645) over the absolute estimate.
export function cvPercent(estimate, moe) {
  if (typeof estimate !== 'number' || typeof moe !== 'number' || !Number.isFinite(estimate) || !Number.isFinite(moe) || estimate === 0) return null;
  return round(100 * (moe / Z90) / Math.abs(estimate), 1);
}

// ---------- columns ----------
export function buildColumns() {
  const cols = [
    { name: 'zcta', label: 'ZIP Code Tabulation Area (five digits)', unit: 'text', type: 'STRING', kind: 'id', definition: 'Census ZCTA code. Approximates the area served by a ZIP code; it is not the same thing. Always read as text so leading zeros survive.' },
    { name: 'place_label', label: 'Place label', unit: 'text', type: 'STRING', kind: 'label', definition: 'Town and state ("Tallahassee, FL") from the Census 2020 ZCTA-to-place relationship file: the place covering the most of the ZCTA\u2019s land, used only if it covers at least a tenth of it, otherwise the county. A label for reading, not a boundary.' },
    { name: 'county_label', label: 'County label', unit: 'text', type: 'STRING', kind: 'label', definition: 'County with the largest land overlap with the ZCTA (Census 2020 relationship file). A ZCTA can span counties and states.' },
    { name: 'state', label: 'State or territory', unit: 'postal abbreviation', type: 'STRING', kind: 'label', definition: 'Postal abbreviation of the state of the county label. Used for the state percentiles. ZCTAs that cross state lines are assigned to one state.' }
  ];
  for (const m of MEASURES) {
    if (m.places) {
      cols.push({ name: m.col, label: m.label, unit: m.unit, type: 'DOUBLE', kind: 'estimate', measure: m.key, source: m.source, formula: m.formula, universe: m.universe, definition: 'CDC PLACES model-based crude prevalence for the ZCTA. Not a count and not a direct survey measurement.' });
      cols.push({ name: m.col.replace(/_pct$/, '') + '_ci95_low', label: m.label + ', lower 95% confidence limit', unit: m.unit, type: 'DOUBLE', kind: 'ci', measure: m.key, source: m.source, definition: m.moeMethod });
      cols.push({ name: m.col.replace(/_pct$/, '') + '_ci95_high', label: m.label + ', upper 95% confidence limit', unit: m.unit, type: 'DOUBLE', kind: 'ci', measure: m.key, source: m.source, definition: m.moeMethod });
    } else {
      cols.push({ name: m.col, label: m.label, unit: m.unit, type: m.dec === 0 && m.key === 'pop' ? 'INT32' : 'DOUBLE', kind: 'estimate', measure: m.key, source: m.source, formula: m.formula, universe: m.universe, definition: 'ACS 5-year estimate.' });
      if (m.moe) {
        cols.push({ name: m.col + '_moe90', label: m.label + ', margin of error', unit: m.unit, type: 'DOUBLE', kind: 'moe', measure: m.key, source: m.source, definition: '90% margin of error. ' + m.moeMethod + '. The 90% interval is the estimate plus or minus this value.' });
        cols.push({ name: m.col + '_cv_pct', label: m.label + ', coefficient of variation', unit: 'percent', type: 'DOUBLE', kind: 'cv', measure: m.key, source: m.source, definition: '100 x (margin of error / 1.645) / |estimate|. Empty when the estimate is zero or the margin is missing. No reliability threshold is applied; choose your own.' });
      }
    }
  }
  return cols;
}

export function buildRecords(zctas) {
  return zctas.map(z => {
    const r = { zcta: z.zcta, place_label: z.place ?? null, county_label: z.county ?? null, state: z.st ?? null };
    for (const m of MEASURES) {
      if (m.places) {
        r[m.col] = z[m.key] ?? null;
        r[m.col.replace(/_pct$/, '') + '_ci95_low'] = z[m.ci[0]] ?? null;
        r[m.col.replace(/_pct$/, '') + '_ci95_high'] = z[m.ci[1]] ?? null;
      } else {
        r[m.col] = z[m.key] ?? null;
        if (m.moe) {
          r[m.col + '_moe90'] = z[m.moe] ?? null;
          r[m.col + '_cv_pct'] = cvPercent(z[m.key], z[m.moe]);
        }
      }
    }
    return r;
  });
}

// ---------- percentiles ----------
// Mid-rank percentile: 100 x (number below + half the number tied) / number with a value. Ties get the same value.
export function midRankPercentiles(values) {
  const idx = values.map((v, i) => [v, i]).filter(([v]) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a[0] - b[0]);
  const out = new Array(values.length).fill(null);
  const n = idx.length;
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && idx[j + 1][0] === idx[i][0]) j++;
    const pct = round(100 * (i + (j - i + 1) / 2) / n, 1);
    for (let k = i; k <= j; k++) out[idx[k][1]] = pct;
    i = j + 1;
  }
  return out;
}

export function buildPercentiles(zctas) {
  const cols = [{ name: 'zcta', type: 'STRING' }, { name: 'state', type: 'STRING' }];
  const byCol = {};
  const states = {};
  zctas.forEach((z, i) => { const s = z.st || ''; (states[s] = states[s] || []).push(i); });
  for (const m of BENCHMARKED) {
    const vals = zctas.map(z => (typeof z[m.key] === 'number' ? z[m.key] : null));
    byCol[m.col + '_pctl_us'] = midRankPercentiles(vals);
    const st = new Array(zctas.length).fill(null);
    for (const ids of Object.values(states)) {
      const p = midRankPercentiles(ids.map(i => vals[i]));
      ids.forEach((i, k) => { st[i] = p[k]; });
    }
    byCol[m.col + '_pctl_state'] = st;
    cols.push({ name: m.col + '_pctl_us', type: 'DOUBLE' }, { name: m.col + '_pctl_state', type: 'DOUBLE' });
  }
  const records = zctas.map((z, i) => {
    const r = { zcta: z.zcta, state: z.st ?? null };
    for (const c of cols.slice(2)) r[c.name] = byCol[c.name][i];
    return r;
  });
  return { cols, records };
}

// Linear-interpolation quantile (R type 7) of a sorted array.
export function quantile(sorted, q) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

// 101 cut points (0th to 100th percentile) for each benchmark measure, nationally and for each state or territory.
export function buildBenchmarks(zctas, meta) {
  const measures = BENCHMARKED.map(m => ({ key: m.key, label: m.label, unit: m.unit, dec: m.dec, places: !!m.places, col: m.col }));
  const group = (rows) => {
    const n = {}, q = {};
    for (const m of BENCHMARKED) {
      const v = rows.map(z => z[m.key]).filter(x => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
      n[m.key] = v.length;
      q[m.key] = v.length ? Array.from({ length: 101 }, (_, i) => round(quantile(v, i / 100), m.dec === 0 ? 0 : Math.max(2, m.dec))) : [];
    }
    return { n, q };
  };
  const states = {};
  const by = {};
  zctas.forEach(z => { if (z.st) (by[z.st] = by[z.st] || []).push(z); });
  for (const s of Object.keys(by).sort()) states[s] = group(by[s]);
  return {
    version: releaseVersion(meta),
    method: 'Each list holds the 0th to 100th percentile cut points of the ZCTA values (linear interpolation between ranks). Every ZCTA counts once; they are not weighted by population. The site reads an approximate percentile from these lists, accurate to about one percentile point. The downloadable percentile file has exact mid-rank values.',
    measures,
    us: group(zctas),
    states
  };
}

export const releaseVersion = meta => String(meta.refreshed || '').replace(/-/g, '.') || 'unversioned';

// ---------- writers ----------
const csvCell = v => { if (v === null || v === undefined) return ''; const t = String(v); return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
export const toCsv = (cols, records) => cols.map(c => csvCell(c.name)).join(',') + '\n' + records.map(r => cols.map(c => csvCell(r[c.name])).join(',')).join('\n') + '\n';

function toParquet(cols, records) {
  const columnData = cols.map(c => {
    const data = records.map(r => (r[c.name] === undefined ? null : r[c.name]));
    return { name: c.name, data, type: c.type === 'INT32' ? 'INT32' : c.type === 'STRING' ? 'STRING' : 'DOUBLE' };
  });
  return Buffer.from(parquetWriteBuffer({ columnData }));
}

const sha256 = buf => createHash('sha256').update(buf).digest('hex');

export function dictionaryRows(cols, percentileCols) {
  const rows = cols.map(c => ({ file: 'zip-lens-zcta.csv / .parquet', column: c.name, label: c.label, unit: c.unit, kind: c.kind, source: c.source || '', formula: c.formula || '', universe: c.universe || '', definition: c.definition || '' }));
  rows.push({ file: 'zip-lens-zcta-percentiles.csv / .parquet', column: 'zcta', label: 'ZIP Code Tabulation Area (five digits)', unit: 'text', kind: 'id', source: '', formula: '', universe: '', definition: 'Same code as in zip-lens-zcta.csv. Read as text.' });
  rows.push({ file: 'zip-lens-zcta-percentiles.csv / .parquet', column: 'state', label: 'State or territory', unit: 'postal abbreviation', kind: 'label', source: '', formula: '', universe: '', definition: 'The group used for the within-state percentiles.' });
  for (const c of percentileCols.slice(2)) {
    const m = BENCHMARKED.find(x => c.name.startsWith(x.col + '_pctl'));
    const scope = c.name.endsWith('_us') ? 'all ZCTAs in the file' : 'ZCTAs in the same state';
    rows.push({ file: 'zip-lens-zcta-percentiles.csv / .parquet', column: c.name, label: m.label + ', percentile among ' + scope, unit: 'percentile (0 to 100)', kind: 'percentile', source: m.source, formula: 'Mid-rank: 100 x (ZCTAs below + half the ties) / ZCTAs with a value', universe: scope, definition: 'Point estimate only: the margin of error is not used. Every ZCTA counts once, regardless of population.' });
  }
  return rows;
}

export function citation(meta) {
  const v = releaseVersion(meta);
  return `${DATASET.creator}. (${(meta.refreshed || '').slice(0, 4)}). ${DATASET.title} (version ${v}) [Data set]. ${DATASET.publisher}. ${DATASET.url}`;
}

export function writeAll(outDir, { includeDownloads = true } = {}) {
  const meta = readMeta();
  const zctas = loadZctas();
  const bench = buildBenchmarks(zctas, meta);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'benchmarks.json'), JSON.stringify(bench));
  if (!includeDownloads) return { zctas: zctas.length, files: [] };

  const dl = join(outDir, 'downloads');
  mkdirSync(dl, { recursive: true });
  const cols = buildColumns();
  const records = buildRecords(zctas);
  const pct = buildPercentiles(zctas);
  const dict = dictionaryRows(cols, pct.cols);
  const dictCols = ['file', 'column', 'label', 'unit', 'kind', 'source', 'formula', 'universe', 'definition'].map(name => ({ name }));
  const files = {};
  files['zip-lens-zcta.csv'] = Buffer.from(toCsv(cols, records));
  files['zip-lens-zcta.parquet'] = toParquet(cols, records);
  files['zip-lens-zcta-percentiles.csv'] = Buffer.from(toCsv(pct.cols, pct.records));
  files['zip-lens-zcta-percentiles.parquet'] = toParquet(pct.cols, pct.records);
  files['data-dictionary.csv'] = Buffer.from(toCsv(dictCols, dict));
  files['data-dictionary.json'] = Buffer.from(JSON.stringify(dict, null, 1));
  files['CHANGELOG.md'] = readFileSync(join(ROOT, 'CHANGELOG.md'));
  files['CITATION.cff'] = Buffer.from(citationCff(meta));
  const info = {
    'zip-lens-zcta.csv': { rows: records.length, columns: cols.length, about: 'Every ZCTA: Census ACS estimates with 90% margins of error and coefficients of variation, and CDC PLACES estimates with 95% confidence limits.' },
    'zip-lens-zcta.parquet': { rows: records.length, columns: cols.length, about: 'The same table as the CSV, as Parquet (typed columns, smaller).' },
    'zip-lens-zcta-percentiles.csv': { rows: pct.records.length, columns: pct.cols.length, about: 'Exact national and within-state percentile of each ZCTA for 16 measures (mid-rank, point estimates).' },
    'zip-lens-zcta-percentiles.parquet': { rows: pct.records.length, columns: pct.cols.length, about: 'The same percentile table as Parquet.' },
    'data-dictionary.csv': { rows: dict.length, columns: dictCols.length, about: 'Every column: label, unit, ACS table and variable IDs, formula, universe and margin-of-error method.' },
    'data-dictionary.json': { rows: dict.length, columns: dictCols.length, about: 'The data dictionary as JSON.' },
    'CHANGELOG.md': { about: 'What changed in each release.' },
    'CITATION.cff': { about: 'Citation File Format record for reference managers.' }
  };
  const manifest = [];
  for (const [name, buf] of Object.entries(files)) {
    writeFileSync(join(dl, name), buf);
    manifest.push({ name, bytes: buf.length, sha256: sha256(buf), ...info[name] });
  }
  const metadata = {
    title: DATASET.title,
    version: releaseVersion(meta),
    dataRefreshed: meta.refreshed,
    creator: DATASET.creator,
    url: DATASET.url,
    repository: DATASET.repository,
    license: { id: DATASET.license, url: DATASET.licenseUrl, note: DATASET.licenseNote },
    suggestedCitation: citation(meta),
    sources: {
      acs: { description: meta.acs, publisher: 'U.S. Census Bureau', url: 'https://www.census.gov/programs-surveys/acs' },
      places: { description: meta.places, publisher: 'Centers for Disease Control and Prevention', url: 'https://www.cdc.gov/places/', methodology: 'https://www.cdc.gov/places/methodology/index.html' },
      geography: { description: meta.geo, publisher: 'U.S. Census Bureau', url: 'https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.html' }
    },
    zctas: zctas.length,
    zctasWithHealthEstimates: meta.withHealth,
    missingValues: 'A missing value is an empty cell (null in Parquet). The Census codes for "not available" are treated as missing. Nothing is imputed.',
    readThisFirst: [
      'ZCTAs approximate ZIP codes; they are not the same. PO-box-only and unique ZIP codes have no ZCTA.',
      'ACS estimates are period estimates (five years pooled) with sampling error. Use the margins of error.',
      'PLACES estimates are model-based, not direct measurements.',
      'Dollar values are inflation-adjusted to the final year of the ACS period.',
      'Every ZCTA counts once in the percentiles, regardless of population.'
    ],
    files: manifest
  };
  writeFileSync(join(dl, 'metadata.json'), JSON.stringify(metadata, null, 1));
  return { zctas: zctas.length, files: manifest.map(f => f.name).concat('metadata.json') };
}

export function citationCff(meta) {
  return `cff-version: 1.2.0
message: "If you use this dataset, please cite it as below and cite the original Census Bureau and CDC sources."
title: "${DATASET.title}"
version: "${releaseVersion(meta)}"
date-released: "${meta.refreshed}"
type: dataset
license: ${DATASET.license}
url: "${DATASET.url}"
repository-code: "${DATASET.repository}"
authors:
  - name: "${DATASET.creator}"
abstract: "Census ACS 5-year estimates (with margins of error) and CDC PLACES model-based estimates (with confidence limits) for every ZIP Code Tabulation Area, with a data dictionary and exact percentiles."
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = process.argv[2];
  if (!out) { console.error('usage: node scripts/build-downloads.mjs <outDir>'); process.exit(1); }
  const r = writeAll(out);
  console.log('Wrote ' + r.files.length + ' files for ' + r.zctas + ' ZCTAs to ' + join(out, 'downloads'));
}
