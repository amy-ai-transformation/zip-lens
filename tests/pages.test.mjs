import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPage, shapeForPage, sectionMap, injectExperienceLayer } from '../scripts/build-site.mjs';
import { allPages, rootFor, VIEWS } from '../src/pages.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const template = read('src/index.template.html');
const full = buildPage(template, JSON.parse(read('data/zips.json')), JSON.parse(read('data/map.json')), {});
const where = sectionMap(template);
const hiddenIds = html => [...html.matchAll(/<section hidden[^>]*\bid="([^"]+)"/g)].map(m => m[1]);

test('each built page shows only its own sections and hides the rest', () => {
  const everySection = [...template.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(m => m[1]).filter(id => id !== 'settings');
  for (const page of allPages()) {
    const html = shapeForPage(full, page, 'https://example.test/zip-lens/');
    const hidden = new Set(hiddenIds(html));
    for (const id of everySection) assert.equal(hidden.has(id), !page.sections.includes(id), `${page.slug || '/'}: section ${id}`);
    assert.match(html, new RegExp('<title>' + page.title.replace(/&/g, '&amp;') + ' \\| Zip Lens</title>'));
    assert.ok(html.includes('<link rel="canonical" href="https://example.test/zip-lens/' + (page.slug ? page.slug + '/' : '') + '">'));
    assert.ok(html.includes('window.ZL_ROOT=' + JSON.stringify(rootFor(page.slug))));
  }
});

test('the shared About and Help sections are the same content on a page in each view', () => {
  const abouts = Object.values(VIEWS).map(v => v.pages.find(p => p.key === 'about'));
  assert.equal(abouts.length, 2);
  assert.deepEqual(abouts[0].sections, abouts[1].sections);
  for (const page of abouts) {
    const html = shapeForPage(full, page, 'https://example.test/');
    assert.equal((html.match(/id="creator-rights"/g) || []).length, 1);
    assert.equal((html.match(/<h3>Privacy<\/h3>/g) || []).length, 1);
  }
});

test('the Research page carries the CSV export and Community pages do not load it', () => {
  const research = allPages().find(p => p.sections.includes('export'));
  assert.equal(research.view, 'research');
  const exportJs = read('src/research-export.js');
  const withExport = injectExperienceLayer(shapeForPage(full, research, 'https://example.test/'), { page: research, where, exportJs });
  assert.match(withExport, /zip-lens-research-export/);
  assert.match(withExport, /data-csv="profile"/);
  assert.doesNotMatch(withExport, /data-csv="dashboard"/);
  const community = allPages().find(p => p.view === 'community' && p.key === 'lookup');
  const without = injectExperienceLayer(shapeForPage(full, community, 'https://example.test/'), { page: community, where, exportJs: '' });
  assert.doesNotMatch(without, /zip-lens-research-export/);
});

test('CSV export keeps margins of error, sources and caveats with the numbers', () => {
  const js = read('src/research-export.js');
  assert.match(js, /Margin of error \(90%, Census\)/);
  assert.match(js, /Range low \(95%, CDC\)/);
  assert.match(js, /ZIP Code Tabulation Areas approximate ZIP codes/);
  assert.match(js, /\\ufeff/);
  assert.match(js, /\[\",\\n\\r\]/);
});

test('every id a link can point to resolves to a page, and legacy help anchors land on Help', () => {
  for (const id of ['faq', 'accessibility', 'feedback', 'glossary', 'creator-rights', 'method', 'downloads', 'trends', 'scams', 'act']) {
    assert.ok(where[id] && where[id].length, `no page for #${id}`);
  }
  assert.ok(where.faq.every(w => w.slug === 'about' || w.slug === 'research/about'));
  const hrefs = [...template.matchAll(/href="#([A-Za-z][\w-]*)"/g)].map(m => m[1]);
  for (const id of new Set(hrefs)) assert.ok(where[id] || /^zip-/.test(id) || id === 'top', `link to #${id} has no page`);
});

test('pages in folders reach the site root for data files', () => {
  assert.equal(rootFor(''), '');
  assert.equal(rootFor('compare'), '../');
  assert.equal(rootFor('research/data'), '../../');
  assert.match(template, /\(window\.ZL_ROOT \|\| ''\) \+ 'zcta\//);
  assert.match(read('src/comparison.js'), /ZL_ROOT/);
});

test('accessibility is its own control; role and lens pickers and the tour are gone', () => {
  const source = read('src/experience.js');
  assert.match(source, /function createAccessibility\(\)/);
  assert.match(source, /id='zl-a11y-btn'/);
  assert.doesNotMatch(template, /id="tourbtn"|id="tourhint"|class="tourcard"|One-minute tour|one-minute tour/);
  assert.doesNotMatch(template, /<label class="lab" for="role"/);
  assert.doesNotMatch(template, /data-i18n="lens_label"/);
  assert.match(template, /<section id="settings" aria-label="Accessibility">/);
  // Community reads as "my own community", Research as researcher.
  assert.match(source, /PAGE\.view==='research'\?'res':'self'/);
});

test('typed two-ZIP compare is on both Compare pages only, and Research wording does not say "your community"', () => {
  const zc = read('src/zip-compare.js');
  assert.match(zc, /getElementById\('compare'\)/);
  assert.match(zc, /Compare two ZIP codes/);
  const build = read('scripts/build-site.mjs');
  assert.match(build, /page\.sections\.includes\('compare'\) \? zipCompareSource/);
  const exp = read('src/experience.js');
  assert.match(exp, /researchCopy/);
  assert.match(exp, /zipLabel:'Look up a ZIP code'/);
});

test('the Census key is only read from the environment, never written to a page or file', () => {
  const flow = read('.github/workflows/refresh-and-publish.yml');
  assert.match(flow, /build-five-year-comparison\.mjs/);
  assert.match(flow, /\$\{\{ secrets\.CENSUS_API_KEY \}\}/);
  for (const f of ['src/index.template.html', 'src/experience.js', 'src/zip-compare.js', 'src/comparison.js', 'src/research-export.js']) {
    assert.doesNotMatch(read(f), /CENSUS_API_KEY|[?&]key=[0-9a-f]{20,}/i, f + ' must not hold the Census key');
  }
});

test('every page without its own lookup gets a ZIP box that shows a short answer and links on', () => {
  const exp = read('src/experience.js');
  assert.match(exp, /function createZipBar\(\)/);
  assert.match(exp, /if \(hasLookup\) createHomeSearch\(\); else createZipBar\(\);/);
  assert.match(exp, /renderZipBar\(\);\s*\n\s*renderCompareLink\(\);\s*\n\s*if\(shouldScroll\)/);
  assert.match(exp, /typeof lookup==='function'/);
});

test('neither view shows a place story, the sample-place map or the how-to-read block on the profile', () => {
  assert.deepEqual(VIEWS.community.pages[0].sections, ['lookup', 'zipdata']);
  assert.deepEqual(VIEWS.research.pages[0].sections, ['lookup', 'zipdata']);
  const exp = read('src/experience.js');
  assert.match(exp, /function hideForCommunity\(\)/);
  assert.match(exp, /\['zlayers','scatter','tbl'\]/);
  assert.ok(!/zl-map-summary'\)|wrapInDetails\(document.getElementById\('zlayers'\)/.test(exp), 'the geography block is not built');
  assert.ok(!VIEWS.community.pages.flatMap(p => p.sections).includes('placestory'));
});

test('scams and predatory loans are a Community page, not Research; audits stay in Research', () => {
  const community = VIEWS.community.pages.flatMap(p => p.sections);
  const research = VIEWS.research.pages.flatMap(p => p.sections);
  assert.ok(community.includes('scams') && !research.includes('scams'));
  assert.ok(research.includes('accountability') && !community.includes('accountability'));
});
