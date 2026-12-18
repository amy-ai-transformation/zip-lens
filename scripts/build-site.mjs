// Builds dist/index.html from the page template plus the data files.
// Run with: npm run build
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { writeAll as writeDownloads } from './build-downloads.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { VIEWS, allPages, rootFor } from '../src/pages.mjs';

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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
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

// Add the page layer (menu, view links, search, display settings) after building the original page.
// The source template and public data remain the content authority.
// With a page context ({ page, where }) the script also learns which page it is and where every section lives.
export function injectExperienceLayer(html, ctx) {
  // The original GitHub Pages source is intentionally an HTML fragment:
  // it contains the page's <style> block and <main>, but no head/body wrapper.
  if (!html.includes('</style>') || !html.includes('</main>')) {
    throw new Error('The Zip Lens page needs its original style block and main content before interface enhancements can be added.');
  }
  const css = readFileSync(join(root, 'src', 'experience.css'), 'utf8');
  const js = readFileSync(join(root, 'src', 'experience.js'), 'utf8');
  const comparisonJs = readFileSync(join(root, 'src', 'comparison.js'), 'utf8');
  const style = '<style id="zip-lens-experience-styles">\n' + css + '\n</style>';
  let boot = '';
  if (ctx) {
    const site = { views: Object.fromEntries(Object.entries(VIEWS).map(([id, v]) => [id, { label: v.label, description: v.description, pages: v.pages.map(({ slug, key, label, footer }) => ({ slug, key, label, footer: !!footer })) }])), where: ctx.where };
    const page = { view: ctx.page.view, key: ctx.page.key, slug: ctx.page.slug, title: ctx.page.title, sections: ctx.page.sections };
    boot = '<script id="zip-lens-page-boot">\nwindow.ZL_ROOT=' + JSON.stringify(rootFor(ctx.page.slug)) + ';window.ZL_INDEX=' + JSON.stringify(ctx.linkIndex ? 'index.html' : '') + ';window.ZL_PAGE=' + safeJson(page) + ';window.ZL_SITE=' + safeJson(site) + ';\n</script>\n';
  }
  const exportJs = ctx && ctx.exportJs ? '\n<script id="zip-lens-research-export">\n' + ctx.exportJs + '\n</script>' : '';
  // Preview only: the artifact host takes a handful of files, so the preview ships the all-ZIP data as ten bundles (one per first
  // digit) and this loader reads from them. The live site does not include this script and reads zcta/NNN.json as before.
  const previewShim = '';
  // The preview reads the ZIP data from the ten bundles. The swap is made in the page's own loader (not by a later script),
  // so a ZIP carried in the address is read the same way as a typed one from the first moment.
  const LOADER_OLD = "if (!ZFILES[k]) ZFILES[k] = fetch((window.ZL_ROOT || '') + 'zcta/' + k + '.json').then(r => { if (r.status === 404) return {f:[], z:{}}; if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete ZFILES[k]; throw e; });";
  const LOADER_BUNDLE = "if (!ZFILES[k]) { window.ZL_BUNDLES = window.ZL_BUNDLES || {}; const d = k[0]; if (!window.ZL_BUNDLES[d]) window.ZL_BUNDLES[d] = fetch((window.ZL_ROOT || '') + 'zcta/bundle-' + d + '.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete window.ZL_BUNDLES[d]; throw e; }); ZFILES[k] = window.ZL_BUNDLES[d].then(b => b[k] || {f:[], z:{}}).catch(e => { delete ZFILES[k]; throw e; }); }";
  if (ctx && ctx.previewBundles) {
    if (!html.includes(LOADER_OLD)) throw new Error('The page loader changed; update the preview bundle swap in build-site.mjs');
    html = html.replace(LOADER_OLD, () => LOADER_BUNDLE);
  }
  const referencesJs = ctx && ctx.referencesJs ? '\n<script id="zip-lens-references">\n' + ctx.referencesJs + '\n</script>' : '';
  const downloadsJs = ctx && ctx.downloadsJs ? '\n<script id="zip-lens-downloads">\n' + ctx.downloadsJs + '\n</script>' : '';
  const benchmarksJs = ctx && ctx.benchmarksJs ? '\n<script id="zip-lens-benchmarks">\n' + ctx.benchmarksJs + '\n</script>' : '';
  const zipCompareJs = ctx && ctx.zipCompareJs ? '\n<script id="zip-lens-zip-compare">\n' + ctx.zipCompareJs + '\n</script>' : '';
  const script = boot + '<script id="zip-lens-experience-script">\n' + js + '\n</script>' + '\n<script id="zip-lens-comparison-script">\n' + comparisonJs + '\n</script>' + previewShim + zipCompareJs + benchmarksJs + downloadsJs + referencesJs + exportJs;
  const styled = html.replace('</style>', '</style>' + '\n' + style);
  return styled + '\n' + script + '\n';
}

// Hides every section that belongs to another page, and points the page's title and address at itself.
export function shapeForPage(html, page, baseUrl) {
  const keep = new Set(page.sections.concat(['settings']));
  let out = html.replace(/<section\b([^>]*?)\bid="([^"]+)"/g, (m, pre, id) => (keep.has(id) ? m : '<section hidden' + pre + 'id="' + id + '"'));
  const url = baseUrl + (page.slug ? page.slug + '/' : '');
  if (!/^\s*<!DOCTYPE/i.test(out)) out = '<!DOCTYPE html>\n<html lang="en">\n' + out;
  // The way back to the site root must exist before the page script runs: a #zip-12345 link looks up data files at load.
  out = out.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>window.ZL_ROOT=' + JSON.stringify(rootFor(page.slug)) + ';window.ZL_VIEW=' + JSON.stringify(page.view) + ';(function(){var e=document.documentElement;e.setAttribute("data-zl-view",window.ZL_VIEW);e.setAttribute("data-zl-zip",(window.ZL_VIEW==="community"||'+JSON.stringify(['lookup','compare','data'].includes(page.key))+')&&!/^#zip-\\d{5}$/.test(location.hash)?"none":"set");})();</script>');
  out = out.replace(/<title>[^<]*<\/title>/, '<title>' + page.title.replace(/&/g, '&amp;') + ' | Zip Lens</title>')
    .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + url + '">')
    .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + url + '">');
  return out;
}

// Which pages each section (and each fixed id inside it) can be found on, so a link to a section on another page can find it.
export function sectionMap(template) {
  const where = {};
  const add = (id, p) => { (where[id] = where[id] || []).push({ view: p.view, slug: p.slug }); };
  for (const p of allPages()) {
    for (const sid of p.sections) {
      const m = new RegExp('<section\\b[^>]*\\bid="' + sid + '"[\\s\\S]*?\\n</section>').exec(template);
      if (!m) throw new Error('The page map lists section "' + sid + '" but the template has no such section.');
      const ids = new Set([sid]);
      for (const x of m[0].matchAll(/\bid="([A-Za-z][\w-]*)"/g)) ids.add(x[1]);
      for (const id of ids) if (!where[id] || !where[id].some(w => w.slug === p.slug)) add(id, p);
    }
  }
  return where;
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
  const linked = process.argv.includes('--linked-preview'); // pages link to index.html files, for hosts with no folder defaults
  const mode = linked ? 'preview-pages' : process.argv.includes('--preview') ? 'preview' : process.argv.includes('--standalone') ? 'standalone' : 'dist';
  const settings = mode === 'preview' ? { ...site, exports: false } : site;
  const baseUrl = process.env.ZIP_LENS_BASE_URL || 'https://amy-ai-transformation.github.io/zip-lens/';
  const outDir = join(root, mode);
  mkdirSync(outDir, { recursive: true });
  const where = sectionMap(template);
  // One build of the full page, then one HTML file per page: each shows only its own sections.
  const full = buildPage(template, zipsFile, map, settings);
  const zipCompareSource = readFileSync(join(root, 'src', 'zip-compare.js'), 'utf8');
  const referencesSource = readFileSync(join(root, 'src', 'references.js'), 'utf8');
  const downloadsSource = readFileSync(join(root, 'src', 'downloads.js'), 'utf8');
  const benchmarksSource = readFileSync(join(root, 'src', 'benchmarks.js'), 'utf8');
  const exportSource = fillYears(readFileSync(join(root, 'src', 'research-export.js'), 'utf8'), zipsFile);
  let totalBytes = 0;
  for (const page of allPages()) {
    const shaped = shapeForPage(full, page, baseUrl);
    const shapedPreview = linked ? shaped.replace(/(<title>[^<]*<\/title>)/, '$1\n<meta name="claude:search" content="Preview of the reorganized Zip Lens site: separate Community and Research pages for exploring U.S. ZIP code poverty, income and health data, with a Research CSV export. Pages are linked with a short menu in each view.">') : shaped;
    const html = injectExperienceLayer(shapedPreview, { page, where, linkIndex: linked, exportJs: page.sections.includes('export') ? exportSource : '', referencesJs: page.view === 'research' && ['history','evidence'].includes(page.key) ? referencesSource : '', downloadsJs: page.sections.includes('downloads') ? downloadsSource : '', zipCompareJs: page.sections.includes('compare') ? zipCompareSource : '', benchmarksJs: page.view === 'research' && page.sections.includes('lookup') ? benchmarksSource : '', previewBundles: linked });
    const dir = join(outDir, page.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
    totalBytes += html.length;
  }
  const html = { length: totalBytes };
  const copy = (from, to) => { mkdirSync(dirname(join(outDir, to)), { recursive: true }); copyFileSync(from, join(outDir, to)); };
  const nm = join(root, 'node_modules');
  // The PowerPoint export loads this file from the same folder. It is copied from the installed packages.
  if (mode !== 'preview' && mode !== 'preview-pages' && existsSync(join(nm, 'pptxgenjs', 'dist', 'pptxgen.bundle.js'))) {
    copy(join(nm, 'pptxgenjs', 'dist', 'pptxgen.bundle.js'), 'vendor/pptxgen.bundle.js');
    if (existsSync(join(nm, 'pptxgenjs', 'LICENSE'))) copy(join(nm, 'pptxgenjs', 'LICENSE'), 'vendor/PPTXGENJS-LICENSE.txt');
  }
  if (mode === 'dist' || mode === 'preview-pages') {
    // The "any ZIP code" files. The page downloads one of them when someone types a ZIP outside the 20 samples.
    const zdir = join(root, 'data', 'zcta');
    if (existsSync(zdir) && mode === 'preview-pages') {
      const bundles = {};
      for (const f of readdirSync(zdir)) if (/^\d{3}\.json$/.test(f)) (bundles[f[0]] ||= {})[f.slice(0, 3)] = JSON.parse(readFileSync(join(zdir, f), 'utf8'));
      for (const [d, b] of Object.entries(bundles)) { mkdirSync(join(outDir, 'zcta'), { recursive: true }); writeFileSync(join(outDir, 'zcta', 'bundle-' + d + '.json'), JSON.stringify(b)); }
    } else if (existsSync(zdir)) for (const f of readdirSync(zdir)) if (/^\d{3}\.json$/.test(f)) copy(join(zdir, f), 'zcta/' + f);
    // The percentile table the Research profile reads, and (live site only) the complete downloadable dataset.
    writeDownloads(outDir, { includeDownloads: mode === 'dist' });
    // Extra ACS measures, when the separate monthly step has built them.
    const extraDir = join(root, 'data', 'zcta-extra');
    if (existsSync(extraDir) && mode === 'dist') for (const f of readdirSync(extraDir)) if (/^\d{3}\.json$/.test(f)) copy(join(extraDir, f), 'zcta-extra/' + f);
    const comparisonDir = join(root, 'data', 'comparison');
    if (existsSync(comparisonDir)) for (const f of readdirSync(comparisonDir)) if (f === 'meta.json' || /^\d{3}\.json$/.test(f)) copy(join(comparisonDir, f), 'comparison/' + f);
  }
  console.log(`Built ${mode}/ with ${allPages().length} pages (${html.length.toLocaleString('en-US')} bytes in all, ${zipsFile.zips.length} ZIP codes).`);
}
