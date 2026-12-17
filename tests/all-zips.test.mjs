import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import vm from 'node:vm';
import {
  FIELDS, mapPoint, parseDelimited, cleanPlace, largestOverlap, labels, parseCi, parsePlaces, combine, shard, unzipFirstText, check
} from '../scripts/refresh-all-zips.mjs';
import { buildPage } from '../scripts/build-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('all ZIPs: the map point matches the dots already on the map', () => {
  const map = JSON.parse(readFileSync(join(root, 'data', 'map.json'), 'utf8'));
  // The Bronx (10451) and Tallahassee (32304), from the Census Gazetteer.
  const bronx = mapPoint(-73.9236, 40.8203), tlh = mapPoint(-84.2945, 30.4427);
  assert.ok(Math.abs(bronx[0] - map.pts['10451'][0]) < 3 && Math.abs(bronx[1] - map.pts['10451'][1]) < 3);
  assert.ok(Math.abs(tlh[0] - map.pts['32304'][0]) < 3 && Math.abs(tlh[1] - map.pts['32304'][1]) < 3);
  assert.deepEqual(mapPoint(-66.1, 18.4), [null, null]); // Puerto Rico is off this map
});

test('all ZIPs: town names lose their legal type', () => {
  assert.equal(cleanPlace('Tallahassee city'), 'Tallahassee');
  assert.equal(cleanPlace('Pine Ridge CDP'), 'Pine Ridge');
  assert.equal(cleanPlace('Nashville-Davidson metropolitan government (balance)'), 'Nashville-Davidson');
  assert.equal(cleanPlace('Juneau city and borough'), 'Juneau');
});

test('all ZIPs: each ZIP area takes the county and town that cover the most land', () => {
  const head = 'OID_ZCTA5_20|GEOID_ZCTA5_20|NAMELSAD_ZCTA5_20|AREALAND_ZCTA5_20|AREAWATER_ZCTA5_20|MTFCC_ZCTA5_20|CLASSFP_ZCTA5_20|FUNCSTAT_ZCTA5_20|OID_COUNTY_20|GEOID_COUNTY_20|NAMELSAD_COUNTY_20|AREALAND_COUNTY_20|AREAWATER_COUNTY_20|MTFCC_COUNTY_20|CLASSFP_COUNTY_20|FUNCSTAT_COUNTY_20|AREALAND_PART|AREAWATER_PART';
  const county = parseDelimited('﻿' + head + '\n' +
    '1|32304|ZCTA5 32304|1000|0|G6350|B5|S|2|12073|Leon County|9|0|G4020|H1|A|900|0\n' +
    '1|32304|ZCTA5 32304|1000|0|G6350|B5|S|3|12129|Wakulla County|9|0|G4020|H1|A|100|0\n' +
    '|||||||| 4|12001|Alachua County|9|0|G4020|H1|A|50|0\n', '|');
  const place = parseDelimited(head.replaceAll('COUNTY', 'PLACE') + '\n' +
    '1|32304|ZCTA5 32304|1000|0|G6350|B5|S|2|1270600|Tallahassee city|9|0|G4110|C1|A|700|0\n' +
    '1|99999|ZCTA5 99999|1000|0|G6350|B5|S|2|0200000|Tiny CDP|9|0|G4110|C1|A|50|0\n', '|');
  const c = largestOverlap(county, 'COUNTY'), p = largestOverlap(place, 'PLACE');
  assert.equal(c['32304'].name, 'Leon County');
  assert.equal(Object.keys(c).length, 1);
  const l = labels({ ...c, 99999: { geoid: '02020', name: 'Anchorage Municipality' } }, p);
  assert.deepEqual(l['32304'], { place: 'Tallahassee, FL', county: 'Leon County, FL', st: 'FL' });
  const ny = labels({ 10451: { geoid: '36005', name: 'Bronx County' } }, { 10451: { name: 'New York city', share: 0.9 } });
  assert.equal(ny['10451'].place, 'Bronx, NY');
  // A town covering under a tenth of the land is not used as the label.
  assert.equal(l['99999'].place, 'Anchorage Municipality, AK');
});

test('all ZIPs: CDC PLACES records are read whatever the field capitals', () => {
  assert.deepEqual(parseCi('( 23.8, 29.1)'), [23.8, 29.1]);
  assert.deepEqual(parseCi(''), [null, null]);
  const h = parsePlaces([
    { zcta5: '32304', mhlth_crudeprev: '26.3', mhlth_crude95ci: '(23.8, 29.1)', depression_crudeprev: '22.7', access2_crudeprev: '16.9' },
    { ZCTA5: '01001', MHLTH_CrudePrev: 15, MHLTH_Crude95CI: '(13.0, 17.0)' }
  ]);
  assert.equal(h['32304'].mh, 26.3);
  assert.equal(h['32304'].mhLo, 23.8);
  assert.equal(h['32304'].uni, 16.9);
  assert.equal(h['32304'].bin, null);
  assert.equal(h['01001'].mhHi, 17);
});

test('all ZIPs: rows follow the field list and split by the first three digits', () => {
  const rows = combine(
    { '32304': { pop: 100, pov: 30, povM: 2 }, '32305': { pop: 50 }, '10451': { pop: 9 } },
    { '32304': { mh: 26.3 } },
    { '32304': { place: 'Tallahassee, FL', county: 'Leon County, FL', st: 'FL' } },
    { '32304': [726.2, 479.8] }
  );
  assert.equal(rows['32304'].length, FIELDS.length);
  assert.equal(rows['32304'][FIELDS.indexOf('place')], 'Tallahassee, FL');
  assert.equal(rows['32304'][FIELDS.indexOf('mh')], 26.3);
  assert.equal(rows['32305'][FIELDS.indexOf('place')], 'ZIP area 32305');
  const files = shard(rows);
  assert.deepEqual(Object.keys(files).sort(), ['104', '323']);
  assert.deepEqual(Object.keys(files['323']), ['32304', '32305']);
});

test('all ZIPs: nothing is written when the download looks short', () => {
  const problems = check({ '32304': ['Tallahassee, FL', 'Leon County, FL'] }, { health: 10, geo: 10, points: 10 });
  assert.ok(problems.some(p => /only 1 ZIP areas/.test(p)));
  assert.ok(problems.some(p => /10451 is missing/.test(p)));
});

test('all ZIPs: the zip reader finds the text file inside', () => {
  const text = 'GEOID\tINTPTLAT\tINTPTLONG\n32304\t30.44\t-84.29\n';
  const data = deflateRawSync(Buffer.from(text)), name = Buffer.from('2020_Gaz_zcta_national.txt');
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(data.length, 18); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(data.length, 20); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(0, 42);
  const cdOffset = 30 + name.length + data.length;
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 10); eocd.writeUInt32LE(46 + name.length, 12); eocd.writeUInt32LE(cdOffset, 16);
  const zip = Buffer.concat([local, name, data, central, name, eocd]);
  assert.equal(unzipFirstText(zip), text);
});

test('all ZIPs: the files on disk, when present, hold every field and the samples', () => {
  const dir = join(root, 'data', 'zcta');
  if (!existsSync(join(dir, 'meta.json'))) return;
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  assert.ok(meta.zips > 30000);
  const files = readdirSync(dir).filter(f => /^\d{3}\.json$/.test(f));
  assert.equal(files.length, meta.files);
  const f = JSON.parse(readFileSync(join(dir, '323.json'), 'utf8'));
  // The page reads fields by name, so files from an older run (with fewer fields) still work.
  for (const k of f.f) assert.ok(FIELDS.includes(k), k);
  for (const k of ['place', 'county', 'pop', 'pov', 'povM', 'mh']) assert.ok(f.f.includes(k), k);
  assert.ok(f.z['32304']);
});

test('all ZIPs: the workflow refreshes every ZIP, skips without a key, and only main publishes', () => {
  const yml = readFileSync(join(root, '.github', 'workflows', 'refresh-and-publish.yml'), 'utf8');
  const step = yml.split('- name: ').find(s => s.startsWith('Refresh every ZIP code'));
  assert.match(step, /if \[ -z "\$CENSUS_API_KEY" \]; then[\s\S]*exit 0[\s\S]*fi[\s\S]*node scripts\/refresh-all-zips\.mjs/);
  assert.match(yml, /git add data\/\n\s+if ! git diff --cached --quiet/);
  assert.match(yml, /deploy:\n\s+needs: build\n(?:\s+#.*\n)*\s+if: .*always\(\).*github\.ref == 'refs\/heads\/main'.*needs\.build\.result == 'success'.*/);
});

// Runs the page script with a tiny stand-in for the browser, then looks up a ZIP outside the sample.
test('all ZIPs: the page looks up a ZIP outside the sample and shows it', async () => {
  const html = buildPage(
    readFileSync(join(root, 'src', 'index.template.html'), 'utf8'),
    JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8')),
    JSON.parse(readFileSync(join(root, 'data', 'map.json'), 'utf8')),
    JSON.parse(readFileSync(join(root, 'data', 'site.json'), 'utf8')),
    undefined, undefined,
    { acs: 'ACS 2024 5-year estimates', refreshed: '2026-12-10', zips: 33000 }
  );
  const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
  const row = ['Springfield, IL', 'Sangamon County, IL', 'IL', 600, 260, 20000, 38.1, 1.1, 45000, 3000, 25000, 1500, 22.5, 3.1, 4400, 600, 30.2, 3.3,
    18, 16, 20, 21, 19, 23, 14, 12, 16, 12, 10, 14, 30, 27, 33, 20, 18, 22];
  const files = { '627': { f: FIELDS, z: { '62702': row } } };
  const els = new Map();
  const el = id => {
    if (!els.has(id)) els.set(id, { id, innerHTML: '', textContent: '', value: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      setAttribute() {}, getAttribute: () => null, removeAttribute() {}, addEventListener() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], focus() {}, select() {}, scrollIntoView() {}, closest: () => null, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) });
    return els.get(id);
  };
  // A select starts on its first option, as in a browser.
  for (const m of html.matchAll(/<select id="([^"]+)">\s*<option(?: value="([^"]*)")?>([^<]*)/g)) el(m[1]).value = m[2] !== undefined ? m[2] : m[3];
  const document = { documentElement: el('html'), body: el('body'), getElementById: el, querySelector: () => el('q'), querySelectorAll: () => [], addEventListener() {}, createElement: () => el('x' + Math.random()), title: '', fonts: { ready: Promise.resolve() } };
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  const ctx = {
    document, console, Math, JSON, Date, Promise, Object, Array, Number, String, RegExp, Map, Set, Error, encodeURIComponent, decodeURIComponent, setTimeout, clearTimeout, parseFloat, parseInt, isFinite,
    location: { hash: '', href: 'https://example.org/zip-lens/', search: '', pathname: '/zip-lens/' }, history: { replaceState() {} }, navigator: { language: 'en-US' },
    localStorage: storage, sessionStorage: storage, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: f => f(), getComputedStyle: () => ({ getPropertyValue: () => '' }),
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, ResizeObserver: class { observe() {} disconnect() {} },
    fetch: async url => { const k = /zcta\/(\d{3})\.json$/.exec(url); const f = k && files[k[1]]; return f ? { ok: true, status: 200, json: async () => f } : { ok: false, status: 404, json: async () => ({}) }; }
  };
  ctx.window = ctx; ctx.self = ctx; ctx.addEventListener = () => {}; ctx.scrollTo = () => {}; ctx.innerWidth = 1200;
  vm.createContext(ctx);
  vm.runInContext(script, ctx);
  vm.runInContext("lookup('62702')", ctx);
  await new Promise(r => setTimeout(r, 20));
  assert.equal(vm.runInContext('sel', ctx), '62702');
  assert.match(el('readout').innerHTML, /62702 &middot; Springfield, IL/);
  assert.match(el('readout').innerHTML, /Sangamon County, IL/);
  assert.match(el('health').innerHTML, /Poor mental health/);
  // Every source behind an any-ZIP readout is linked.
  for (const link of ['census.gov/data/developers/data-sets/acs-5year.html', 'data.census.gov/profile?g=860XX00US62702', 'relationship-files.2020.html', 'gazetteer-files.html']) assert.ok(el('readout').innerHTML.includes(link), link);
  assert.ok(el('health').innerHTML.includes('data.cdc.gov/d/kee5-23sr'));
  // A looked-up ZIP joins the comparisons: the table, the ranked dashboard and the map.
  assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(MINE)', ctx)), ['62702']);
  assert.match(el('tbl').innerHTML, /data-z="62702"/);
  assert.match(el('dboard').innerHTML, /62702, yours/);
  assert.match(el('zipbtns').innerHTML, /data-unmine="62702"/);
  vm.runInContext("removeMine('62702')", ctx);
  assert.doesNotMatch(el('tbl').innerHTML, /data-z="62702"/);
  vm.runInContext("lookup('62799')", ctx);
  await new Promise(r => setTimeout(r, 20));
  assert.match(el('msg').textContent, /62799 does not have a matching Census ZIP Code Tabulation Area \(ZCTA\)/);
  assert.match(el('msg').textContent, /No nearby ZIP code has been substituted/);
});
