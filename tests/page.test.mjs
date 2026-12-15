import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { buildPage } from '../scripts/build-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('the built page has valid JavaScript and no leftover placeholders', () => {
  const html = buildPage(
    readFileSync(join(root, 'src', 'index.template.html'), 'utf8'),
    JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8')),
    JSON.parse(readFileSync(join(root, 'data', 'map.json'), 'utf8')),
    JSON.parse(readFileSync(join(root, 'data', 'site.json'), 'utf8'))
  );
  assert.ok(!html.includes('__ZIPS__') && !html.includes('__MAPDATA__') && !html.includes('__SITE__'));
  const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
  assert.doesNotThrow(() => new vm.Script(script));
});


test('Tallahassee cleanup: only 32304 remains and the other two ZIPs are blocked', () => {
  const samples = JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8')).zips;
  assert.deepEqual(samples.filter(d => d.place === 'Tallahassee, FL').map(d => d.z), ['32304']);
  const source = readFileSync(join(root, 'src', 'index.template.html'), 'utf8');
  assert.match(source, /const BLOCKED_ZIPS = new Set\(\['32305', '32312'\]\)/);
  assert.match(source, /if \(BLOCKED_ZIPS\.has\(v\)\)/);
  assert.doesNotMatch(source, /'32305':\[19\.5,17\.6/);
  assert.doesNotMatch(source, /'32312':\[13\.5,12\.1/);
  assert.doesNotMatch(source, /'32312':\{uni:/);
  assert.doesNotMatch(source, /'32305':'Leon County, FL'|'32312':'Leon County, FL'/);
});
