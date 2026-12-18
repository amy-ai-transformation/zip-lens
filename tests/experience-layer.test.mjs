import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { injectExperienceLayer } from '../scripts/build-site.mjs';
import { VIEWS, allPages } from '../src/pages.mjs';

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
  assert.match(output, /Enter a U\.S\. ZIP code/);
  assert.match(output, /zip-lens-comparison-script/);
});

test('every section is assigned to a page in at least one view, and nothing is left out', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const mainSections = [...page.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]).filter(id => id !== 'settings');
  const assigned = new Set(allPages().flatMap(p => p.sections));
  for (const section of mainSections) assert.ok(assigned.has(section), `Section ${section} is not on any page.`);
  for (const id of assigned) assert.ok(mainSections.includes(id), `The page map lists ${id} but the template has no such section.`);
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  for (const fn of ['createHomeSearch', 'organizeReadout', 'createViewSelector', 'renderNavigation', 'routeHash']) assert.match(source, new RegExp('function ' + fn + '\\('));
  assert.match(source, /createSettingsDisclosure\(\)/);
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

test('Community and Research are separate sets of pages with a short menu each', () => {
  assert.deepEqual(Object.keys(VIEWS), ['community', 'research']);
  for (const [name, view] of Object.entries(VIEWS)) {
    assert.ok(view.pages.length >= 4 && view.pages.length <= 6, `${name} menu should stay short`);
    assert.equal(new Set(view.pages.map(p => p.slug)).size, view.pages.length);
    assert.ok(view.pages.some(p => p.key === 'about'), `${name} has a Help and About page`);
    assert.ok(view.pages[0].sections.includes('lookup'), `${name} opens on the ZIP lookup`);
  }
  assert.ok(VIEWS.research.pages.some(p => p.sections.includes('export')), 'Research has the CSV export');
  assert.ok(!VIEWS.community.pages.some(p => p.sections.includes('export')), 'Community does not carry the export');
});

test('ACS estimate reliability details remain available alongside the two-view experience', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/experience.css', import.meta.url), 'utf8');
  assert.match(page, /function estimateReliability\(d\)/);
  assert.match(page, /90% confidence interval/);
  assert.match(page, /coefficient of variation/);
  assert.match(css, /\.zl-estimate-reliability/);
});
test('ZIP profile links follow the visitor from page to page', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /#zip-\\d\{5\}/);
  assert.match(source, /const zipHash=|const zipHash =/);
  assert.match(source, /urlFor\(p\.slug, zipHash\(\)\)/);
});

test('a link to a section on another page opens that page', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /function pageForTarget\(id\)/);
  assert.match(source, /list\.find\(p => p\.view === PAGE\.view\) \|\| list\[0\]/);
  assert.match(source, /\[data-goto\]/);
});

test('the page includes standard search-engine and social-sharing metadata', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.ok(page.includes('<title>Zip Lens | Economic Well-Being &amp; Anti-Poverty Action</title>'));
  assert.match(page, /<meta name="description" content="Explore U\.S\. community data on poverty, income, housing and health\./);
  assert.match(page, /<link rel="canonical" href="https:\/\/amy-ai-transformation\.github\.io\/zip-lens\/">/);
  assert.match(page, /<meta name="robots" content="index,follow">/);
  assert.match(page, /<meta property="og:title"/);
  assert.match(page, /<meta property="og:description"/);
  assert.match(page, /<meta name="twitter:card" content="summary">/);
});


test('the view selector says who each view is for and the ZIP search follows it', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/experience.css', import.meta.url), 'utf8');
  const pages = readFileSync(new URL('../src/pages.mjs', import.meta.url), 'utf8');
  assert.match(pages, /For residents, families and community groups/);
  assert.match(pages, /For researchers, educators, analysts and policy teams/);
  assert.match(source, /anchor=hero\.querySelector\('\.zl-view-switcher'\)/);
  assert.match(css, /\.zl-view-options\s*\{/);
  assert.match(css, /--violet:\s*#47766F/i);
  assert.match(css, /\.hero\s*\{/);
});

test('the fixed upstream image-size override is locked and enforced by CI', () => {
  const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  const workflow = readFileSync(new URL('../.github/workflows/validate.yml', import.meta.url), 'utf8');
  assert.equal(packageJson.overrides['image-size'], '2.1.0');
  assert.equal(lock.packages['node_modules/image-size'].version, '2.1.0');
  assert.match(workflow, /npm audit --audit-level=high/);
  assert.match(workflow, /npm ls image-size/);
});


test('help is one merged section and About is written once, both reachable from either view', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  for (const view of Object.values(VIEWS)) {
    const about = view.pages.find(p => p.key === 'about');
    assert.deepEqual(about.sections, ['help', 'about']);
  }
  for (const id of ['faq', 'accessibility', 'feedback', 'glossary']) assert.match(page, new RegExp('id="' + id + '"'));
  assert.doesNotMatch(page, /<section id="(faq|accessibility|feedback|glossary)"/);
  assert.match(page, /Full screen-reader and assistive-technology testing is still in progress/);
  assert.equal((page.match(/All rights reserved in original human-authored project materials to the extent protected by applicable law/g) || []).length, 1);
  assert.equal((page.match(/<h3>Privacy<\/h3>/g) || []).length, 1);
  assert.equal((page.match(/id="creator-rights"/g) || []).length, 1);
  assert.equal((page.match(/What to check before you go/g) || []).length, 1);
});

test('homepage branding, tagline and ZIP search labels are distinct and consistent', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /heroTitle:'Economic well-being in your community'/);
  assert.match(source, /heroLede:'Understand your community\. See what’s changing\. Find a way forward\.'/);
  assert.match(source, /zipLabel:'Find your community'/);
  assert.match(source, /zipFieldLabel:'Enter a U\.S\. ZIP code'/);
  assert.match(source, /if\(title\)title\.textContent=t\.heroTitle/);
  assert.match(source, /zipInputLabel\.textContent=t\.zipFieldLabel/);
  const css = readFileSync(new URL('../src/experience.css', import.meta.url), 'utf8');
  assert.ok(source.includes("es:{"));
  assert.ok(source.includes("heroTitle:'Bienestar económico en su comunidad'"));
  assert.ok(source.includes("heroLede:'Comprenda su comunidad. Vea qué está cambiando. Encuentre un camino a seguir.'"));
  assert.ok(source.includes("zipLabel:'Encuentre su comunidad'"));
  assert.ok(source.includes("zipFieldLabel:'Ingrese un código postal de EE. UU.'"));
  assert.ok(!css.includes("UNDERSTANDING AMERICA, ONE ZIP CODE AT A TIME."));
});


test('three source-backed research explorers, creator attribution, privacy and portfolio links are present', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const experience = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  const rights = readFileSync(new URL('../RIGHTS_AND_PERMISSIONS.md', import.meta.url), 'utf8');
  assert.match(page, /id="opportunity-atlas"/);
  assert.match(page, /National Opportunity &amp; Innovation Atlas/);
  assert.match(page, /Housing &amp; Community Stability Explorer/);
  assert.match(page, /Workforce Transition &amp; Skills Pathways Explorer/);
  assert.match(page, /not yet a unified live-data feed/);
  assert.match(page, /recipient mailing address is not necessarily the place where funded work happens/);
  assert.match(page, /AI exposure or task automation potential does not prove/);
  assert.ok(allPages().some(p => p.sections.includes('opportunity-atlas')));
  assert.match(page, /id="creator-rights"/);
  assert.match(page, /Amy Smith/);
  assert.match(page, /GitHub Pages/);
  assert.match(page, /Google Fonts/);
  assert.match(page, /https:\/\/amy-ai-transformation\.github\.io\/amy-ai-transformation\//);
  assert.match(page, /https:\/\/www\.linkedin\.com\/in\/amy-smithfl2026\//);
  assert.match(rights, /No general open-source license or other permission is granted/);
  assert.match(rights, /GitHub's Terms of Service permit users to view and fork public repositories/);
  assert.match(rights, /Copyright does not protect facts, ideas, concepts, methods, systems, processes, formulas or discoveries/);
});
