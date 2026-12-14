// Builds a reproducible, separate comparison dataset for 2015–2019 vs 2020–2024 ACS 5-year estimates.
// This is deliberately separate from data/zips.json and data/zcta/ until reviewed.
//
//   CENSUS_API_KEY=... node scripts/build-five-year-comparison.mjs --dry
//   CENSUS_API_KEY=... node scripts/build-five-year-comparison.mjs
//
// The two periods use different ZCTA geography vintages. Matching GEOIDs are a convenience for
// lookup, NOT evidence that the geographic footprints are identical. Every record carries this caveat.
import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseRows, apiUrl } from './refresh-census.mjs';
export const COMPARISON_VARS = [
  'B19013_001', 'B19301_001', 'B17001_001', 'B17001_002',
  'B15003_001', 'B15003_022', 'B15003_023', 'B15003_024', 'B15003_025',
  'B25064_001', 'B25070_001', 'B25070_002', 'B25070_003', 'B25070_004',
  'B25070_005', 'B25070_006', 'B25070_007', 'B25070_008', 'B25070_009',
  'B25070_010', 'B25070_011', 'B08013_001', 'B08303_001', 'B08201_001', 'B08201_002'
];
// Census API get requests are capped at 50 selected fields. Each ACS variable needs
// estimate and MOE columns, plus NAME and geography, so split into <=24-variable requests.
export const VARIABLE_BATCH_SIZE = 24;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data', 'comparison');
export const EARLIER_YEAR = 2019;
export const LATER_YEAR = 2024;
export const CPI = Object.freeze({
  series: 'R-CPI-U-RS',
  description: 'BLS Consumer Price Index Research Series using current methods, all items (R-CPI-U-RS)',
  earlier: 375.8,
  later: 462.5,
  baseYear: 2024,
  factor: 462.5 / 375.8,
  source: 'https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html'
});
export const PERIODS = Object.freeze({
  earlier: '2015–2019 ACS 5-year estimates',
  later: '2020–2024 ACS 5-year estimates'
});
export const GEOGRAPHY_NOTE = 'The 2015–2019 and 2020–2024 ACS 5-year estimates use different ZCTA boundary vintages. A matching five-digit ZCTA GEOID does not guarantee the same geographic footprint. Treat ZIP-area changes as directional context, not a precise like-for-like neighborhood trend.';
export const COMPARABILITY_NOTE = 'The Census Bureau advises caution when comparing 2020–2024 ACS 5-year estimates with earlier periods. The 2020–2024 estimates use population controls informed by the 2020 Census and include changes to weighting methods intended to address nonresponse bias in 2020. Five-year estimates also smooth short-term changes across the full period. Observed differences should not be attributed to a single event or policy.';
export const MOE_NOTE = 'Margins of error for derived percentages are approximations. They are calculated from component estimates using Census guidance; root-sum-square aggregation does not account for covariance between components and may overstate or understate uncertainty. Treat significance labels for these derived measures as approximate.';
export const METRICS = Object.freeze([
  { key:'pov', moe:'povM', label:'People below poverty level', unit:'percent', kind:'percentage-points', source:'B17001' },
  { key:'inc', moe:'incM', label:'Median household income', unit:'USD', kind:'dollars', source:'B19013' },
  { key:'pci', moe:'pciM', label:'Per capita income', unit:'USD', kind:'dollars', source:'B19301' },
  { key:'rent', moe:'rentM', label:'Median gross rent', unit:'USD', kind:'dollars', source:'B25064' },
  { key:'rb', moe:'rbM', label:'Renter households paying 30% or more of income on rent', unit:'percent', kind:'percentage-points', source:'B25070' },
  { key:'ba', moe:'baM', label:'Adults 25+ with a bachelor’s degree or higher', unit:'percent', kind:'percentage-points', source:'B15003' },
  { key:'com', moe:'comM', label:'Average commute time for workers who travel to work', unit:'minutes', kind:'absolute', source:'B08013 and B08303' },
  { key:'nov', moe:'novM', label:'Households with no vehicle available', unit:'percent', kind:'percentage-points', source:'B08201' }
]);

export function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
export function combinedMoe(moeA, moeB, multiplier = 1) {
  const a = finite(moeA), b = finite(moeB);
  return a === null || b === null ? null : Math.sqrt(a * a + b * b) * multiplier;
}
export function compareEstimate(earlier, earlierMoe, later, laterMoe, metric, factor = CPI.factor) {
  const a0 = finite(earlier), b0 = finite(later);
  const ma0 = finite(earlierMoe), mb0 = finite(laterMoe);
  const isDollars = metric.kind === 'dollars';
  const a = a0 === null ? null : isDollars ? a0 * factor : a0;
  const ma = ma0 === null ? null : isDollars ? ma0 * factor : ma0;
  const b = b0, mb = mb0;
  const base = { unit:metric.unit, kind:metric.kind };
  if (a === null || b === null) {
    return { ...base, earlier:a, earlierMoe:ma, later:b, laterMoe:mb, change:null, changeMoe:null, percentChange:null, significant:null, status:'estimate-unavailable' };
  }
  const change = b - a;
  const changeMoe = combinedMoe(ma, mb);
  const percentChange = isDollars && a !== 0 ? (change / Math.abs(a)) * 100 : null;
  return {
    ...base, earlier:a, earlierMoe:ma, later:b, laterMoe:mb,
    change, changeMoe, percentChange,
    significant:changeMoe === null ? null : Math.abs(change) > changeMoe,
    status:changeMoe === null ? 'uncertainty-unavailable' : Math.abs(change) > changeMoe ? 'statistically-different-at-90-percent' : 'not-statistically-different-at-90-percent'
  };
}
export function comparePeriods(earlierRows, laterRows, factor = CPI.factor) {
  const earlier = earlierRows || {}, later = laterRows || {};
  const geos = [...new Set([...Object.keys(earlier), ...Object.keys(later)])].sort();
  const out = {};
  for (const z of geos) {
    const a = earlier[z] || null, b = later[z] || null;
    const metrics = {};
    for (const metric of METRICS) {
      metrics[metric.key] = a && b
        ? compareEstimate(a[metric.key], a[metric.moe], b[metric.key], b[metric.moe], metric, factor)
        : compareEstimate(a?.[metric.key] ?? null, a?.[metric.moe] ?? null, b?.[metric.key] ?? null, b?.[metric.moe] ?? null, metric, factor);
      if (!a || !b) metrics[metric.key].status = 'geography-not-returned-in-both-periods';
    }
    out[z] = { metrics, geographyWarning:true, earlierAvailable:!!a, laterAvailable:!!b };
  }
  return out;
}
export function shard(rows) {
  const files = {};
  for (const z of Object.keys(rows).sort()) {
    const prefix = z.slice(0,3);
    (files[prefix] ||= {})[z] = rows[z];
  }
  return files;
}
async function getPeriod(year, key) {
  const batches = [];
  for (let i = 0; i < COMPARISON_VARS.length; i += VARIABLE_BATCH_SIZE) {
    batches.push(COMPARISON_VARS.slice(i, i + VARIABLE_BATCH_SIZE));
  }
  const batchRows = [];
  for (const variables of batches) {
    const url = apiUrl(['*'], key, year, variables);
    const response = await fetch(url, { signal:AbortSignal.timeout(180000) });
    const body = await response.text();
    if (!response.ok) throw new Error('Census ACS ' + year + ' request failed: HTTP ' + response.status + ' ' + body.slice(0,250));
    const rows = JSON.parse(body);
    const missing = variables.flatMap(v => [v + 'E', v + 'M']).filter(name => !rows[0]?.includes(name));
    if (missing.length) throw new Error('Census ACS ' + year + ' response is missing required variables: ' + missing.slice(0,12).join(', '));
    batchRows.push(rows);
  }
  const geographyColumn = 'zip code tabulation area';
  const mergedHeaders = [...new Set(batchRows.flatMap(rows => rows[0]))];
  const mergedByGeo = new Map();
  for (const rows of batchRows) {
    const header = rows[0];
    const geoIndex = header.indexOf(geographyColumn);
    if (geoIndex < 0) throw new Error('Census ACS ' + year + ' response omitted ZCTA geography column.');
    for (const row of rows.slice(1)) {
      const geo = row[geoIndex];
      if (!mergedByGeo.has(geo)) mergedByGeo.set(geo, Object.fromEntries([[geographyColumn, geo]]));
      const target = mergedByGeo.get(geo);
      header.forEach((name, index) => { target[name] = row[index]; });
    }
  }
  const mergedRows = [mergedHeaders, ...[...mergedByGeo.values()].map(record => mergedHeaders.map(name => record[name] ?? ''))];
  const parsed = parseRows(mergedRows, { round:false });
  const count = Object.keys(parsed).length;
  if (count < 30000) throw new Error('Census ACS ' + year + ' returned only ' + count + ' ZCTAs; refusing to write partial data.');
  return parsed;
}
async function main() {
  const dry = process.argv.includes('--dry');
  const key = process.env.CENSUS_API_KEY;
  if (!key) throw new Error('CENSUS_API_KEY is required. Nothing was written.');
  console.log('Downloading ACS 2015–2019 (2019 release) ZCTA estimates...');
  const earlier = await getPeriod(EARLIER_YEAR, key);
  console.log('  ' + Object.keys(earlier).length + ' ZCTAs');
  console.log('Downloading ACS 2020–2024 (2024 release) ZCTA estimates...');
  const later = await getPeriod(LATER_YEAR, key);
  console.log('  ' + Object.keys(later).length + ' ZCTAs');
  const rows = comparePeriods(earlier, later);
  const files = shard(rows);
  const meta = {
    periods:PERIODS,
    geographyNote:GEOGRAPHY_NOTE,
    comparabilityNote:COMPARABILITY_NOTE,
    moeNote:MOE_NOTE,
    derivedMoeReference:'https://www.census.gov/content/dam/Census/library/publications/2018/acs/acs_general_handbook_2018_ch08.pdf',
    comparabilityReference:'https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html',
    cpi:CPI,
    comparisonMethod:'ACS 90% MOEs are combined in quadrature for non-overlapping five-year periods. Dollar estimates and their MOEs from 2015–2019 are converted to 2024 dollars before calculating changes. A change is called statistically different only when its absolute value exceeds the combined 90% MOE.',
    statisticalReference:'https://www2.census.gov/programs-surveys/acs/tech_docs/statistical_testing/2025_Instructions_for_Stat_Testing_ACS.pdf',
    source:'U.S. Census Bureau ACS 5-year Detailed Tables, 2019 and 2024 releases.',
    geography:'ZCTA',
    records:Object.keys(rows).length,
    shards:Object.keys(files).length,
    generated:new Date().toISOString()
  };
  console.log('Prepared ' + meta.records + ' ZCTA comparison records in ' + meta.shards + ' shards.');
  if (dry) { console.log('Dry run: no files written.'); return; }
  mkdirSync(OUT,{recursive:true});
  for (const name of readdirSync(OUT)) if (/^\d{3}\.json$/.test(name)) rmSync(join(OUT,name));
  for (const [prefix,z] of Object.entries(files)) writeFileSync(join(OUT,prefix+'.json'),JSON.stringify({z})+'\n');
  writeFileSync(join(OUT,'meta.json'),JSON.stringify(meta,null,2)+'\n');
  console.log('Wrote the separate comparison dataset to data/comparison/.');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(error=>{ console.error('Comparison build stopped:',error.message); process.exit(1); });
}
