// Refreshes data/zips.json from the Census Bureau API (American Community Survey 5-year, ZIP Code Tabulation Areas).
//
//   node scripts/refresh-census.mjs --dry      show what would change, write nothing
//   node scripts/refresh-census.mjs            write changes if none look suspicious
//   node scripts/refresh-census.mjs --accept   write changes even if some look suspicious
//   node scripts/refresh-census.mjs --trend    add the earlier-period poverty rate (2015 to 2019) for the "over time" panel; add --dry to preview
//
// Needs the environment variable CENSUS_API_KEY. Never put the key in a file in this project.
//
// Which year: the script asks the Census API for the newest five-year release it has, starting from last
// calendar year, and uses it if it is newer than the year in data/zips.json. It never moves backward.
// The Census usually publishes a new five-year release in December or January. To force a year, set ACS_YEAR,
// for example ACS_YEAR=2024.
//
// NOT YET TESTED AGAINST THE LIVE API. The tests in tests/ use made-up responses. Run it with --dry
// on your own computer first and compare the printed table with the numbers on the page.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// The year named in data/zips.json, for example "ACS 2024 5-year estimates" gives 2024.
export function fileYear(data) {
  const m = /ACS (\d{4}) 5-year/.exec(data && data.vintage || '');
  return m ? Number(m[1]) : null;
}

// Finds the newest ACS five-year release the API has, from last calendar year back to (but not below) the file's year.
// exists(year) answers true or false. Returns the year to use.
export async function latestYear(current, exists, now = new Date()) {
  for (let y = now.getUTCFullYear() - 1; y > current; y--) {
    if (await exists(y)) return y;
  }
  return current;
}

// Asks the API for one tiny figure from that year's release. A missing release answers with an error page.
async function releaseExists(year, key) {
  const params = new URLSearchParams({ get: 'NAME', for: 'us:1' });
  if (key) params.set('key', key);
  const res = await fetch(`https://api.census.gov/data/${year}/acs/acs5?${params}`, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) return false;
  try { JSON.parse(await res.text()); return true; } catch { return false; }
}

// Census table codes. E = estimate, M = margin of error (90% confidence).
//   B01003 total population          B01002 median age
//   B19013 median household income   B19301 per capita income
//   B17001 poverty status (001 = people for whom poverty is determined, 002 = below poverty)
//   B15003 education, adults 25+ (001 = total, 022 to 025 = bachelor's, master's, professional, doctorate)
//   B25064 median gross rent         B25070 rent as a share of income (001 = renter households,
//                                           007 to 010 = 30% or more, 011 = not computed)
//   B08013 total minutes of travel to work, B08303 workers who do not work at home (for the average commute)
//   B08201 households by vehicles (001 = total, 002 = no vehicle)
//   B20002 median earnings, people 16+ who had earnings
export const VARS = ['B01003_001', 'B01002_001', 'B19013_001', 'B19301_001', 'B17001_001', 'B17001_002',
  'B15003_001', 'B15003_022', 'B15003_023', 'B15003_024', 'B15003_025',
  'B25064_001', 'B25070_001', 'B25070_007', 'B25070_008', 'B25070_009', 'B25070_010', 'B25070_011',
  'B08013_001', 'B08303_001', 'B08201_001', 'B08201_002', 'B20002_001'];

// Thresholds that make the job stop and ask you to look.
export const LIMITS = { povertyPoints: 3, populationShare: 0.25, incomeShare: 0.25 };

const num = v => {
  const n = Number(v);
  // The Census uses large negative numbers such as -666666666 and -333333333 for "not available".
  return v === null || v === undefined || v === '' || !Number.isFinite(n) || n < -100000 ? null : n;
};
const r1 = v => (v === null ? null : Math.round(v * 10) / 10);
const r0 = v => (v === null ? null : Math.round(v));

// ACS 90% confidence limits use 1.645 standard errors.
export const ACS_90_Z = 1.645;

function isNonNegativeFinite(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

// Add MOEs for mutually exclusive components using root-sum-square.
// Return null rather than a misleading number for empty or invalid input.
export function moeSum(list) {
  if (!Array.isArray(list) || list.length === 0 || !list.every(isNonNegativeFinite)) return null;
  const result = Math.sqrt(list.reduce((total, moe) => total + moe * moe, 0));
  return Number.isFinite(result) ? result : null;
}

// Compute a percentage from a numerator and its matching denominator.
// The caller is responsible for selecting compatible ACS universes.
export function ratePercent(numerator, denominator) {
  if (!isNonNegativeFinite(numerator) || !isNonNegativeFinite(denominator) || denominator === 0) return null;
  const result = 100 * numerator / denominator;
  return Number.isFinite(result) ? result : null;
}

// Convert an ACS 90% margin of error to its standard error.
export function standardErrorFromMoe(moe) {
  return isNonNegativeFinite(moe) ? moe / ACS_90_Z : null;
}

// Return the unbounded 90% interval. For bounded measures such as percentages,
// callers should explain or appropriately present any interval beyond the scale.
export function confidenceInterval90(estimate, moe) {
  if (typeof estimate !== 'number' || !Number.isFinite(estimate) || !isNonNegativeFinite(moe)) return null;
  return { lower: estimate - moe, upper: estimate + moe };
}

// CV is SE divided by the absolute estimate. It is undefined for a zero estimate.
export function coefficientOfVariation(estimate, moe) {
  if (typeof estimate !== 'number' || !Number.isFinite(estimate) || estimate === 0) return null;
  const se = standardErrorFromMoe(moe);
  return se === null ? null : se / Math.abs(estimate);
}

// Census ratio approximation for numerator/denominator measures that are not
// treated as a subset proportion (for example, aggregate commute minutes / workers).
export function moeIndependentRatio(numerator, numeratorMoe, denominator, denominatorMoe) {
  if (
    !isNonNegativeFinite(numerator) ||
    !isNonNegativeFinite(numeratorMoe) ||
    !isNonNegativeFinite(denominator) ||
    !isNonNegativeFinite(denominatorMoe) ||
    denominator === 0
  ) return null;
  const ratio = numerator / denominator;
  const result = Math.sqrt(numeratorMoe ** 2 + ratio ** 2 * denominatorMoe ** 2) / denominator;
  return Number.isFinite(result) ? result : null;
}

// Margin of error for a proportion where the numerator is a component of the
// denominator. Returns a share (0–1), not percentage points. When the difference
// radicand is negative, use the Census handbook's conservative sum alternative.
export function moeProportion(numerator, numeratorMoe, denominator, denominatorMoe) {
  if (
    !isNonNegativeFinite(numerator) ||
    !isNonNegativeFinite(numeratorMoe) ||
    !isNonNegativeFinite(denominator) ||
    !isNonNegativeFinite(denominatorMoe) ||
    denominator === 0
  ) return null;
  const proportion = numerator / denominator;
  let radicand = numeratorMoe ** 2 - proportion ** 2 * denominatorMoe ** 2;
  if (radicand < 0) radicand = numeratorMoe ** 2 + proportion ** 2 * denominatorMoe ** 2;
  const result = Math.sqrt(radicand) / denominator;
  return Number.isFinite(result) ? result : null;
}

export function apiUrl(zips, key, year, vars = VARS) {
  const get = ['NAME', ...vars.flatMap(v => [v + 'E', v + 'M'])].join(',');
  const params = new URLSearchParams({ get, for: 'zip code tabulation area:' + zips.join(',') });
  if (key) params.set('key', key);
  return `https://api.census.gov/data/${year}/acs/acs5?${params}`;
}

// Earlier five-year period for the "over time" panel. 2019 means 2015 to 2019, which does not overlap 2020 to 2024
// or any later period.
export const TREND_YEAR = process.env.TREND_YEAR || '2019';
export const trendPeriod = year => `${Number(year) - 4} to ${year}`;
export function applyTrend(oldZips, trendFresh, year = TREND_YEAR) {
  return oldZips.map(old => {
    const t = trendFresh[old.z];
    if (!t || t.pov == null || t.povM == null) return old;
    return { ...old, trend: { period: trendPeriod(year), pov: t.pov, povM: t.povM } };
  });
}

// rows: the Census JSON, first row is the header.
export function parseRows(rows, { round = true } = {}) {
  const outR1 = round ? r1 : v => v;
  const outR0 = round ? r0 : v => v;
  const [header, ...data] = rows;
  const out = {};
  for (const row of data) {
    const o = Object.fromEntries(header.map((h, i) => [h, row[i]]));
    const z = o['zip code tabulation area'];
    const e = v => num(o[v + 'E']);
    const m = v => num(o[v + 'M']);
    const povDen = e('B17001_001'), povNum = e('B17001_002');
    const eduDen = e('B15003_001');
    const eduKeys = ['B15003_022', 'B15003_023', 'B15003_024', 'B15003_025'];
    const eduNum = eduKeys.every(k => e(k) !== null) ? eduKeys.reduce((t, k) => t + e(k), 0) : null;
    const eduNumM = eduKeys.every(k => m(k) !== null) ? moeSum(eduKeys.map(m)) : null;
    // Share of renter households paying 30% or more of income on rent, out of those where it can be computed.
    const rbKeys = ['B25070_007', 'B25070_008', 'B25070_009', 'B25070_010'];
    const rbNum = rbKeys.every(k => e(k) !== null) ? rbKeys.reduce((t, k) => t + e(k), 0) : null;
    const rbNumM = rbKeys.every(k => m(k) !== null) ? moeSum(rbKeys.map(m)) : null;
    const rbDenKeys = ['B25070_002', 'B25070_003', 'B25070_004', 'B25070_005', 'B25070_006', 'B25070_007', 'B25070_008', 'B25070_009', 'B25070_010'];
    // The comparison download requests all categories and sums the mutually exclusive groups.
    // The regular refresh requests only the rent-burden numerator groups, so retain its
    // established denominator (total less "not computed") when those extra groups are absent.
    const hasAllRbCategories = rbDenKeys.every(k => e(k) !== null);
    const rbDen = hasAllRbCategories
      ? rbDenKeys.reduce((t, k) => t + e(k), 0)
      : e('B25070_001') !== null && e('B25070_011') !== null
        ? e('B25070_001') - e('B25070_011')
        : null;
    const rbDenM = hasAllRbCategories && rbDenKeys.every(k => m(k) !== null)
      ? moeSum(rbDenKeys.map(m))
      : m('B25070_001') !== null && m('B25070_011') !== null
        ? moeSum([m('B25070_001'), m('B25070_011')])
        : null;
    const hasRbEstimate = rbDen > 0 && rbNum !== null;
    const hasRbMoe = hasRbEstimate && rbNumM !== null && rbDenM !== null;
    // Average commute in minutes: total minutes over workers who travel (Census ratio formula for the margin).
    const agg = e('B08013_001'), wk = e('B08303_001');
    const hasComEstimate = wk > 0 && agg !== null;
    const hasComMoe = hasComEstimate && m('B08013_001') !== null && m('B08303_001') !== null;
    const com = hasComEstimate ? agg / wk : null;
    const hh = e('B08201_001'), nov = e('B08201_002');
    const hasNovEstimate = hh > 0 && nov !== null;
    const hasNovMoe = hasNovEstimate && m('B08201_001') !== null && m('B08201_002') !== null;
    const hasPovEstimate = povDen > 0 && povNum !== null;
    const hasPovMoe = hasPovEstimate && m('B17001_002') !== null && m('B17001_001') !== null;
    const hasEduEstimate = eduDen > 0 && eduNum !== null;
    const hasEduMoe = hasEduEstimate && eduNumM !== null && m('B15003_001') !== null;
    out[z] = {
      pop: outR0(e('B01003_001')),
      age: outR1(e('B01002_001')), ageM: outR1(m('B01002_001')),
      inc: outR0(e('B19013_001')), incM: outR0(m('B19013_001')),
      pci: outR0(e('B19301_001')), pciM: outR0(m('B19301_001')),
      pov: hasPovEstimate ? outR1(ratePercent(povNum, povDen)) : null,
      povM: hasPovMoe ? outR1(100 * moeProportion(povNum, m('B17001_002'), povDen, m('B17001_001'))) : null,
      povN: outR0(povNum), povNM: outR0(m('B17001_002')),
      ba: hasEduEstimate ? outR1(ratePercent(eduNum, eduDen)) : null,
      baM: hasEduMoe ? outR1(100 * moeProportion(eduNum, eduNumM, eduDen, m('B15003_001'))) : null,
      rent: outR0(e('B25064_001')), rentM: outR0(m('B25064_001')),
      rb: hasRbEstimate ? outR1(ratePercent(rbNum, rbDen)) : null,
      rbM: hasRbMoe ? outR1(100 * moeProportion(rbNum, rbNumM, rbDen, rbDenM)) : null,
      com: hasComEstimate ? outR1(com) : null,
      comM: hasComMoe ? outR1(moeIndependentRatio(agg, m('B08013_001'), wk, m('B08303_001'))) : null,
      nov: hasNovEstimate ? outR1(ratePercent(nov, hh)) : null,
      novM: hasNovMoe ? outR1(100 * moeProportion(nov, m('B08201_002'), hh, m('B08201_001'))) : null,
      earn: outR0(e('B20002_001')), earnM: outR0(m('B20002_001'))
    };
  }
  return out;
}

const FIELDS = ['pop', 'age', 'ageM', 'inc', 'incM', 'pci', 'pciM', 'pov', 'povM', 'povN', 'povNM', 'ba', 'baM',
  'rent', 'rentM', 'rb', 'rbM', 'com', 'comM', 'nov', 'novM', 'earn', 'earnM'];

// Compares new values with the file. Returns the changes and a list of "suspicious" ones.
export function compare(oldZips, fresh) {
  const changes = [], suspicious = [], missing = [];
  for (const old of oldZips) {
    const n = fresh[old.z];
    if (!n) { missing.push(old.z); continue; }
    const diffs = FIELDS.filter(f => n[f] !== undefined && n[f] !== old[f]);
    if (diffs.length) changes.push({ z: old.z, place: old.place, diffs: diffs.map(f => ({ f, from: old[f], to: n[f] })) });
    const bad = [];
    if (old.pov != null && n.pov != null && Math.abs(n.pov - old.pov) > LIMITS.povertyPoints) bad.push(`poverty rate ${old.pov}% to ${n.pov}%`);
    if (old.pop && n.pop != null && Math.abs(n.pop - old.pop) / old.pop > LIMITS.populationShare) bad.push(`population ${old.pop} to ${n.pop}`);
    if (old.inc && n.inc != null && Math.abs(n.inc - old.inc) / old.inc > LIMITS.incomeShare) bad.push(`median income ${old.inc} to ${n.inc}`);
    if (n.pop === null || n.pov === null || n.inc === null) bad.push('a main figure came back empty');
    if (bad.length) suspicious.push({ z: old.z, place: old.place, reasons: bad });
  }
  return { changes, suspicious, missing };
}

export function applyChanges(oldZips, fresh) {
  return oldZips.map(old => {
    const n = fresh[old.z];
    if (!n) return old;
    const next = { ...old };
    for (const f of FIELDS) {
      // Keep what we already have when the API returns nothing for a field.
      if (n[f] !== null && n[f] !== undefined) next[f] = n[f];
    }
    return next;
  });
}

async function fetchJson(url, tries = 3) {
  let last;
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
      return JSON.parse(text);
    } catch (e) {
      last = e;
      if (i < tries) await new Promise(r => setTimeout(r, 1500 * i));
    }
  }
  throw last;
}

function show({ changes, suspicious, missing }) {
  console.log(`\nChanged ZIP codes: ${changes.length}`);
  for (const c of changes) console.log(`  ${c.z} ${c.place}: ` + c.diffs.map(d => `${d.f} ${d.from} -> ${d.to}`).join(', '));
  if (missing.length) console.log(`\nNot returned by the Census API: ${missing.join(', ')}`);
  if (suspicious.length) {
    console.log('\nLarge shifts to check:');
    for (const s of suspicious) console.log(`  ${s.z} ${s.place}: ${s.reasons.join('; ')}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry'), accept = args.includes('--accept');
  const key = process.env.CENSUS_API_KEY;
  if (!key) {
    console.error('CENSUS_API_KEY is not set. Request a free key from the Census Bureau and store it as a secret. See README.md.');
    process.exit(1);
  }
  const file = join(root, 'data', 'zips.json');
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const zips = data.zips.map(z => z.z);
  const current = fileYear(data);
  if (!current) { console.error('data/zips.json needs a "vintage" line such as "ACS 2024 5-year estimates".'); process.exit(1); }
  if (args.includes('--trend')) {
    if (current - Number(TREND_YEAR) < 5) {
      console.error(`The earlier period (${trendPeriod(TREND_YEAR)}) overlaps the current one (${trendPeriod(current)}). Pick a TREND_YEAR at least five years earlier.`);
      process.exit(1);
    }
    // Adds the earlier-period poverty rate to each ZIP. ZIP code areas are redrawn after each census, so check the boundaries before quoting a trend.
    const trendRows = await fetchJson(apiUrl(zips, key, TREND_YEAR, ['B17001_001', 'B17001_002']));
    const withTrend = applyTrend(data.zips, parseRows(trendRows));
    const added = withTrend.filter(z => z.trend).length;
    console.log(`Earlier-period poverty rate (${trendPeriod(TREND_YEAR)}) found for ${added} of ${zips.length} ZIP codes.`);
    if (dry) { console.log('Dry run: nothing written.'); return; }
    data.zips = withTrend;
    writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
    console.log('Wrote data/zips.json.');
    return;
  }
  const YEAR = process.env.ACS_YEAR ? Number(process.env.ACS_YEAR) : await latestYear(current, y => releaseExists(y, key));
  const newYear = YEAR !== current;
  console.log(newYear
    ? `A newer Census release is out: ACS ${YEAR} 5-year (${trendPeriod(YEAR)}). The page now shows ACS ${current} 5-year (${trendPeriod(current)}).`
    : `Using ACS ${YEAR} 5-year estimates (${trendPeriod(YEAR)}).`);
  const rows = await fetchJson(apiUrl(zips, key, YEAR));
  const fresh = parseRows(rows);
  const result = compare(data.zips, fresh);
  show(result);
  if (result.missing.length) { console.error('\nSome ZIP codes were not returned. Nothing was written.'); process.exit(1); }
  if (result.suspicious.length && !accept) {
    console.error('\nStopping because some numbers moved a lot. Look at the list above. If the new numbers are right, run again with --accept (or tick "accept changes" when you run the workflow).');
    process.exit(1);
  }
  if (dry) { console.log('\nDry run: nothing written.'); return; }
  if (!result.changes.length && !newYear) { console.log('\nNo changes. Nothing written.'); return; }
  data.zips = applyChanges(data.zips, fresh);
  data.vintage = `ACS ${YEAR} 5-year estimates`;
  data.source = `Values from the Census Bureau API (ACS ${YEAR} 5-year), refreshed ${new Date().toISOString().slice(0, 10)}.`;
  writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
  console.log('\nWrote data/zips.json.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error('Refresh failed:', e.message); process.exit(1); });
}
