import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildPage } from '../scripts/build-site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = buildPage(
  readFileSync(join(root, 'src', 'index.template.html'), 'utf8'),
  JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8')),
  JSON.parse(readFileSync(join(root, 'data', 'map.json'), 'utf8')),
  JSON.parse(readFileSync(join(root, 'data', 'site.json'), 'utf8'))
);

// Planning notes are kept outside the project. None of them may reach the published page.
test('the published page carries no working notes or build-status language', () => {
  const banned = [
    'roadmap', 'todo:', 'prototype', 'next to build', 'not connected yet',
    'the final build', 'phase 0', 'phase 1', 'phase 2', 'i read', 'i did not', 'i have not',
    'lorem', 'census_api_key', 'needs a census key', 'work in progress'
  ];
  const text = html.toLowerCase();
  for (const word of banned) {
    assert.ok(!text.includes(word), 'working-note phrase found in the page: ' + word);
  }
});

test('no encyclopedia that anyone can edit is cited', () => {
  assert.ok(!/wikipedia|wikiwand/i.test(html));
});

test('planning notes and discussion are not part of the project', () => {
  assert.ok(!existsSync(join(root, 'notes')));
  assert.ok(!existsSync(join(root, 'ROADMAP.md')));
});
