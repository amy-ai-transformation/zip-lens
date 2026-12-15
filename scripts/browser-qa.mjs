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
let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  mkdirSync('artifacts', { recursive: true });
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  assert.match(await page.title(), /Zip Lens/);
  await page.getByRole('button', { name: 'Community View' }).waitFor({ state: 'visible' });
  assert.equal(await page.locator('#zl-accordion-dashboards').isHidden(), true);
  assert.equal(await page.getByRole('link', { name: 'Data & Methodology' }).isVisible(), true);
  assert.equal(await page.getByRole('link', { name: 'Research & Evidence' }).count(), 0);
  await page.screenshot({ path: 'artifacts/community-view-top.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  const communityMobileDimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  await page.screenshot({ path: 'artifacts/community-view-mobile.png', fullPage: false });
  assert.ok(
    communityMobileDimensions.document <= communityMobileDimensions.viewport + 1,
    `Mobile Community View overflows horizontally: ${communityMobileDimensions.document}px document vs ${communityMobileDimensions.viewport}px viewport`
  );
  await page.setViewportSize({ width: 1440, height: 1000 });

  await page.locator('#zl-settings-summary').click();
  await page.locator('#size').selectOption('22');
  assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--fs')), '22px');
  for (const theme of ['light', 'dark', 'contrast']) {
    await page.locator('#theme').selectOption(theme);
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    await auditAccessibility(page, `Community View — ${theme} theme, extra-large text`);
  }

  await page.locator('#theme').selectOption('light');
  await page.locator('#zl-settings-summary').click();
  await page.getByRole('button', { name: 'Research & Academic View' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'artifacts/research-academic-view-top.png', fullPage: false });
  assert.equal(await page.locator('[data-zl-view-choice="research"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#zl-accordion-dashboards').isHidden(), false);
  assert.equal(await page.getByRole('link', { name: 'Research & Evidence' }).isVisible(), true);
  assert.equal(await page.getByRole('link', { name: 'Data & Methodology' }).isVisible(), true);
  await page.locator('#zl-accordion-dashboards > summary').click();
  assert.equal(await page.locator('#dashboards').isVisible(), true);
  await page.screenshot({ path: 'artifacts/research-academic-view.png' });
  await auditAccessibility(page, 'Research & Academic View');

  await page.getByRole('button', { name: 'Community View' }).click();
  assert.equal(await page.locator('[data-zl-view-choice="community"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#zl-accordion-dashboards').isHidden(), true);
  await page.getByRole('link', { name: 'Data & Methodology' }).click();
  await page.locator('#zl-accordion-faq > summary').click();
  assert.equal(await page.locator('#faq').isVisible(), true);

  await page.locator('#zipin').fill('32301');
  await page.locator('#finder button[type="submit"]').click();
  await page.locator('#readout').waitFor({ state: 'visible' });
  assert.ok((await page.locator('#readout').innerText()).trim().length > 0, 'ZIP lookup should render a community profile');
  await page.screenshot({ path: 'artifacts/community-profile-desktop.png', fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  await page.screenshot({ path: 'artifacts/community-profile-mobile.png', fullPage: false });
  assert.ok(
    dimensions.document <= dimensions.viewport + 1,
    `Mobile page overflows horizontally: ${dimensions.document}px document vs ${dimensions.viewport}px viewport`
  );

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.keyboard.press('Tab');
  const firstFocus = await page.evaluate(() => ({
    href: document.activeElement?.getAttribute('href'),
    className: document.activeElement?.className
  }));
  assert.equal(firstFocus.href, '#lookup', 'Keyboard navigation should reach the skip-to-lookup link first');
  assert.deepEqual(pageErrors, [], `Browser JavaScript errors: ${pageErrors.join('; ')}`);
  console.log('Browser QA passed: view switching, navigation, sample ZIP lookup, mobile width and critical accessibility checks.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
