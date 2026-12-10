// Builds the "any ZIP code" files in data/zcta/ from four public sources, so the page can look up every
// ZIP Code Tabulation Area (ZCTA) in the country, not just the 20 samples.
//
//   node scripts/refresh-all-zips.mjs          download, check and write data/zcta/
//   node scripts/refresh-all-zips.mjs --dry    download and check, write nothing
//
// Sources (all free and public):
//   1. Census ACS 5-year, every ZCTA in one request. Needs CENSUS_API_KEY. Same figures and year as data/zips.json.
//   2. CDC PLACES, ZCTA data (GIS friendly format). No key. The dataset id is in PLACES_DATASET below.
//   3. Census 2020 relationship files, ZCTA to county and ZCTA to place, for "Town, ST" and the county name.
//   4. Census 2024 Gazetteer, for the point used to draw the map dot.
//
// Output: data/zcta/meta.json, plus one file per first three digits of the ZIP code (data/zcta/323.json holds
// 32301 to 32399). The page downloads only the one small file it needs. The key never leaves the GitHub job.
//
// The 20 sample ZIP codes keep their own, hand-checked entries in data/zips.json. These files add the rest.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { geoAlbersUsa } from 'd3-geo';
import { parseRows, fileYear } from './refresh-census.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'data', 'zcta');

// CDC PLACES publishes a new release each year under a new id. Update this when the next ZCTA release is out,
// or set PLACES_DATASET for one run. 2025 release: https://data.cdc.gov/d/kee5-23sr
export const PLACES_DATASET = process.env.PLACES_DATASET || 'kee5-23sr';
export const PLACES_RELEASE = process.env.PLACES_RELEASE || '2025';
const REL = 'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/';
// The 2020 Gazetteer still used 2010 ZIP areas; 2022 and later use the 2020 areas that the ACS uses.
const GAZ = 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_zcta_national.zip';

// The field order of every row in the output files. The page reads this list from each file.
export const FIELDS = ['place', 'county', 'st', 'x', 'y',
  'pop', 'age', 'ageM', 'inc', 'incM', 'pci', 'pciM', 'pov', 'povM', 'povN', 'povNM', 'ba', 'baM',
  'mh', 'mhLo', 'mhHi', 'dep', 'depLo', 'depHi', 'bin', 'binLo', 'binHi',
  'uni', 'uniLo', 'uniHi', 'dis', 'disLo', 'disHi', 'smk', 'smkLo', 'smkHi'];

// CDC measure codes and the short names the page uses.
export const MEASURES = { mh: 'mhlth', dep: 'depression', bin: 'binge', uni: 'access2', dis: 'disability', smk: 'csmoking' };

// State FIPS codes to postal abbreviations, including DC and Puerto Rico.
export const STATE_FIPS = {
  '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE', '11': 'DC', '12': 'FL',
  '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA', '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME',
  '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH',
  '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
  '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV', '55': 'WI',
  '56': 'WY', '72': 'PR'
};

// The same map projection as data/map.json (us-atlas, 975 by 610). Gives null for Puerto Rico.
const project = geoAlbersUsa().scale(1300).translate([487.5, 305]);
export function mapPoint(lon, lat) {
  const p = Number.isFinite(lon) && Number.isFinite(lat) ? project([lon, lat]) : null;
  return p ? [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10] : [null, null];
}

// Reads a pipe- or tab-delimited text file with a header row into objects.
export function parseDelimited(text, sep) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  const header = lines[0].split(sep).map(h => h.trim());
  return lines.slice(1).map(l => { const c = l.split(sep); return Object.fromEntries(header.map((h, i) => [h, (c[i] || '').trim()])); });
}

// "Tallahassee city" -> "Tallahassee". Census place names end with their legal type.
const PLACE_TYPES = /\s+(city and borough|consolidated government|metropolitan government|unified government|urban county|municipality|comunidad|zona urbana|city|town|village|borough|township|CDP|plantation|corporation)$/i;
export const cleanPlace = name => name.replace(/\s*\(balance\)$/i, '').replace(PLACE_TYPES, '').trim();

// For each ZCTA, the row of a relationship file with the most land in common. Returns { zcta: { name, geoid, share } }.
export function largestOverlap(rows, kind) {
  const best = {};
  for (const r of rows) {
    const z = r.GEOID_ZCTA5_20, g = r['GEOID_' + kind + '_20'];
    if (!z || !g) continue;
    const part = Number(r.AREALAND_PART) || 0, total = Number(r.AREALAND_ZCTA5_20) || 0;
    if (!best[z] || part > best[z].part) best[z] = { geoid: g, name: r['NAMELSAD_' + kind + '_20'], part, share: total ? part / total : 0 };
  }
  return best;
}

// County FIPS codes of the five boroughs.
const NYC_BOROUGHS = { '36005': 'Bronx', '36047': 'Brooklyn', '36061': 'Manhattan', '36081': 'Queens', '36085': 'Staten Island' };

// Turns the county and place overlaps into a label such as "Tallahassee, FL" and "Leon County, FL".
// A ZCTA with no town covering at least a tenth of its land gets its county name instead.
export function labels(counties, places) {
  const out = {};
  for (const [z, c] of Object.entries(counties)) {
    const st = STATE_FIPS[c.geoid.slice(0, 2)] || '';
    const p = places[z];
    const county = c.name + (st ? ', ' + st : '');
    let town = p && p.share >= 0.1 ? cleanPlace(p.name) : null;
    // New York City is one Census place. Name the borough instead, as people there do.
    if (town === 'New York' && NYC_BOROUGHS[c.geoid]) town = NYC_BOROUGHS[c.geoid];
    const place = town ? town + (st ? ', ' + st : '') : county;
    out[z] = { place, county, st };
  }
  return out;
}

// "( 23.8, 29.1)" -> [23.8, 29.1]
export function parseCi(s) {
  const m = /(-?[\d.]+)\s*,\s*(-?[\d.]+)/.exec(s || '');
  return m ? [Number(m[1]), Number(m[2])] : [null, null];
}

// Reads one CDC PLACES record (any capitalization of the field names) into the page's short names.
export function parsePlaces(records) {
  const out = {};
  for (const rec of records) {
    const r = Object.fromEntries(Object.entries(rec).map(([k, v]) => [k.toLowerCase(), v]));
    const z = String(r.zcta5 || r.locationname || r.locationid || '').padStart(5, '0');
    if (!/^\d{5}$/.test(z)) continue;
    const o = {};
    for (const [k, code] of Object.entries(MEASURES)) {
      const v = r[code + '_crudeprev'];
      const n = v === undefined || v === null || v === '' ? null : Number(v);
      const [lo, hi] = parseCi(r[code + '_crude95ci']);
      o[k] = Number.isFinite(n) ? n : null; o[k + 'Lo'] = lo; o[k + 'Hi'] = hi;
    }
    out[z] = o;
  }
  return out;
}

// Joins the four sources into rows, one per ZCTA that the Census returned.
export function combine(acs, health, geo, points) {
  const rows = {};
  for (const [z, a] of Object.entries(acs)) {
    const g = geo[z] || { place: 'ZIP area ' + z, county: '', st: '' };
    const [x, y] = points[z] || [null, null];
    const h = health[z] || {};
    const o = { place: g.place, county: g.county, st: g.st, x, y, ...a, ...h };
    rows[z] = FIELDS.map(f => (o[f] === undefined ? null : o[f]));
  }
  return rows;
}

// Splits rows into files by the first three digits.
export function shard(rows) {
  const files = {};
  for (const z of Object.keys(rows).sort()) {
    const k = z.slice(0, 3);
    (files[k] = files[k] || {})[z] = rows[z];
  }
  return files;
}

// Minimal reader for a .zip file: returns the text of the first .txt file inside.
export function unzipFirstText(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Not a zip file');
  let p = buf.readUInt32LE(eocd + 16);
  const count = buf.readUInt16LE(eocd + 10);
  for (let n = 0; n < count; n++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42), name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    if (/\.txt$/i.test(name)) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      return (method === 8 ? inflateRawSync(data) : data).toString('utf8');
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('No .txt file in the zip');
}

// Census text files are UTF-8, but fall back to Latin-1 if the bytes say otherwise.
const decode = buf => { const t = buf.toString('utf8'); return t.includes('�') ? buf.toString('latin1') : t; };

async function get(url, tries = 3) {
  let last;
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(180000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${url.replace(/key=[^&]+/, 'key=HIDDEN')}: ${(await res.text()).slice(0, 200)}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      last = e;
      if (i < tries) await new Promise(r => setTimeout(r, 3000 * i));
    }
  }
  throw last;
}

async function fetchPlaces() {
  const all = [], page = 10000;
  for (let off = 0; ; off += page) {
    const params = new URLSearchParams({ $limit: String(page), $offset: String(off), $order: ':id' });
    const batch = JSON.parse((await get(`https://data.cdc.gov/resource/${PLACES_DATASET}.json?${params}`)).toString('utf8'));
    all.push(...batch);
    if (batch.length < page) break;
  }
  return all;
}

// Checks that the download looks complete before anything is written. Returns a list of problems.
export function check(rows, counts) {
  const problems = [];
  const n = Object.keys(rows).length;
  if (n < 30000) problems.push(`only ${n} ZIP areas came back from the Census (expected about 33,000)`);
  if (counts.health < 25000) problems.push(`only ${counts.health} ZIP areas had CDC health figures (expected about 32,000)`);
  if (counts.geo < 30000) problems.push(`only ${counts.geo} ZIP areas had a county (expected about 33,000)`);
  if (counts.points < 30000) problems.push(`only ${counts.points} ZIP areas had a map point (expected about 33,000)`);
  for (const [z, want] of Object.entries({ '32304': 'Tallahassee, FL', '10451': 'Bronx' })) {
    const r = rows[z];
    if (!r) problems.push(`sample ZIP ${z} is missing`);
    else if (!r[0].includes(want.split(',')[0]) && !r[1].includes(want.split(',')[0])) problems.push(`ZIP ${z} was labeled "${r[0]}", expected something with "${want}"`);
  }
  return problems;
}

async function main() {
  const dry = process.argv.includes('--dry');
  const key = process.env.CENSUS_API_KEY;
  if (!key) { console.error('CENSUS_API_KEY is not set. See README.md.'); process.exit(1); }
  const zipsFile = JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8'));
  const year = process.env.ACS_YEAR ? Number(process.env.ACS_YEAR) : fileYear(zipsFile);
  console.log(`Census ACS ${year} 5-year, every ZIP area...`);
  const vars = ['B01003_001', 'B01002_001', 'B19013_001', 'B19301_001', 'B17001_001', 'B17001_002',
    'B15003_001', 'B15003_022', 'B15003_023', 'B15003_024', 'B15003_025'];
  const get_ = ['NAME', ...vars.flatMap(v => [v + 'E', v + 'M'])].join(',');
  const acsUrl = `https://api.census.gov/data/${year}/acs/acs5?` + new URLSearchParams({ get: get_, for: 'zip code tabulation area:*', key });
  const acs = parseRows(JSON.parse((await get(acsUrl)).toString('utf8')));
  console.log(`  ${Object.keys(acs).length} ZIP areas.`);

  console.log(`CDC PLACES ${PLACES_RELEASE} release (${PLACES_DATASET})...`);
  const health = parsePlaces(await fetchPlaces());
  console.log(`  ${Object.keys(health).length} ZIP areas.`);

  console.log('Census 2020 relationship files (county and town)...');
  const counties = largestOverlap(parseDelimited(decode(await get(REL + 'tab20_zcta520_county20_natl.txt')), '|'), 'COUNTY');
  const places = largestOverlap(parseDelimited(decode(await get(REL + 'tab20_zcta520_place20_natl.txt')), '|'), 'PLACE');
  const geo = labels(counties, places);
  console.log(`  ${Object.keys(geo).length} ZIP areas with a county.`);

  console.log('Census 2024 Gazetteer (map points)...');
  const gaz = parseDelimited(unzipFirstText(await get(GAZ)), '\t');
  const points = {};
  for (const r of gaz) points[r.GEOID] = mapPoint(Number(r.INTPTLONG), Number(r.INTPTLAT));
  console.log(`  ${Object.keys(points).length} ZIP areas.`);

  const rows = combine(acs, health, geo, points);
  const counts = {
    health: Object.keys(acs).filter(z => health[z] && health[z].mh != null).length,
    geo: Object.keys(acs).filter(z => geo[z]).length,
    points: Object.keys(acs).filter(z => points[z] && points[z][0] != null).length
  };
  const problems = check(rows, counts);
  for (const z of ['32304', '10451', '41701']) if (rows[z]) console.log(`  Sample ${z}: ${rows[z][0]} | ${rows[z][1]} | poverty ${rows[z][12]}% | poor mental health ${rows[z][18]}%`);
  if (problems.length) {
    console.error('\nStopping, nothing written:\n  ' + problems.join('\n  '));
    process.exit(1);
  }
  const files = shard(rows);
  if (dry) { console.log(`\nDry run: would write ${Object.keys(files).length} files for ${Object.keys(rows).length} ZIP areas.`); return; }
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (/^\d{3}\.json$/.test(f)) rmSync(join(OUT, f));
  for (const [k, z] of Object.entries(files)) writeFileSync(join(OUT, k + '.json'), JSON.stringify({ f: FIELDS, z }) + '\n');
  const meta = {
    acs: `ACS ${year} 5-year estimates`,
    places: `CDC PLACES, ZCTA data, ${PLACES_RELEASE} release (dataset ${PLACES_DATASET})`,
    geo: 'Census 2020 ZCTA relationship files and 2024 Gazetteer',
    refreshed: new Date().toISOString().slice(0, 10),
    zips: Object.keys(rows).length,
    withHealth: counts.health,
    files: Object.keys(files).length
  };
  writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  console.log(`\nWrote ${Object.keys(files).length} files for ${meta.zips} ZIP areas to data/zcta/.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error('All-ZIP refresh failed:', e.message); process.exit(1); });
}
