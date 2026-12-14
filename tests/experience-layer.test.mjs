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
  assert.match(output, /One place\. A clearer picture\./);
});

test('the two views classify content sections and keep shared tools available', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  for (const section of ['placestory','act','assist','officials','hope']) assert.match(source, new RegExp(section + ":'glance'"));
  for (const section of ['compare','dashboards','trends','money','works','history','accountability','data','layers','policy']) assert.match(source, new RegExp(section + ":'explorer'"));
  for (const section of ['settings','glossary','feedback','method','about']) assert.match(source, new RegExp("'" + section + "'"));
  assert.match(source, /if\(extendedLayers\)extendedLayers\.hidden=view==='glance'/);
  assert.match(source, /data-zl-path="evidence"/);
  assert.match(source, /Compare & Measure Change/);
  assert.match(source, /Economic & Anti-Poverty Actions/);
  assert.match(source, /createHomeSearch\(picker\)/);
  assert.match(source, /createSettingsDisclosure\(\)/);
  assert.match(source, /window\.history\.pushState/);
});

test('the original content remains the authority for attribution, methods and privacy', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(page, /© 2026 Amy Smith/);
  assert.match(page, /privacy/i);
  assert.match(page, /margin of error/i);
});
