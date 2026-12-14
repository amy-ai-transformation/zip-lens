// Independently checks the ACS 2015–2019 and 2020–2024 ZCTA comparison formulas
// against fresh Census API responses. This script is read-only: it never writes dataset files.
import assert from 'node:assert/strict';
import { apiUrl, parseRows } from './refresh-census.mjs';
import {
  COMPARISON_VARS, VARIABLE_BATCH_SIZE, CPI, METRICS, comparePeriods
} from './build-five-year-comparison.mjs';

const SAMPLE_ZCTAS = [
  {zip:'32301', state:'12'}, {zip:'32303', state:'12'}, {zip:'32304', state:'12'}, {zip:'32308', state:'12'},
  {zip:'48205', state:'26'}, {zip:'78520', state:'48'}, {zip:'60624', state:'17'}, {zip:'90011', state:'06'}
];
const YEARS = [2019, 2024];
const ALL_ZCTAS = process.argv.includes('--all');
const REQUIRED_GROUPS = [
  { id:'B17001', description:/poverty status/i, labels:{
    B17001_001:/total/i, B17001_002:/below poverty level/i
  }},
  { id:'B19013', description:/median household income/i, labels:{
    B19013_001:/median household income/i
  }},
  { id:'B19301', description:/per capita income/i, labels:{
    B19301_001:/per capita income/i
  }},
  { id:'B25064', description:/median gross rent/i, labels:{
    B25064_001:/median gross rent/i
  }},
  { id:'B25070', description:/gross rent as a percentage of household income/i, labels:{
    B25070_007:/30\.0 to 34\.9 percent/i,
    B25070_010:/50\.0 percent or more/i,
    B25070_011:/not computed/i
  }},
  { id:'B15003', description:/educational attainment for the population 25 years and over/i, labels:{
    B15003_022:/bachelor'?s degree/i,
    B15003_023:/master'?s degree/i,
    B15003_024:/professional school degree/i,
    B15003_025:/doctorate degree/i
  }},
  { id:'B08013', description:/aggregate travel time to work/i, labels:{
    B08013_001:/aggregate travel time to work/i
  }},
  { id:'B08303', description:/travel time to work/i, labels:{
    B08303_001:/total/i
  }},
  { id:'B08201', description:/household size by vehicles available/i, labels:{
    B08201_001:/total/i,
    B08201_002:/no vehicle available/i
  }}
];

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= -100000 ? number : null;
}
function estimate(row, variable) { return numberOrNull(row[variable + 'E']); }
function margin(row, variable) { return numberOrNull(row[variable + 'M']); }

function sumAvailable(values) {
  return values.every(value => value !== null) ? values.reduce((total, value) => total + value, 0) : null;
}
function rootSumSquare(values) {
  return values.every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)
    ? Math.sqrt(values.reduce((total, value) => total + value * value, 0))
    : null;
}
function ratePercent(numerator, denominator) {
  return numerator !== null && denominator !== null && denominator > 0
    ? 100 * numerator / denominator
    : null;
}
// ACS Handbook formula for a proportion: numerator is a subset of denominator.
// If the subtraction radicand is negative, use the ratio formula's plus alternative.
function subsetPercentageMoe(numerator, numeratorMoe, denominator, denominatorMoe) {
  if ([numerator, numeratorMoe, denominator, denominatorMoe].some(value => value === null) ||
      denominator <= 0 || numeratorMoe < 0 || denominatorMoe < 0) return null;
  const proportion = numerator / denominator;
  let radicand = numeratorMoe ** 2 - proportion ** 2 * denominatorMoe ** 2;
  if (radicand < 0) radicand = numeratorMoe ** 2 + proportion ** 2 * denominatorMoe ** 2;
  const result = 100 * Math.sqrt(radicand) / denominator;
  return Number.isFinite(result) ? result : null;
}
// ACS Handbook formula for a ratio where the numerator is not a subset of denominator.
function independentRatioMoe(numerator, numeratorMoe, denominator, denominatorMoe) {
  if ([numerator, numeratorMoe, denominator, denominatorMoe].some(value => value === null) ||
      denominator <= 0 || numeratorMoe < 0 || denominatorMoe < 0) return null;
  const ratio = numerator / denominator;
  const result = Math.sqrt(numeratorMoe ** 2 + ratio ** 2 * denominatorMoe ** 2) / denominator;
  return Number.isFinite(result) ? result : null;
}

function sampleApiUrl(zip, state, year, variables) {
  const get = ['NAME', ...variables.flatMap(variable => [variable + 'E', variable + 'M'])].join(',');
  const params = new URLSearchParams({
    get,
    for:'zip code tabulation area:' + zip,
    in:'state:' + state
  });
  if (process.env.CENSUS_API_KEY) params.set('key', process.env.CENSUS_API_KEY);
  return 'https://api.census.gov/data/' + year + '/acs/acs5?' + params.toString();
}

async function fetchJson(url, description) {
  const response = await fetch(url, { signal:AbortSignal.timeout(120000) });
  const body = await response.text();
  if (!response.ok) throw new Error(description + ' failed: HTTP ' + response.status + ' ' + body.slice(0, 300));
  try { return JSON.parse(body); }
  catch { throw new Error(description + ' returned invalid JSON: ' + body.slice(0, 300)); }
}

async function verifyTableMetadata(year) {
  for (const spec of REQUIRED_GROUPS) {
    const url = 'https://api.census.gov/data/' + year + '/acs/acs5/groups/' + spec.id + '.json';
    const metadata = await fetchJson(url, 'ACS ' + year + ' group metadata ' + spec.id);
    const definitions = metadata.variables || {};
    const concepts = [...new Set(Object.values(definitions).map(item => item && item.concept).filter(Boolean))];
    const groupConcept = concepts.join(' | ');
    assert.match(groupConcept, spec.description,
      'ACS ' + year + ' table ' + spec.id + ' concept did not match. Concepts: ' + JSON.stringify(concepts));
    for (const [variable, expectedLabel] of Object.entries(spec.labels)) {
      const definition = definitions[variable + 'E'];
      assert.ok(definition, 'ACS ' + year + ' table ' + spec.id + ' is missing estimate variable ' + variable + 'E.');
      assert.match(String(definition.label || ''), expectedLabel,
        'ACS ' + year + ' variable ' + variable + ' label did not match the expected category.');
    }
  }
  console.log('ACS ' + year + ': validated table titles and selected variable labels for all 9 source tables.');
}

async function fetchPeriod(year) {
  const batches = [];
  for (let index = 0; index < COMPARISON_VARS.length; index += VARIABLE_BATCH_SIZE) {
    batches.push(COMPARISON_VARS.slice(index, index + VARIABLE_BATCH_SIZE));
  }
  const merged = new Map();
  // The Census API accepts one ZCTA predicate per request. The full audit uses
  // the wildcard query already used by the production comparison builder.
  const requests = ALL_ZCTAS
    ? batches.map(variables => ({ variables, zcta:null }))
    : SAMPLE_ZCTAS.flatMap(zcta => batches.map(variables => ({ variables, zcta })));
  for (const request of requests) {
    const url = ALL_ZCTAS
      ? apiUrl(['*'], process.env.CENSUS_API_KEY || '', year, request.variables)
      : sampleApiUrl(request.zcta.zip, request.zcta.state, year, request.variables);
    const rows = await fetchJson(url, 'ACS ' + year + ' ZCTA source request');
    const header = rows[0] || [];
    const geography = 'zip code tabulation area';
    assert.ok(header.includes(geography), 'ACS ' + year + ' response omitted the ZCTA geography column.');
    const missing = request.variables.flatMap(variable => [variable + 'E', variable + 'M']).filter(name => !header.includes(name));
    assert.equal(missing.length, 0, 'ACS ' + year + ' response omitted requested fields: ' + missing.join(', '));
    const geoIndex = header.indexOf(geography);
    for (const row of rows.slice(1)) {
      const zip = String(row[geoIndex] || '');
      const record = merged.get(zip) || {};
      header.forEach((name, index) => { record[name] = row[index]; });
      merged.set(zip, record);
    }
  }
  if (!ALL_ZCTAS) {
    const missing = SAMPLE_ZCTAS.filter(item => !merged.has(item.zip)).map(item => item.zip);
    assert.equal(missing.length, 0, 'ACS ' + year + ' did not return selected sample ZCTAs: ' + missing.join(', '));
  } else {
    assert.ok(merged.size >= 30000, 'ACS ' + year + ' returned only ' + merged.size + ' ZCTAs; expected national coverage.');
  }
  return merged;
}

function parsePeriod(rawByZip) {
  const fields = COMPARISON_VARS.flatMap(variable => [variable + 'E', variable + 'M']);
  const header = ['NAME', ...fields, 'zip code tabulation area'];
  const rows = [header];
  for (const [zip, record] of rawByZip) rows.push(header.map(name => record[name] ?? ''));
  return parseRows(rows, { round:false });
}

// An independent implementation using the raw Census columns. It intentionally does not
// call the production rate, sum-MOE, proportion-MOE, or ratio-MOE helpers.
function deriveDirectly(row) {
  const povertyDen = estimate(row, 'B17001_001');
  const povertyNum = estimate(row, 'B17001_002');
  const educationKeys = ['B15003_022', 'B15003_023', 'B15003_024', 'B15003_025'];
  const educationCount = sumAvailable(educationKeys.map(key => estimate(row, key)));
  const educationMoe = rootSumSquare(educationKeys.map(key => margin(row, key)));

  const rentDenKeys = ['B25070_002', 'B25070_003', 'B25070_004', 'B25070_005',
    'B25070_006', 'B25070_007', 'B25070_008', 'B25070_009', 'B25070_010'];
  const rentNumKeys = ['B25070_007', 'B25070_008', 'B25070_009', 'B25070_010'];
  const rentDen = sumAvailable(rentDenKeys.map(key => estimate(row, key)));
  const rentNum = sumAvailable(rentNumKeys.map(key => estimate(row, key)));
  const rentDenMoe = rootSumSquare(rentDenKeys.map(key => margin(row, key)));
  const rentNumMoe = rootSumSquare(rentNumKeys.map(key => margin(row, key)));

  const commuteTotal = estimate(row, 'B08013_001');
  const commuteWorkers = estimate(row, 'B08303_001');
  const noVehicleTotal = estimate(row, 'B08201_001');
  const noVehicleCount = estimate(row, 'B08201_002');

  return {
    pov: ratePercent(povertyNum, povertyDen),
    povM: subsetPercentageMoe(povertyNum, margin(row, 'B17001_002'), povertyDen, margin(row, 'B17001_001')),
    inc: estimate(row, 'B19013_001'),
    incM: margin(row, 'B19013_001'),
    pci: estimate(row, 'B19301_001'),
    pciM: margin(row, 'B19301_001'),
    rent: estimate(row, 'B25064_001'),
    rentM: margin(row, 'B25064_001'),
    rb: ratePercent(rentNum, rentDen),
    rbM: subsetPercentageMoe(rentNum, rentNumMoe, rentDen, rentDenMoe),
    ba: ratePercent(educationCount, estimate(row, 'B15003_001')),
    baM: subsetPercentageMoe(educationCount, educationMoe, estimate(row, 'B15003_001'), margin(row, 'B15003_001')),
    com: commuteWorkers !== null && commuteWorkers > 0 && commuteTotal !== null
      ? commuteTotal / commuteWorkers : null,
    comM: independentRatioMoe(commuteTotal, margin(row, 'B08013_001'), commuteWorkers, margin(row, 'B08303_001')),
    nov: ratePercent(noVehicleCount, noVehicleTotal),
    novM: subsetPercentageMoe(noVehicleCount, margin(row, 'B08201_002'), noVehicleTotal, margin(row, 'B08201_001'))
  };
}

function assertSameNumber(actual, expected, label) {
  if (expected === null || expected === undefined) {
    assert.equal(actual, null, label + ': expected unavailable, got ' + actual);
    return;
  }
  assert.equal(typeof actual, 'number', label + ': expected a numeric result, got ' + actual);
  const tolerance = Math.max(1e-8, Math.abs(expected) * 1e-10);
  assert.ok(Math.abs(actual - expected) <= tolerance,
    label + ': expected ' + expected + ', got ' + actual + ' (tolerance ' + tolerance + ')');
}

function verifyParsedRows(rawByZip, parsed, year) {
  let metricChecks = 0;
  for (const [zip, raw] of rawByZip) {
    const expected = deriveDirectly(raw);
    const actual = parsed[zip];
    assert.ok(actual, 'ACS ' + year + ' parser omitted ZCTA ' + zip + '.');
    for (const key of ['pov','povM','inc','incM','pci','pciM','rent','rentM','rb','rbM','ba','baM','com','comM','nov','novM']) {
      assertSameNumber(actual[key], expected[key], 'ACS ' + year + ' ZCTA ' + zip + ' ' + key);
      metricChecks++;
    }
  }
  return metricChecks;
}

function expectedComparison(earlier, later, metric) {
  const isDollars = metric.kind === 'dollars';
  const a0 = earlier ? earlier[metric.key] : null;
  const b = later ? later[metric.key] : null;
  const aMoe0 = earlier ? earlier[metric.moe] : null;
  const bMoe = later ? later[metric.moe] : null;
  const a = a0 === null || a0 === undefined ? null : isDollars ? a0 * CPI.factor : a0;
  const aMoe = aMoe0 === null || aMoe0 === undefined ? null : isDollars ? aMoe0 * CPI.factor : aMoe0;
  const output = {
    earlier:a, earlierMoe:aMoe, later:b ?? null, laterMoe:bMoe ?? null,
    change:null, changeMoe:null, percentChange:null, significant:null, status:''
  };
  if (!earlier || !later) {
    output.status = 'geography-not-returned-in-both-periods';
    return output;
  }
  if (a === null || b === null || b === undefined) {
    output.status = 'estimate-unavailable';
    return output;
  }
  output.change = b - a;
  if (aMoe !== null && aMoe !== undefined && bMoe !== null && bMoe !== undefined) {
    output.changeMoe = Math.sqrt(aMoe * aMoe + bMoe * bMoe);
    output.significant = Math.abs(output.change) > output.changeMoe;
    output.status = output.significant
      ? 'statistically-different-at-90-percent'
      : 'not-statistically-different-at-90-percent';
  } else {
    output.status = 'uncertainty-unavailable';
  }
  if (isDollars && a !== 0) output.percentChange = output.change / Math.abs(a) * 100;
  return output;
}

function verifyComparisons(rawEarlier, rawLater, parsedEarlier, parsedLater) {
  const actualAll = comparePeriods(parsedEarlier, parsedLater);
  const geographies = new Set([...rawEarlier.keys(), ...rawLater.keys()]);
  let checks = 0;
  for (const zip of geographies) {
    const earlierRaw = rawEarlier.get(zip);
    const laterRaw = rawLater.get(zip);
    const earlier = earlierRaw ? deriveDirectly(earlierRaw) : null;
    const later = laterRaw ? deriveDirectly(laterRaw) : null;
    assert.ok(actualAll[zip], 'Comparison builder omitted ZCTA ' + zip + '.');
    for (const metric of METRICS) {
      const expected = expectedComparison(earlier, later, metric);
      const actual = actualAll[zip].metrics[metric.key];
      for (const field of ['earlier','earlierMoe','later','laterMoe','change','changeMoe','percentChange']) {
        assertSameNumber(actual[field], expected[field], 'ZCTA ' + zip + ' ' + metric.key + ' ' + field);
        checks++;
      }
      assert.equal(actual.significant, expected.significant, 'ZCTA ' + zip + ' ' + metric.key + ' significance flag');
      assert.equal(actual.status, expected.status, 'ZCTA ' + zip + ' ' + metric.key + ' status');
      checks += 2;
    }
  }
  return { geographies:geographies.size, checks };
}

async function main() {
  const scope = ALL_ZCTAS ? 'all returned U.S. ZCTAs' : SAMPLE_ZCTAS.length + ' state-qualified representative ZCTAs';
  console.log('Starting read-only ACS source verification for ' + scope + '.');
  for (const year of YEARS) await verifyTableMetadata(year);

  const raw = {};
  const parsed = {};
  for (const year of YEARS) {
    console.log('Fetching raw ACS ' + year + ' source values...');
    raw[year] = await fetchPeriod(year);
    parsed[year] = parsePeriod(raw[year]);
    const checked = verifyParsedRows(raw[year], parsed[year], year);
    console.log('ACS ' + year + ': independently verified ' + checked + ' estimate/MOE fields across ' + raw[year].size + ' ZCTAs.');
  }

  const result = verifyComparisons(raw[2019], raw[2024], parsed[2019], parsed[2024]);
  console.log('Comparison check: ' + result.checks + ' result fields verified across ' + result.geographies + ' ZCTAs.');
  console.log('PASS: all 8 comparison measures agree with independent calculations from Census API source values.');
  console.log('No files were written and no data were committed or deployed.');
}

main().catch(error => {
  console.error('ACS source verification failed:', error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
