import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildPage, injectExperienceLayer, analyticsTag } from '../scripts/build-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const template = read('src/index.template.html');
const zips = JSON.parse(read('data/zips.json'));
const map = JSON.parse(read('data/map.json'));
const site = JSON.parse(read('data/site.json'));
const full = buildPage(template, zips, map, site);

test('every menu link points to a section that exists', () => {
  const nav = full.match(/<nav aria-label="Sections"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const hrefs = [...nav.matchAll(/href="#([a-z-]+)"/g)].map(m => m[1]);
  assert.ok(hrefs.length > 15);
  for (const h of hrefs) assert.ok(full.includes('id="' + h + '"'), 'menu link without a section: ' + h);
});

test('dashboards, assistance, officials, glossary and citation sections exist', () => {
  for (const id of ['dashboards', 'assist', 'officials', 'glossary', 'citebox']) assert.ok(full.includes('id="' + id + '"'), id);
});

test('the English and Spanish toggle is in the top bar', () => {
  assert.match(full, /class="langtog"[\s\S]*data-lang="en"[\s\S]*data-lang="es"/);
});

test('analytics are off by default and only accept a plain site code', () => {
  assert.equal(site.goatcounter, '');
  assert.equal(analyticsTag({}), '');
  assert.equal(analyticsTag({ goatcounter: '"><script>' }), '');
  assert.match(analyticsTag({ goatcounter: 'zip-lens' }), /zip-lens\.goatcounter\.com\/count/);
  assert.ok(!full.includes('goatcounter.com'));
});

test('the published build retains the selected Source Serif 4 and Inter web fonts', () => {
  const page = injectExperienceLayer(buildPage(template, zips, map, site));
  assert.ok(page.includes('fonts.googleapis.com/css2?family=Inter'));
  assert.ok(page.includes('&family=Source+Serif+4'));
  assert.ok(page.includes("--font-display:'Source Serif 4'"));
  assert.ok(page.includes("--font-body:'Inter'"));
});

test('every outside link in the new sections is on the verified list', () => {
  const verified = ['usa.gov/benefit-finder', 'fna.usda.gov/snap/state-directory', 'fna.usda.gov/wic', 'hud.gov/states', 'hud.gov/helping-americans/public-housing', 'healthcare.gov', 'irs.gov/vita', 'freetaxassistance.for.irs.gov', 'headstart.gov', 'thehotline.org', 'disasterassistance.gov', 'myflfamilies.com/services/public-assistance', 'house.gov/representatives/find-your-representative', 'senate.gov/senators/senators-contact.htm', 'usa.gov/elected-officials', 'vote.gov', 'kff.org/status-of-state-medicaid-expansion-decisions', 'livingwage.mit.edu/counties/12073', 'wusf.org', 'hr.fsu.edu/node/8051',
    // already on the page and opened in the earlier link check
    'feedingamerica.org/find-your-local-foodbank', '211.org', 'findhelp.org', 'communityactionpartnership.com', 'careeronestop.org', 'lawhelp.org', '988lifeline.org', 'findtreatment.gov',
    // the state program card on Get help, using sources already verified for the benefit lines
    'aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines', 'fna.usda.gov/snap/broad-based-categorical-eligibility', 'kff.org/medicaid/state-indicator/medicaid-income-eligibility-limits-for-adults', 'nccp.org/wp-content/uploads/2026/05/tanf-maximun-benefit-amounts.pdf', 'acf.gov/sites/default/files/documents/occ/ccdf-family-income-eligibility-levels-by-state.pdf', 'nlihc.org/oor/report-graphics'];
  const block = template.slice(template.indexOf('const NEEDS = ['), template.indexOf('/* ---------- cite this page'));
  const urls = [...block.matchAll(/https:\/\/[^'"\s)]+/g)].map(m => m[0].toLowerCase());
  assert.ok(urls.length > 15);
  for (const u of urls) assert.ok(verified.some(v => u.includes(v)), 'link not on the verified list: ' + u);
});

test('the ownership notice is in place and build output is ignored by git', () => {
  assert.ok(!existsSync(join(root, 'LICENSE')), 'no open-source license file');
  assert.match(read('README.md'), /© 2026 Amy Smith\. All rights reserved/);
  const ignore = read('.gitignore');
  for (const x of ['node_modules/', 'dist/', 'preview/', 'standalone/']) assert.ok(ignore.includes(x), x);
});

test('the publish workflow installs packages before building', () => {
  const wf = read('.github/workflows/refresh-and-publish.yml');
  assert.ok(wf.indexOf('npm ci') > -1 && wf.indexOf('npm ci') < wf.indexOf('npm run build'));
  assert.ok(existsSync(join(root, 'package-lock.json')));
});

test('the benefit lines, two-place view, then-and-now slider, place story exist', () => {
  for (const id of ['placestory', 'storybody']) assert.ok(full.includes('id="' + id + '"'), id);
  for (const tab of ['rank', 'gap', 'cliff', 'then', 'cost', 'nation']) assert.ok(template.includes("['" + tab + "', '"), 'dashboard tab missing: ' + tab);
});

test('the benefit line figures match the sources that were read', () => {
  // HHS 2026 poverty guidelines, 48 contiguous states and DC
  assert.match(template, /FPL26 = \{1:15960, 2:21640, 3:27320, 4:33000, 5:38680, 6:44360\}/);
  // IRS tax year 2026 EITC: maximum credit, then the single and joint income limits for 0 to 3 children
  assert.match(template, /max:\[664, 4427, 7316, 8231\]/);
  assert.match(template, /single:\[19540, 51593, 58629, 62974\]/);
  assert.match(template, /joint:\[26820, 58863, 65899, 70244\]/);
  // SNAP gross 130 percent, WIC 185 percent, Florida Medicaid parents 26 percent (KFF, January 2026)
  assert.match(template, /fpl \* snapPct \/ 100/);
  assert.match(template, /snapGross : 130/);
  assert.match(template, /fpl \* 1\.85/);
  assert.match(template, /fpl \* pc/);
});

test('the national poverty milestones match the sources that were read', () => {
  assert.match(template, /POVSERIES = \[\[1959, 22\.4,[^\]]*\], \[1973, 11\.1,[^\]]*\], \[1983, 15\.2,[^\]]*\], \[1993, 15\.1,[^\]]*\], \[2000, 11\.3,[^\]]*\], \[2010, 15\.1,[^\]]*\], \[2019, 10\.5,[^\]]*\], \[2025, 10\.2,/);
});

test('every outside link in the new dashboard code is on the verified list', () => {
  const verified = ['aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines', 'fna.usda.gov/snap/recipient/eligibility', 'federalregister.gov/documents/2026/04/29/2026-08323', 'irs.gov/credits-deductions/individuals/earned-income-tax-credit/eitc-income-limits-maximum-credit-amounts', 'kff.org/medicaid/state-indicator/medicaid-income-eligibility-limits-for-adults', 'atlantafed.org/research-and-data/data/cliff-tool', 'everycrsreport.com/reports/r49519', 'irp.wisc.edu/resources/who-experiences-poverty', 'census.gov/data/tables/time-series/demo/income-poverty/historical-poverty-people', 'data.census.gov', 'cdc.gov/places',
    'feedingamerica.org/find-your-local-foodbank', 'fna.usda.gov/snap/state-directory', '211.org', 'healthcare.gov', 'findtreatment.gov', 'careeronestop.org', 'hud.gov/states', 'hud.gov/helping-americans/public-housing', 'findhelp.org', 'headstart.gov', 'lawhelp.org', 'freetaxassistance.for.irs.gov', 'fna.usda.gov/snap/broad-based-categorical-eligibility', 'acf.gov/sites/default/files/documents/occ/ccdf-family-income-eligibility-levels-by-state.pdf', 'nlihc.org/oor/report-graphics', 'nccp.org/wp-content/uploads/2026/05/tanf-maximun-benefit-amounts.pdf', 'taxpolicycenter.org/sites/default/files/2026-07/state_eitc_rates.pdf', 'dol.gov/agencies/whd/minimum-wage/state'];
  const block = template.slice(template.indexOf('/* ---------- benefit lines'), template.indexOf('/* ---------- guided tour'));
  const urls = [...block.matchAll(/https:\/\/[^'"\s)]+/g)].map(m => m[0].toLowerCase());
  assert.ok(urls.length > 20);
  for (const u of urls) assert.ok(verified.some(v => u.includes(v)), 'link not on the verified list: ' + u);
});

test('every history entry tied to a ZIP code points to a ZIP in the sample', () => {
  const sample = new Set(zips.zips.map(z => z.z));
  const tied = [...template.matchAll(/id:'(h\d+)'[^\n]*\n?[^\n]*?zip:'(\d{5})'/g)].map(m => m[2]);
  assert.ok(tied.length >= 8);
  for (const z of tied) assert.ok(sample.has(z), 'history entry tied to a ZIP that is not in the sample: ' + z);
  const multi = [...template.matchAll(/zips:\[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/'(\d{5})'/g)].map(x => x[1]));
  for (const z of multi) assert.ok(sample.has(z), 'history entry lists a ZIP that is not in the sample: ' + z);
});

test('every sample ZIP has at least one history entry tied to it', () => {
  const all = new Set([...template.matchAll(/\bzip:'(\d{5})'/g)].map(m => m[1]));
  for (const m of template.matchAll(/zips:\[([^\]]*)\]/g)) for (const x of m[1].matchAll(/'(\d{5})'/g)) all.add(x[1]);
  const missing = zips.zips.map(z => z.z).filter(z => !all.has(z));
  assert.deepEqual(missing, [], 'ZIPs with no connected history entry: ' + missing.join(', '));
});

test('new place entries name their sources and say what they do not cover', () => {
  for (const id of ['h34', 'h35', 'h36', 'h37', 'h38', 'h39', 'h40', 'h41', 'h42', 'h43', 'h44', 'h45']) {
    const i = template.indexOf("{id:'" + id + "'"); assert.ok(i > 0, id + ' missing');
    const block = template.slice(i, template.indexOf("\n  {id:'h", i + 10) > 0 ? template.indexOf("\n  {id:'h", i + 10) : i + 6000);
    assert.match(block, /zipNote:'[^']+/, id + ' has no ZIP note');
    assert.match(block, /read:'[^']+/, id + ' has no limits note');
    assert.match(block, /src:\[\['/, id + ' has no source');
    assert.ok(!/wikipedia/i.test(block), id + ' cites Wikipedia');
  }
});


test('national lookup does not exclude valid Tallahassee ZCTAs from the national shard', () => {
  const template = read('src/index.template.html');
  const shard = JSON.parse(read('data/zcta/323.json'));
  const samples = JSON.parse(read('data/zips.json')).zips;
  assert.doesNotMatch(template, /BLOCKED_ZIPS/);
  for (const zip of ['32305', '32312']) {
    assert.ok(shard.z[zip], zip + ' should remain available through the national ZCTA lookup data.');
  }
  const tallahasseeSamples = samples.filter(row => row.place === 'Tallahassee, FL');
  assert.equal(tallahasseeSamples.length, 1, 'Tallahassee should appear once in the sample collection.');
  assert.equal(tallahasseeSamples[0].z, '32304');
});

test('unmatched postal ZIPs are explained without suggesting a substituted Census geography', () => {
  const template = read('src/index.template.html');
  assert.match(template, /does not have a matching Census ZIP Code Tabulation Area \(ZCTA\)/);
  assert.match(template, /Postal ZIP codes and Census ZCTAs are different geographies/);
  assert.match(template, /No nearby ZIP code has been substituted/);
});

test('sample ZIP comparisons are clearly labeled as curated examples, not a national sample', () => {
  const template = read('src/index.template.html');
  const experience = read('src/experience.js');
  assert.match(template, /selected examples for exploration, not a statistically representative sample of the United States/);
  assert.match(template, /18 selected example ZIP areas/);
  assert.match(experience, /not a statistically representative sample of the country/);
});

test('Get help shows the typed ZIP\'s state program numbers and copies the ZIP when a finder is opened', () => {
  const t = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(t, /function stateHelpHtml\(\)/);
  assert.match(t, /stateHelpHtml\(\) \+ nearbyHtml\(\)/);
  assert.match(t, /data-cpzlink="1"/);
  assert.match(t, /a\[data-cpzlink\]/);
});
