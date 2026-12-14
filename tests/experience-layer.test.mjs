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
  assert.match(source, /function createHomeSearch\(\)/);
  assert.match(source, /function organizeDestinations\(\)/);
  assert.match(source, /function organizeReadout\(\)/);
  assert.match(source, /createSettingsDisclosure\(\)/);
  assert.doesNotMatch(source, /function setView\(/);
  assert.doesNotMatch(source, /zl-view-grid/);
  assert.match(source, /search\.insertBefore\(message,search\.querySelector\('\.zl-examples'\)\)/);
  assert.match(source, /pendingHomeProfile=true/);
  assert.match(source, /lookup\.scrollIntoView/);
  assert.match(source, /#zip-\\d\{5\}/);
  assert.match(source, /status\.startsWith\('Now showing '\)/);
  assert.match(source, /updateActiveDestination\(\)/);
  assert.equal((source.match(/function wrapInDetails\(/g) || []).length, 1);
  assert.equal((source.match(/function organizeReadout\(/g) || []).length, 1);
});

test('the light theme respects the system preference and meets text contrast', () => {
  const css = readFileSync(new URL('../src/experience.css', import.meta.url), 'utf8');
  assert.match(css, /:root\[data-theme=\"light\"\]/);
  assert.match(css, /@media \(prefers-color-scheme: light\)/);
  assert.match(css, /--violet: #456F68/);
  assert.doesNotMatch(css, /:root:not\(\[data-theme=\"dark\"\]\):not\(\[data-theme=\"contrast\"\]\),\s*:root\[data-theme=\"light\"\]/);
});

test('the original content remains the authority for attribution, methods and privacy', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(page, /© 2026 Amy Smith/);
  assert.match(page, /privacy/i);
  assert.match(page, /margin of error/i);
});
