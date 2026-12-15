// Builds dist/index.html from the page template plus the data files.
// Run with: npm run build
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Keeps JSON safe to place inside a <script> tag.
export function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// The template keeps the Google Fonts stylesheet link so the selected Source Serif 4
// and Inter typefaces remain consistent in production and preview builds.

// Reads the survey year from data/zips.json, for example "ACS 2024 5-year estimates" gives 2024.
// The refresh script updates that line when a newer Census release comes out, so the page follows it.
export function acsYear(zipsFile) {
  const m = /ACS (\d{4}) 5-year/.exec(zipsFile && zipsFile.vintage || '');
  return m ? Number(m[1]) : null;
}

// A five-year estimate named for 2024 covers 2020 to 2024.
export const acsPeriod = year => `${Number(year) - 4} to ${year}`;

// The day the Census figures were last pulled from the Census API, from the "source" line in data/zips.json,
// for example "... refreshed 2026-12-10." gives "2026-12-10". The refresh script rewrites that line on every run.
export function censusRefreshed(zipsFile) {
  const m = /refreshed (\d{4}-\d{2}-\d{2})/.exec(zipsFile && zipsFile.source || '');
  return m ? m[1] : null;
}

// Formats the all-ZIP data refresh date from data/zcta/meta.json.
export function dataRefreshed(meta) {
  const value = meta && meta.refreshed;
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value || '')) return null;
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
}

// Puts the survey year into the page wherever the template says __ACS_YEAR__ or __ACS_PERIOD__,
// the Census refresh date wherever it says __CENSUS_REFRESHED__, and the complete data refresh
// date wherever it says __DATA_REFRESHED__.
export function fillYears(template, zipsFile, zmeta = zctaMeta()) {
  if (template.includes('__CENSUS_REFRESHED__')) {
    const day = censusRefreshed(zipsFile);
    if (!day) throw new Error('data/zips.json needs a "source" line that ends "refreshed YYYY-MM-DD." (the refresh script writes it).');
    template = template.replaceAll('__CENSUS_REFRESHED__', day);
  }
  if (template.includes('__DATA_REFRESHED__')) {
    const day = dataRefreshed(zmeta);
    if (!day) throw new Error('data/zcta/meta.json needs a valid "refreshed" date in YYYY-MM-DD format.');
    template = template.replaceAll('__DATA_REFRESHED__', day);
  }
  if (!/__ACS_(YEAR|PERIOD)__/.test(template)) return template;
  const year = acsYear(zipsFile);
  if (!year) throw new Error('data/zips.json needs a "vintage" line such as "ACS 2024 5-year estimates".');
  return template.replaceAll('__ACS_YEAR__', String(year)).replaceAll('__ACS_PERIOD__', acsPeriod(year));
}

// Facts about the "any ZIP code" files in data/zcta/ (written by scripts/refresh-all-zips.mjs), or null before the first run.
export function zctaMeta() {
  const f = join(root, 'data', 'zcta', 'meta.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
}

export function buildPage(template, zipsFile, map, site = {}, states = JSON.parse(readFileSync(join(root, 'data', 'states.json'), 'utf8')), es = JSON.parse(readFileSync(join(root, 'data', 'es.json'), 'utf8')), zmeta = zctaMeta()) {
  for (const key of ['__ZIPS__', '__MAPDATA__', '__STATES__', '__ES__', '__SITE__']) {
    if (!template.includes(key)) throw new Error('The template is missing the ' + key + ' placeholder.');
  }
  const html = fillYears(template, zipsFile, zmeta)
    .replace('__ZIPS__', () => safeJson(zipsFile.zips))
    .replace('__MAPDATA__', () => safeJson(map))
    .replace('__STATES__', () => safeJson(states))
    .replace('__ES__', () => safeJson(es))
    .replace('__SITE__', () => safeJson(site))
    .replace('__ZCTA_META__', () => safeJson(zmeta)) + analyticsTag(site);
  return html;
}

// Add the two-experience interface after building the original page.
// The source template and public data remain the content authority.
export function injectExperienceLayer(html) {
  // The original GitHub Pages source is intentionally an HTML fragment:
  // it contains the page's <style> block and <main>, but no head/body wrapper.
  if (!html.includes('</style>') || !html.includes('</main>')) {
    throw new Error('The Zip Lens page needs its original style block and main content before interface enhancements can be added.');
  }
  const css = readFileSync(join(root, 'src', 'experience.css'), 'utf8');
  const js = readFileSync(join(root, 'src', 'experience.js'), 'utf8');
  const comparisonJs = readFileSync(join(root, 'src', 'comparison.js'), 'utf8');
  const style = '<style id="zip-lens-experience-styles">\n' + css + '\n</style>';
  const script = '<script id="zip-lens-experience-script">\n' + js + '\n</script>' + '\n<script id="zip-lens-comparison-script">\n' + comparisonJs + '\n</script>';
  const styled = html.replace('</style>', '</style>' + '\n' + style);
  return styled + '\n' + script + '\n';
}

// Optional cookie-free page counter. Off unless data/site.json has a GoatCounter code.
export function analyticsTag(site = {}) {
  const code = typeof site.goatcounter === 'string' ? site.goatcounter.trim() : '';
  if (!/^[a-z0-9-]{2,40}$/.test(code)) return '';
  return '\n<script data-goatcounter="https://' + code + '.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const template = readFileSync(join(root, 'src', 'index.template.html'), 'utf8');
  const zipsFile = JSON.parse(readFileSync(join(root, 'data', 'zips.json'), 'utf8'));
  const map = JSON.parse(readFileSync(join(root, 'data', 'map.json'), 'utf8'));
  const site = JSON.parse(readFileSync(join(root, 'data', 'site.json'), 'utf8'));
  // Three builds from one template:
  //   npm run build             dist/        for GitHub Pages: Google Fonts and the PowerPoint library are loaded as needed.
  //   node scripts/build-site.mjs --standalone   standalone/   a copy to open from your own computer (loads Google Fonts).
  //   node scripts/build-site.mjs --preview      preview/      for a viewer that blocks downloads: export buttons become a note.
  const mode = process.argv.includes('--preview') ? 'preview' : process.argv.includes('--standalone') ? 'standalone' : 'dist';
  const settings = mode === 'preview' ? { ...site, exports: false } : site;
  const html = injectExperienceLayer(buildPage(template, zipsFile, map, settings));
  const outDir = join(root, mode);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);
  const copy = (from, to) => { mkdirSync(dirname(join(outDir, to)), { recursive: true }); copyFileSync(from, join(outDir, to)); };
  const nm = join(root, 'node_modules');
  // The PowerPoint export loads this file from the same folder. It is copied from the installed packages.
  if (mode !== 'preview' && existsSync(join(nm, 'pptxgenjs', 'dist', 'pptxgen.bundle.js'))) {
    copy(join(nm, 'pptxgenjs', 'dist', 'pptxgen.bundle.js'), 'vendor/pptxgen.bundle.js');
    if (existsSync(join(nm, 'pptxgenjs', 'LICENSE'))) copy(join(nm, 'pptxgenjs', 'LICENSE'), 'vendor/PPTXGENJS-LICENSE.txt');
  }
  if (mode === 'dist') {
    // The "any ZIP code" files. The page downloads one of them when someone types a ZIP outside the 20 samples.
    const zdir = join(root, 'data', 'zcta');
    if (existsSync(zdir)) for (const f of readdirSync(zdir)) if (/^\d{3}\.json$/.test(f)) copy(join(zdir, f), 'zcta/' + f);
    const comparisonDir = join(root, 'data', 'comparison');
    if (existsSync(comparisonDir)) for (const f of readdirSync(comparisonDir)) if (f === 'meta.json' || /^\d{3}\.json$/.test(f)) copy(join(comparisonDir, f), 'comparison/' + f);
  }
  console.log(`Built ${mode}/index.html (${html.length.toLocaleString('en-US')} bytes, ${zipsFile.zips.length} ZIP codes).`);
}
