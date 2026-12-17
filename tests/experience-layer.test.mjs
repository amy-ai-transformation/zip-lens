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
  assert.match(output, /Enter a U\.S\. ZIP code/);
  assert.match(output, /Community View/);
  assert.match(output, /Research &amp; Academic View/);
  assert.match(output, /zip-lens-comparison-script/);
});

test('the redesign separates everyday and research audiences while preserving every existing section', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  const expectedDestinations = ['community-overview','compare-change','action-center','research-evidence','data-methods'];
  for (const destination of expectedDestinations) assert.match(source, new RegExp("id:'" + destination + "'"));
  const expectedSections = ['lookup','placestory','compare','dashboards','trends','act','assist','officials','faq','accessibility','feedback','about','lenses','opportunity-atlas','hope','works','history','accountability','money','policy','data','layers','method','glossary','community-guide'];
  for (const section of expectedSections) assert.match(source, new RegExp("'" + section + "'"));
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const mainSections = [...page.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]).filter(id => id !== 'settings');
  for (const section of mainSections) assert.ok(expectedSections.includes(section), `Existing section ${section} is not assigned to an audience.`);
  assert.match(source, /function createHomeSearch\(\)/);
  assert.match(source, /function organizeDestinations\(\)/);
  assert.match(source, /function organizeReadout\(\)/);
  assert.match(source, /createSettingsDisclosure\(\)/);
  assert.match(source, /function setView\(view\)/);
  assert.match(source, /function applyView\(\)/);
  assert.match(source, /data-zl-view-choice/);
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

test('redesign exposes separate everyday and research entry points', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /Community View/);
  assert.match(source, /Research &amp; Academic View/);
  assert.match(source, /function createViewSelector\(\)/);
  assert.match(source, /function setView\(view\)/);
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
  assert.match(source, /#zip-\\d\{5\}.*?community-overview/);
  assert.match(source, /sections\.includes\(hash\.slice\(1\)\)/);
});
test('switching back to Community View replaces a research-only deep link with a visible destination', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  assert.match(source, /const destinationWillBeHidden=hashDestination&&!hashDestination\.sections\.some\(id=>!isResearchOnly\(id\)\)/);
  assert.match(source, /if\(nextView==='community'&&\(isResearchOnly\(currentHash\)\|\|destinationWillBeHidden\)\)\{\s*window\.history\.replaceState\(null,'','#community-overview'\);/);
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


test('the refreshed audience selector explains who each view is for and keeps the ZIP search immediately after it', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/experience.css', import.meta.url), 'utf8');
  assert.match(source, /Choose how you want to explore the data/);
  assert.match(source, /For residents, families, students and community groups/);
  assert.match(source, /For researchers, educators, analysts and policy teams/);
  assert.match(source, /title:\{en:'Research & Evidence',es:'Investigación y evidencia'\}/);
  assert.match(source, /title:\{en:'Data & Methodology',es:'Datos y metodología'\}/);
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


test('community visitors can reach the FAQ, accessibility guidance, feedback and About without entering Research View', () => {
  const source = readFileSync(new URL('../src/experience.js', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(source, /id:'data-methods'.*?sections:\[[^\]]*'faq'.*?'accessibility'.*?'feedback'.*?'about'/s);
  assert.doesNotMatch(source, /const researchOnlySections=\[[^\]]*'faq'[^\]]*\]/);
  assert.doesNotMatch(source, /const researchOnlySections=\[[^\]]*'accessibility'[^\]]*\]/);
  for (const id of ['faq','accessibility']) assert.match(page, new RegExp('<section id="' + id + '"'));
  assert.match(page, /Full screen-reader and assistive-technology testing is still in progress/);
  assert.match(page, /href="#faq"/);
  assert.match(page, /href="#accessibility"/);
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
  assert.match(experience, /'opportunity-atlas'/);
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
