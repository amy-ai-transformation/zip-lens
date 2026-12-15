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
  assert.match(output, /Start with a 5-digit ZIP code/);
  assert.match(output, /Community Overview/);
  assert.match(output, /zip-lens-comparison-script/);
});

test('the first experience is organized around five destinations, not competing view modes', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  const expected = [
    ['community-overview', 'lookup', 'placestory'],
    ['compare-change', 'compare', 'dashboards', 'trends'],
    ['action-center', 'act', 'assist', 'officials'],
    ['research-accountability', 'lenses', 'hope', 'works', 'history', 'accountability', 'money', 'policy'],
    ['data-sources', 'data', 'layers', 'feedback', 'method', 'about', 'glossary']
  ];
  for (const group of expected) {
    assert.match(source, new RegExp("id:'" + group[0] + "'"));
    for (const section of group.slice(1)) assert.match(source, new RegExp("'" + section + "'"));
  }
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const mainSections = [...page.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]).filter(id => id !== 'settings');
  const groupedSections = expected.flatMap(group => group.slice(1));
  for (const section of mainSections) assert.ok(groupedSections.includes(section), `Existing section ${section} is not assigned to a destination.`);
  assert.match(source, /function createHomeSearch\(\)/);
  assert.match(source, /function organizeDestinations\(\)/);
  assert.match(source, /function organizeReadout\(\)/);
  assert.match(source, /createSettingsDisclosure\(\)/);
  assert.doesNotMatch(source, /function setView\(/);
  assert.doesNotMatch(source, /zl-view-grid/);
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
  assert.match(source, /id:'everyday-view'/);
  assert.match(source, /id:'research-view'/);
  assert.match(source, /Everyday users/);
  assert.match(source, /Research & Academia/);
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
  assert.match(source, /#zip-\\\\d\{5\}.*?everyday-view/);
  assert.match(source, /sections\.includes\(hash\.slice\(1\)\)/);
});
