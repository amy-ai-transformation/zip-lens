import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { injectExperienceLayer } from '../scripts/build-site.mjs';

test('the build inserts the experience styles in the head and script before the closing body', () => {
  const input = '<!doctype html><html><head><title>Test</title></head><body><main></main></body></html>';
  const output = injectExperienceLayer(input);
  assert.ok(output.indexOf('zip-lens-experience-styles') < output.indexOf('</head>'));
  assert.ok(output.indexOf('zip-lens-experience-script') > output.indexOf('<body>'));
  assert.ok(output.indexOf('zip-lens-experience-script') < output.indexOf('</body>'));
  assert.match(output, /Two ways to explore Zip Lens/);
});

test('the two views classify core content sections and retain common tools', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  for (const section of ['placestory','act','assist','officials','hope']) assert.match(source, new RegExp(section + ":'glance'"));
  for (const section of ['compare','dashboards','trends','money','works','history','accountability','data','layers','policy']) assert.match(source, new RegExp(section + ":'explorer'"));
  for (const section of ['settings','glossary','feedback','method','about']) assert.match(source, new RegExp("'" + section + "'"));
  assert.match(source, /data-zl-view-choice="explorer"/);
  assert.match(source, /window\.history\.pushState/);
});

test('the original content remains the authority for attribution, methods and privacy', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(page, /© 2026 Amy Smith/);
  assert.match(page, /privacy/i);
  assert.match(page, /margin of error/i);
});
