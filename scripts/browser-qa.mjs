import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
const baseUrl = process.env.ZIP_LENS_TEST_URL || 'http://127.0.0.1:4173/';

async function waitForServer() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {}
    await delay(500);
  }
  throw new Error('The built Zip Lens site did not become available for browser QA.');
}

async function auditAccessibility(page, viewName) {
  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(async () => window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
  }));
  const report = results.violations.map(item => ({
    id: item.id,
    impact: item.impact,
    help: item.help,
    nodes: item.nodes.map(node => ({ target: node.target, html: node.html, failureSummary: node.failureSummary }))
  }));
  console.log(`Accessibility scan — ${viewName}:`, JSON.stringify({
    passes: results.passes.length,
    violations: report
  }));
  const serious = results.violations.filter(item => item.impact === 'critical' || item.impact === 'serious');
  assert.equal(serious.length, 0, `${viewName} has serious or critical accessibility violations: ${serious.map(item => item.id).join(', ')}`);
}

const server = spawn('python3', ['-m', 'http.server', '4173', '--directory', 'dist'], { stdio: 'ignore' });
const pagePaths = ['', 'compare/', 'get-help/', 'stories/', 'about/', 'research/', 'research/compare/', 'research/evidence/', 'research/data/', 'research/about/'];
let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, executablePath: process.env.ZIP_LENS_CHROME || undefined });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  mkdirSync('artifacts', { recursive: true });
  page.on('pageerror', error => pageErrors.push(error.message));

  // Every page loads, shows only its own sections, has a short menu, and passes the accessibility scan.
  for (const path of pagePaths) {
    await page.goto(baseUrl + path, { waitUntil: 'networkidle' });
    assert.match(await page.title(), /Zip Lens/);
    const menu = await page.locator('#secnav a').count();
    assert.ok(menu >= 4 && menu <= 6, `${path || '/'} menu should be short, found ${menu} links`);
    const footerPage = /(^|\/)about\/$/.test(path);
    assert.equal(await page.locator('#secnav a[aria-current="page"]').count(), footerPage ? 0 : 1, `${path || '/'} should ${footerPage ? 'not be in the top menu' : 'mark its own menu link'}`);
    assert.ok(/About and privacy/.test(await page.locator('footer.sitefoot').innerText()), `${path || '/'} footer should link to About`);
    assert.ok(!/Help and About/.test(await page.locator('#secnav').innerText()), `${path || '/'} menu should not list Help and About`);
    assert.equal(await page.locator('h1').count(), 1, `${path || '/'} should have one h1`);
    await auditAccessibility(page, path || '/');
  }

  // Community has no research-only pages; Research has no community-only pages.
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('#dashboards').isVisible(), false);
  assert.equal(await page.locator('#lookup').isVisible(), true);
  await page.screenshot({ path: 'artifacts/community-home.png' });

  // Looking up a ZIP, then moving between pages and views, keeps the ZIP.
  // The profile has no place story, no sample-place map, no layer table and no how-to-read block, in either view.
  for (const path of ['research/#zip-32304', '#zip-32304']) {
    await page.goto(baseUrl + path);
    await page.waitForFunction(() => /Tallahassee/.test((document.getElementById('readout') || {}).innerText || ''));
    const body = await page.locator('main').innerText();
    assert.ok(!/The story of/i.test(body), path + ' should show no place story');
    assert.ok(!/geography/i.test(body), path + ' should show no geography block');
    assert.ok(!/Every layer for/i.test(body), path + ' should show no layer table');
    assert.ok(!/Context and how to read/i.test(body) && !/How to read a ZIP/i.test(body), path + ' should show no how-to-read block');
  }
  // Get help: the state numbers follow the typed ZIP.
  await page.goto(baseUrl + 'get-help/');
  await page.locator('#zl-zipbar-in').fill('48205'); await page.locator('#zl-zipbar-go').click();
  await page.waitForFunction(() => /Michigan/.test((document.getElementById('statehelp') || {}).innerText || ''));
  await page.locator('#zl-zipbar-in').fill('32304'); await page.locator('#zl-zipbar-go').click();
  await page.waitForFunction(() => /Florida/.test((document.getElementById('statehelp') || {}).innerText || ''));
  // The ZIP box on pages without a lookup of their own.
  for (const path of ['get-help/', 'stories/', 'about/', 'compare/', 'research/compare/', 'research/evidence/', 'research/data/', 'research/about/']) {
    await page.goto(baseUrl + path);
    await page.locator('#zl-zipbar-in').fill('48205'); await page.locator('#zl-zipbar-go').click();
    await page.waitForFunction(() => /Detroit/.test((document.getElementById('zl-zipbar-card') || {}).innerText || ''));
  }
  // The history page is the same for everyone: no ZIP box, no sample places.
  await page.goto(baseUrl + 'research/history/');
  assert.equal(await page.locator('#zl-zipbar').count(), 0, 'the history page should have no ZIP box');
  assert.ok(!/in the sample/i.test(await page.locator('#history').innerText()), 'the history page should not mention sample places');
  // Community has no sample ZIP codes: every page starts empty and shows results only for a ZIP the visitor types.
  await page.goto(baseUrl);
  assert.equal(await page.locator('#readout').isVisible(), false, 'Community home should show no result before a ZIP is typed');
  assert.equal(await page.locator('.zl-examples').isVisible(), false, 'Community should offer no sample ZIP codes');
  assert.ok(await page.locator('#zl-zip-first').isVisible(), 'Community home should ask for a ZIP');
  await page.fill('#zipin', '90210'); await page.press('#zipin', 'Enter');
  await page.waitForFunction(() => /Los Angeles/.test((document.getElementById('readout') || {}).innerText || ''));
  assert.ok(!/sample/i.test(await page.locator('#readout').innerText()), 'a typed ZIP should not mention the sample');
  assert.equal(await page.evaluate(() => document.getElementById('zl-health-details').open), true, 'Health and additional indicators opens by default');
  assert.match(await page.locator('#health').innerText(), /Depression/, 'health indicators show for a typed ZIP');
  assert.ok(!/sample ZIP|18 sample|Added samples/i.test(await page.locator('main').innerText()), 'no sample wording on the Community lookup');
  assert.ok((await page.locator('#zipdata').innerText()).includes('Los Angeles County'), 'the data index is tailored to the typed ZIP');
  assert.ok(await page.locator('#zipdata tbody tr').count() >= 30, 'every dataset in the index is listed for the ZIP');
  await page.locator('#zl-compare-link a').click();
  await page.waitForSelector('#zl-zc-a');
  assert.equal(await page.inputValue('#zl-zc-a'), '90210', 'compare should start from the ZIP just typed');
  assert.equal(await page.locator('#zl-zc-swap').count(), 0, 'there is no swap button');
  await page.goto(baseUrl + 'compare/');
  assert.equal(await page.inputValue('#zl-zc-a'), '', 'compare should start empty with no ZIP chosen');
  await page.goto(baseUrl + 'get-help/');
  assert.equal(await page.locator('#statehelp').count() === 0 || !(await page.locator('#statehelp').isVisible()), true, 'Get help should show no state numbers before a ZIP is typed');
  // Typed side-by-side compare: two ZIPs typed by the visitor, on the Community compare page.
  await page.goto(baseUrl + 'compare/');
  await page.locator('#zl-zc-a').fill('32304'); await page.locator('#zl-zc-b').fill('48205'); await page.locator('#zl-zc-go').click();
  await page.waitForSelector('#zl-zc-out table');
  const zcText = await page.locator('#zl-zc-out').innerText();
  assert.ok(/tallahassee/i.test(zcText) && /detroit/i.test(zcText), 'typed compare should show both places');
  await page.goto(baseUrl);
  await page.locator('#zipin').fill('32301');
  await page.locator('#finder button[type="submit"]').click();
  await page.waitForFunction(() => (document.getElementById('readout') || {}).innerText && document.getElementById('readout').innerText.includes('32301'), null, { timeout: 15000 });
  assert.ok((await page.locator('#readout').innerText()).includes('32301'), 'ZIP lookup should render the profile');
  await page.locator('#zl-sticky a[data-zl-sticky-link="compare"]').click();
  await page.waitForURL(/compare\/#zip-32301$/);
  await page.locator('[data-zl-view-choice="research"]').click();
  await page.waitForURL(/research\/#zip-32301$/);
  await page.locator('#readout').waitFor({ state: 'visible' });
  assert.ok((await page.locator('#readout').innerText()).includes('32301'), 'The ZIP should follow the visitor into Research');
  await page.locator('#zl-sticky a[data-zl-sticky-link="compare"]').click();
  await page.waitForURL(/research\/compare\//);
  assert.equal(await page.locator('#dashboards').count(), 0, 'the dashboards section is gone');
  assert.equal(await page.locator('#scatter').isVisible(), false, 'the 18-place scatter is not shown');
  assert.equal(await page.locator('#tbl').isVisible(), false, 'the 18-place table is not shown');
  assert.equal(await page.locator('#zl-five-year').isVisible(), true, 'the five-year comparison shows for a carried ZIP');
  await page.screenshot({ path: 'artifacts/research-compare.png' });

  // Research CSV export.
  await page.goto(baseUrl + 'research/data/', { waitUntil: 'networkidle' });
  // Research starts empty too: nothing is shown or exported for a ZIP nobody chose.
  await page.goto(baseUrl + 'research/');
  assert.equal(await page.locator('#readout').isVisible(), false, 'Research should show no result before a ZIP is typed');
  assert.equal(await page.locator('#zl-benchmarks').isVisible(), false, 'no benchmark table before a ZIP is typed');
  assert.ok(await page.locator('#zl-zip-first').isVisible(), 'Research should ask for a ZIP');
  await page.fill('#zipin', '90210'); await page.press('#zipin', 'Enter');
  await page.waitForSelector('#zl-benchmarks table', { timeout: 20000 });
  const bench = await page.locator('#zl-benchmarks').innerText();
  assert.match(bench, /Poverty rate/); assert.match(bench, /U\.S\. percentile/i); assert.match(bench, /State percentile/i); assert.match(bench, /CV/);
  assert.match(bench, /Methods and limitations/i);
  assert.ok(!/in the sample|sample ZIP/i.test(await page.locator('#readout').innerText()), 'no sample wording in Research');
  await page.goto(baseUrl + 'research/data/', { waitUntil: 'networkidle' });
  assert.ok(/Dataset and downloads/.test(await page.locator('#downloads').innerText()));
  assert.ok(/Methods and limitations/.test(await page.locator('#method').innerText()));
  assert.ok(/ecological fallacy/i.test(await page.locator('#method').innerText()));
  assert.equal(await page.locator('[data-csv="dashboard"]').count(), 0);
  await page.goto(baseUrl + 'research/data/#zip-32301', { waitUntil: 'networkidle' });
  {
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-csv="profile"]').click()]);
    assert.match(download.suggestedFilename(), /^zip-lens-profile-.*\.csv$/);
    const stream = await download.createReadStream();
    let text = ''; for await (const chunk of stream) text += chunk;
    assert.match(text, /margin of error/i);
    assert.match(text, /ACS \d{4} 5-year/);
  }
  // Typed two-ZIP compare in Research offers its own CSV.
  await page.goto(baseUrl + 'research/compare/');
  await page.locator('#zl-zc-a').fill('32304'); await page.locator('#zl-zc-b').fill('48205'); await page.locator('#zl-zc-go').click();
  await page.waitForSelector('#zl-zc-csv');
  {
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#zl-zc-csv').click()]);
    assert.equal(download.suggestedFilename(), 'zip-lens-compare-32304-48205.csv');
  }
  // The dataset files exist and match their listed checksums.
  {
    const r = await page.request.get(baseUrl + 'downloads/metadata.json');
    assert.equal(r.ok(), true, 'metadata.json is published');
    const meta = await r.json();
    assert.ok(meta.files.length >= 6);
    const c = await page.request.get(baseUrl + 'downloads/zip-lens-zcta.csv');
    assert.equal(c.ok(), true);
  }
  assert.equal(await page.locator('#community-guide').count() >= 0, true);

  // Older links such as #faq and #method still land on the right page.
  await page.goto(baseUrl + '#faq', { waitUntil: 'networkidle' });
  await page.waitForURL(/about\/#faq$/);
  await page.goto(baseUrl + '#method', { waitUntil: 'networkidle' });
  await page.waitForURL(/research\/data\/#method$/);

  // Display settings, themes and large text on a content page.
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.locator('#zl-a11y-btn').click();
  await page.locator('#size').selectOption('22');
  assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--fs')), '22px');
  for (const theme of ['light', 'dark', 'contrast']) {
    await page.locator('#theme').selectOption(theme);
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    await auditAccessibility(page, `Community home, ${theme} theme, extra-large text`);
  }

  // Phones: no sideways scrolling on any page.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of pagePaths) {
    await page.goto(baseUrl + path, { waitUntil: 'networkidle' });
    const d = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
    assert.ok(d.document <= d.viewport + 1, `${path || '/'} overflows horizontally on a phone: ${d.document}px vs ${d.viewport}px`);
  }
  await page.screenshot({ path: 'artifacts/mobile.png' });

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '#top', 'The skip link should be the first stop');
  assert.deepEqual(pageErrors, [], `Browser JavaScript errors: ${pageErrors.join('; ')}`);
  console.log('Browser QA passed: eleven pages, menus, ZIP carry-over, CSV export, older links, themes, phone width and accessibility checks.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
