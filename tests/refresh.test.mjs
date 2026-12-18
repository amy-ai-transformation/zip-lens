import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { moeProportion, moeSum, parseRows, compare, applyChanges, apiUrl, applyTrend, trendPeriod, fileYear, latestYear } from '../scripts/refresh-census.mjs';
import { buildPage, safeJson, acsYear, fillYears, censusRefreshed, dataRefreshed } from '../scripts/build-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8'));

// Builds a fake Census response for one ZIP code.
function fakeRows(z, over = {}) {
  const base = {
    NAME: 'ZCTA5 ' + z,
    B01003_001E: 10000, B01003_001M: 400, B01002_001E: 35.5, B01002_001M: 1.2,
    B19013_001E: 40000, B19013_001M: 3000, B19301_001E: 20000, B19301_001M: 1500,
    B17001_001E: 9000, B17001_001M: 380, B17001_002E: 2700, B17001_002M: 400,
    B15003_001E: 6000, B15003_001M: 300, B15003_022E: 600, B15003_022M: 90, B15003_023E: 300, B15003_023M: 70,
    B15003_024E: 60, B15003_024M: 30, B15003_025E: 40, B15003_025M: 25, ...over
  };
  const header = [...Object.keys(base), 'zip code tabulation area'];
  return [header, [...Object.values(base).map(String), z]];
}

test('margin of error for a proportion follows the Census handbook example', () => {
  assert.ok(Math.abs(moeProportion(100, 20, 1000, 50) - 0.01936) < 0.0001);
});

test('margin of error for a sum is the root of the sum of squares', () => {
  assert.equal(moeSum([3, 4]), 5);
});

test('parseRows computes rates and margins', () => {
  const r = parseRows(fakeRows('32304'))['32304'];
  assert.equal(r.pop, 10000);
  assert.equal(r.pov, 30);
  assert.equal(r.povN, 2700);
  assert.equal(r.ba, 16.7);
  assert.ok(r.povM > 0 && r.povM < 10);
  assert.ok(r.baM > 0 && r.baM < 10);
});

test('parseRows computes rent burden, average commute, no-car share and earnings', () => {
  const r = parseRows(fakeRows('32304', {
    B25064_001E: 1100, B25064_001M: 40, B25070_001E: 1000, B25070_001M: 60, B25070_007E: 100, B25070_007M: 20, B25070_008E: 100, B25070_008M: 20,
    B25070_009E: 100, B25070_009M: 20, B25070_010E: 200, B25070_010M: 30, B25070_011E: 0, B25070_011M: 10,
    B08013_001E: 120000, B08013_001M: 6000, B08303_001E: 5000, B08303_001M: 200, B08201_001E: 4000, B08201_001M: 100, B08201_002E: 400, B08201_002M: 60,
    B20002_001E: 30000, B20002_001M: 1500
  }))['32304'];
  assert.equal(r.rent, 1100);
  assert.equal(r.rb, 50);
  assert.equal(r.com, 24);
  assert.ok(r.comM > 0 && r.comM < 3);
  assert.equal(r.nov, 10);
  assert.equal(r.earn, 30000);
  // Missing pieces give null, not a wrong number.
  assert.equal(parseRows(fakeRows('32305'))['32305'].rb, null);
});

test('parseRows turns Census "not available" codes into null', () => {
  const r = parseRows(fakeRows('94027', { B19013_001E: 250001, B19013_001M: -333333333 }))['94027'];
  assert.equal(r.inc, 250001);
  assert.equal(r.incM, null);
});

test('parseRows gives null, not NaN, when the poverty universe is zero', () => {
  const r = parseRows(fakeRows('99999', { B17001_001E: 0, B17001_002E: 0 }))['99999'];
  assert.equal(r.pov, null);
});

test('compare flags a large poverty shift and a missing ZIP', () => {
  const old = [{ z: '32304', place: 'Tallahassee, FL', pop: 10000, inc: 40000, pov: 20 }, { z: '11111', place: 'X', pop: 1, inc: 1, pov: 1 }];
  const fresh = parseRows(fakeRows('32304'));
  const res = compare(old, fresh);
  assert.equal(res.suspicious.length, 1);
  assert.match(res.suspicious[0].reasons[0], /poverty rate/);
  assert.deepEqual(res.missing, ['11111']);
});

test('compare is quiet when numbers barely move', () => {
  const old = [{ z: '32304', place: 'T', pop: 10000, inc: 40000, pov: 29, povN: 2700 }];
  const res = compare(old, parseRows(fakeRows('32304')));
  assert.equal(res.suspicious.length, 0);
});

test('applyChanges keeps existing values when the API returns null', () => {
  const old = [{ z: '94027', place: 'A', incM: 123, note: 'keep me' }];
  const next = applyChanges(old, { 94027: { incM: null, inc: 250001 } });
  assert.equal(next[0].incM, 123);
  assert.equal(next[0].inc, 250001);
  assert.equal(next[0].note, 'keep me');
});

test('apiUrl lists every ZIP and stays under 50 variables', () => {
  const url = new URL(apiUrl(['32304', '32305'], 'KEY', 2024));
  assert.match(url.pathname, /^\/data\/2024\/acs\/acs5$/);
  assert.match(url.searchParams.get('for'), /32304,32305$/);
  assert.ok(url.searchParams.get('get').split(',').length <= 50);
});

test('the data file holds 18 ZIP codes, one Tallahassee sample, and the five pilot cities', () => {
  assert.equal(data.zips.length, 18);
  assert.equal(new Set(data.zips.map(z => z.z)).size, 18);
  assert.deepEqual(data.zips.filter(z => z.place === 'Tallahassee, FL').map(z => z.z), ['32304']);
  assert.equal(data.zips.filter(z => z.pilot).length, 5); // One pilot ZIP represents each of the five pilot cities.
  assert.equal(new Set(data.zips.filter(z => z.pilot).map(z => z.place.split(',')[0])).size, 5);
});

test('buildPage fills both placeholders and escapes script-closing text', () => {
  const html = buildPage('<script>const Z = __ZIPS__; const MAP = __MAPDATA__; const STATES = __STATES__; const ES = __ES__; const SITE = __SITE__;</script>', { zips: [{ z: '1', note: '</script>' }] }, { a: 1 }, { feedbackUrl: '' }, { states: {}, fpl: {} }, { 'a': '</script>' });
  assert.ok(!html.includes('__ZIPS__') && !html.includes('__MAPDATA__') && !html.includes('__STATES__') && !html.includes('__ES__') && !html.includes('__SITE__'));
  assert.equal(html.split('</script>').length, 2);
  assert.equal(safeJson({ n: '<' }), '{"n":"\\u003c"}');
});

test('trend: parseRows works with only the poverty columns', () => {
  const header = ['NAME', 'B17001_001E', 'B17001_001M', 'B17001_002E', 'B17001_002M', 'zip code tabulation area'];
  const rows = [header, ['ZCTA5 32304', '9000', '380', '2700', '400', '32304']];
  const t = parseRows(rows)['32304'];
  assert.equal(t.pov, 30);
  assert.ok(t.povM > 0);
  assert.equal(t.pop, null);
});

test('trend: applyTrend labels the period and skips ZIPs with no data', () => {
  assert.equal(trendPeriod('2019'), '2015 to 2019');
  const out = applyTrend([{ z: '1' }, { z: '2' }], { 1: { pov: 20, povM: 3 }, 2: { pov: null, povM: null } }, '2019');
  assert.deepEqual(out[0].trend, { period: '2015 to 2019', pov: 20, povM: 3 });
  assert.equal(out[1].trend, undefined);
});

test('year: the data file names its survey year', () => {
  assert.equal(fileYear(data), acsYear(data));
  assert.ok(fileYear(data) >= 2024);
  assert.equal(fileYear({ vintage: 'ACS 2025 5-year estimates' }), 2025);
  assert.equal(fileYear({}), null);
});

test('year: the refresh moves to the newest release and never backward', async () => {
  const now = new Date('2026-12-15T00:00:00Z');
  const asked = [];
  const has = years => async y => { asked.push(y); return years.includes(y); };
  assert.equal(await latestYear(2024, has([2024, 2025]), now), 2025);
  assert.equal(await latestYear(2024, has([2024]), now), 2024);
  asked.length = 0;
  assert.equal(await latestYear(2025, has([2024, 2025]), now), 2025);
  assert.deepEqual(asked, []); // already on last year's release: nothing newer to ask about
  assert.equal(await latestYear(2024, has([2024, 2025, 2026]), new Date('2028-01-10T00:00:00Z')), 2026);
});

test('year: the page text follows the data year', () => {
  const tpl = 'ACS __ACS_YEAR__ 5-year, averages __ACS_PERIOD__.';
  assert.equal(fillYears(tpl, { vintage: 'ACS 2024 5-year estimates' }), 'ACS 2024 5-year, averages 2020 to 2024.');
  assert.equal(fillYears(tpl, { vintage: 'ACS 2025 5-year estimates' }), 'ACS 2025 5-year, averages 2021 to 2025.');
  assert.throws(() => fillYears(tpl, {}), /vintage/);
});

test('date: the page clearly distinguishes the full data refresh date from source release years', () => {
  assert.equal(dataRefreshed({ refreshed: '2026-12-10' }), 'December 10, 2026');
  assert.equal(dataRefreshed({ refreshed: '2027-01-02' }), 'January 2, 2027');
  assert.equal(dataRefreshed({ refreshed: 'not-a-date' }), null);
  assert.equal(fillYears('Data last refreshed __DATA_REFRESHED__', {}, { refreshed: '2026-12-10' }), 'Data last refreshed December 10, 2026');
  assert.throws(() => fillYears('Data last refreshed __DATA_REFRESHED__', {}, {}), /refreshed/);
  assert.equal(censusRefreshed({ source: 'Values from the Census Bureau API (ACS 2024 5-year), refreshed 2026-12-10.' }), '2026-12-10');
  assert.equal(censusRefreshed({}), null);
  assert.equal(fillYears('updated __CENSUS_REFRESHED__', { source: 'refreshed 2027-01-01.' }), 'updated 2027-01-01');
  assert.throws(() => fillYears('updated __CENSUS_REFRESHED__', {}), /refreshed/);
  const tpl = readFileSync(join(root, 'src', 'index.template.html'), 'utf8');
  assert.ok(tpl.includes('__CENSUS_REFRESHED__'));
  assert.ok(tpl.includes('__DATA_REFRESHED__'));
  assert.match(tpl, /CDC PLACES · 2025 data release/);
  assert.match(tpl, /release year identifies when a source dataset was published/);
  assert.doesNotMatch(tpl, /read from Census Reporter|via Census Reporter|as shown on <a[^>]*>Census Reporter|5-yr, Census Reporter/);
  const built = buildPage(tpl, { ...data, source: 'Values from the Census Bureau API (ACS 2024 5-year), refreshed 2027-02-01.' }, {}, {});
  assert.ok(!built.includes('__CENSUS_REFRESHED__') && built.includes('2027-02-01'));
  assert.ok(!built.includes('__DATA_REFRESHED__') && built.includes(dataRefreshed(data)));
});

test('year: the template has no hard-coded Census survey year', () => {
  const tpl = readFileSync(join(root, 'src', 'index.template.html'), 'utf8');
  assert.ok(tpl.includes('__ACS_YEAR__') && tpl.includes('__ACS_PERIOD__'));
  assert.doesNotMatch(tpl, /ACS 20\d\d 5-y|American Community Survey (\(20\d\d|20\d\d 5-year)|Census ACS 20\d\d to 20\d\d|\) in 20\d\d to 20\d\d\./);
  const built = buildPage(tpl, { ...data, vintage: 'ACS 2025 5-year estimates' }, {}, {});
  assert.ok(!built.includes('__ACS_'));
  assert.ok(built.includes('Census ACS 2025 5-year') && built.includes('averages 2021 to 2025'));
});

test('workflow: the refresh step skips, and does not fail, when there is no Census key', () => {
  const yml = readFileSync(join(root, '.github', 'workflows', 'refresh-and-publish.yml'), 'utf8');
  const step = yml.split('- name: ').find(s => s.startsWith('Refresh Census data'));
  assert.match(step, /if \[ -z "\$CENSUS_API_KEY" \]; then[\s\S]*exit 0[\s\S]*fi[\s\S]*node scripts\/refresh-census\.mjs/);
});
