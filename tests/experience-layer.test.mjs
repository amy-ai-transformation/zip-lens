import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { injectExperienceLayer } from '../scripts/build-site.mjs';

test('the build inserts the experience stylesheet after the original style block and script after the page', () => {
  const input = '<style>.original{color:inherit}</style><main class="wrap"></main>';
  const output = injectExperienceLayer(input);
  const originalStyleEnd = output.indexOf('</style>');
  const newStyle = output.indexOf('zip-lens-experience-styles');
  const mainEnd = output.indexOf('</main>');
  const script = output.indexOf('zip-lens-experience-script');
  assert.ok(originalStyleEnd < newStyle);
  assert.ok(newStyle < output.indexOf('<main'));
  assert.ok(mainEnd < script);
  assert.match(output, /Look up a 5-digit ZIP code/);
  assert.match(output, /Community View/);
  assert.match(output, /Research &amp; Academic View/);
  assert.match(output, /zip-lens-comparison-script/);
});

test('the redesign separates everyday and research audiences while preserving every existing section', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  const expectedDestinations = ['community-overview','compare-change','action-center','research-accountability','data-sources'];
  for (const destination of expectedDestinations) assert.match(source, new RegExp("id:'" + destination + "'"));
  const expectedSections = ['lookup','placestory','compare','dashboards','trends','act','assist','officials','lenses','hope','works','history','accountability','money','policy','data','layers','feedback','method','about','glossary'];
  for (const section of expectedSections) assert.match(source, new RegExp("'" + section + "'"));
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const mainSections = [...page.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]).filter(id => id !== 'settings');
  for (const section of mainSections) assert.ok(expectedSections.includes(section), `Existing section ${section} is not assigned to an audience.`);
  assert.match(source, /function createHomeSearch\(\)/);
  assert.match(source, /function organizeDestinations\(\)/);
  assert.match(source, /function organizeReadout\(\)/);
  assert.match(source, /createSettingsDisclosure\(\)/);
  assert.match(source, /function setView\(view\)/);
  assert.match(source, /function applyView\(\)/);
  assert.match(source, /data-zl-view-choice/);
  assert.match(source, /document\.documentElement\.dataset\.zlView/);
});

test('the original content remains the authority for attribution, methods and privacy', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(page, /© 2026 Amy Smith/);
  assert.match(page, /privacy/i);
  assert.match(page, /margin of error/i);
});

test('ZIP lookup feedback stays with the home search and successful selections reveal the profile', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /finder\.insertAdjacentElement\('afterend',message\)/);
  assert.match(source, /message\.setAttribute\('role','status'\)/);
  assert.match(source, /window\.pick=function\(\.\.\.args\)/);
  assert.match(source, /target\.scrollIntoView\(\{behavior:reduce\?'auto':'smooth',block:'start'\}\)/);
  assert.match(source, /const shouldScroll=pendingHomeProfile/);
  assert.match(source, /message&& !message\.startsWith\('Looking up '\)/);
  assert.match(source, /#zip-\\d\{5\}/);
  assert.equal((source.match(/function wrapInDetails\(/g) || []).length, 1);
  assert.equal((source.match(/function organizeReadout\(/g) || []).length, 1);
});

test('light theme follows explicit and system preferences with accessible accent contrast', () => {
  const css = readFileSync(new URL('../src/experience.css', import.meta.url), 'utf8');
  assert.match(css, /:root\[data-theme="light"\]/);
  assert.match(css, /@media \(prefers-color-scheme: light\)/);
  assert.match(css, /--violet: #456F68/);
  assert.doesNotMatch(css, /:root:not\(\[data-theme="dark"\]\):not\(\[data-theme="contrast"\]\),\s*:root\[data-theme="light"\]/);
});

test('redesign exposes separate everyday and research entry points', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /Community View/);
  assert.match(source, /Research &amp; Academic View/);
  assert.match(source, /function createViewSelector\(\)/);
  assert.match(source, /function setView\(view\)/);
  assert.match(source, /plain-language snapshot/);
  assert.match(source, /source definitions, uncertainty, methods and limitations/);
});
test('ACS estimate reliability details remain available alongside the two-view experience', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/experience.css', import.meta.url), 'utf8');
  assert.match(page, /function estimateReliability\(d\)/);
  assert.match(page, /90% confidence interval/);
  assert.match(page, /coefficient of variation/);
  assert.match(css, /\.zl-estimate-reliability/);
});
test('ZIP profile hashes keep the everyday audience destination active', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /#zip-\\d\{5\}.*?community-overview/);
  assert.match(source, /sections\.includes\(hash\.slice\(1\)\)/);
});
test('switching back to Community View replaces a research-only deep link with a visible destination', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /const destinationWillBeHidden=hashDestination&&!hashDestination\.sections\.some\(id=>!isResearchOnly\(id\)\)/);
  assert.match(source, /if\(nextView==='community'&&\(isResearchOnly\(currentHash\)\|\|destinationWillBeHidden\)\)\{\s*window\.history\.replaceState\(null,'','#community-overview'\);/);
});

test('the page includes standard search-engine and social-sharing metadata', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(page, /<title>Zip Lens \| Community Data &amp; Research<\/title>/);
  assert.match(page, /<meta name="description" content="Explore U\.S\. community data on poverty, income, housing and health\./);
  assert.match(page, /<link rel="canonical" href="https:\/\/amy-ai-transformation\.github\.io\/zip-lens\/">/);
  assert.match(page, /<meta name="robots" content="index,follow">/);
  assert.match(page, /<meta property="og:title"/);
  assert.match(page, /<meta property="og:description"/);
  assert.match(page, /<meta name="twitter:card" content="summary">/);
});
