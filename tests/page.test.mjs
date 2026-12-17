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


test('Tallahassee cleanup: one sample remains and other national ZCTAs are searchable', () => {
  const samples = JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8')).zips;
  assert.deepEqual(samples.filter(d => d.place === 'Tallahassee, FL').map(d => d.z), ['32304']);
  const source = readFileSync(join(root, 'src', 'index.template.html'), 'utf8');
  const shard = JSON.parse(readFileSync(join(root, 'data', 'zcta', '323.json'), 'utf8'));
  assert.doesNotMatch(source, /BLOCKED_ZIPS/);
  assert.ok(shard.z['32305'], '32305 remains in the national Census ZCTA shard');
  assert.ok(shard.z['32312'], '32312 remains in the national Census ZCTA shard');
});
