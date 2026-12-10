import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const es = JSON.parse(readFileSync(join(root, 'data', 'es.json'), 'utf8'));
const tags = (s) => (s.match(/<[^>]+>/g) || []).join('|');
const slots = (s) => (s.match(/\{\d+\}/g) || []).sort().join(',');

test('the Spanish dictionary parses and is not empty', () => {
  assert.ok(Object.keys(es).length > 1000);
});

test('every Spanish entry keeps its HTML tags and {n} slots', () => {
  const bad = [];
  for (const [k, v] of Object.entries(es)) {
    if (typeof v !== 'string' || !v.trim()) bad.push('empty: ' + k.slice(0, 60));
    else if (tags(k) !== tags(v)) bad.push('tags: ' + k.slice(0, 60));
    else if (slots(k) !== slots(v)) bad.push('slots: ' + k.slice(0, 60));
  }
  assert.deepEqual(bad.slice(0, 5), []);
});
