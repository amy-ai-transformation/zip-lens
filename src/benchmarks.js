/* Zip Lens, Research view: where the selected ZIP falls among all ZCTAs, nationally and within its state.
   Reads benchmarks.json (built from the same files as the downloadable dataset). It adds no new estimate:
   it ranks the figures already on the page. Every ZCTA counts once; nothing is weighted by population. */
(() => {
  'use strict';
  const readout = document.getElementById('readout');
  if (!readout || typeof BYZ === 'undefined') return;
  const ROOT = window.ZL_ROOT || '', INDEX = window.ZL_INDEX || '';
  const isEs = () => document.documentElement.lang === 'es';
  const T = {
    en: {
      title: 'Where this ZIP falls', lede: 'Each figure is ranked against every ZIP Code Tabulation Area (ZCTA) in the country and against the ZCTAs in this ZIP\u2019s state.',
      measure: 'Measure', est: 'Estimate', unc: 'Uncertainty', cv: 'CV', us: 'U.S. percentile', st: 'State percentile',
      moe: n => '\u00b1' + n + ' (90% margin)', ci: (a, b) => a + ' to ' + b + ' (95% interval)', none: 'not published',
      of: n => 'of ' + n.toLocaleString('en-US'), census: 'Census ACS', health: 'CDC PLACES (model-based)',
      note1: 'Percentile is the share of ZCTAs with a lower value, so a higher percentile means a higher value, not a better or worse place. The range in brackets is the percentile of the low and high ends of the uncertainty interval, so a wide range means the rank itself is uncertain.',
      note2: 'Every ZCTA counts once and none is weighted by population. The state is the state of the ZCTA\u2019s largest-overlap county, so a ZCTA that crosses a state line is placed in one state. Percentiles here are read from a table of 101 cut points and are accurate to about one point; the downloadable percentile file has exact mid-rank values.',
      method: 'Methods and limitations', loading: 'Loading the benchmark table\u2026', fail: 'The benchmark table could not be loaded.'
    },
    es: {
      title: 'D\u00f3nde se ubica este c\u00f3digo postal', lede: 'Cada cifra se compara con todas las \u00e1reas de tabulaci\u00f3n de c\u00f3digos postales (ZCTA) del pa\u00eds y con las ZCTA del estado de este c\u00f3digo postal.',
      measure: 'Medida', est: 'Estimaci\u00f3n', unc: 'Incertidumbre', cv: 'CV', us: 'Percentil nacional', st: 'Percentil estatal',
      moe: n => '\u00b1' + n + ' (margen del 90%)', ci: (a, b) => a + ' a ' + b + ' (intervalo del 95%)', none: 'no publicado',
      of: n => 'de ' + n.toLocaleString('es-US'), census: 'Census ACS', health: 'CDC PLACES (basado en modelo)',
      note1: 'El percentil es la proporci\u00f3n de ZCTA con un valor menor; un percentil m\u00e1s alto significa un valor m\u00e1s alto, no un lugar mejor o peor. El rango entre par\u00e9ntesis es el percentil de los extremos bajo y alto del intervalo de incertidumbre; un rango amplio significa que el propio puesto es incierto.',
      note2: 'Cada ZCTA cuenta una vez y ninguna se pondera por poblaci\u00f3n. El estado es el del condado con mayor superposici\u00f3n. Los percentiles se leen de una tabla de 101 puntos de corte y son precisos a cerca de un punto; el archivo descargable de percentiles tiene los valores exactos.',
      method: 'M\u00e9todos y limitaciones', loading: 'Cargando la tabla de referencia\u2026', fail: 'No se pudo cargar la tabla de referencia.'
    }
  };
  const L = () => (isEs() ? T.es : T.en);
  const HEALTH_AT = { mh: 0, dep: 3, bin: 6, uni: 9, dis: 10, smk: 11 };
  const DOLLARS = new Set(['inc', 'pci', 'rent', 'earn']);

  let bench = null, pending = null, failed = false;
  function load() {
    if (bench) return Promise.resolve(bench);
    if (!pending) pending = fetch(ROOT + 'benchmarks.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(b => (bench = b)).catch(e => { failed = true; pending = null; throw e; });
    return pending;
  }

  // Percentile of v among the 101 cut points q (0th to 100th percentile), by linear interpolation.
  function pctl(q, v) {
    if (!q || q.length !== 101 || typeof v !== 'number' || !Number.isFinite(v)) return null;
    if (v <= q[0]) return 0;
    if (v >= q[100]) return 100;
    let lo = 0, hi = 100;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (q[mid] <= v) lo = mid; else hi = mid; }
    const span = q[hi] - q[lo];
    return span > 0 ? lo + (v - q[lo]) / span : lo;
  }

  // Estimate and interval for one measure of the selected ZIP, from the figures already loaded on the page.
  function figures(m, d) {
    if (m.places) {
      const p = typeof P !== 'undefined' ? P[d.z] : null, i = HEALTH_AT[m.key];
      let v, lo, hi;
      if (p) {
        v = p[i];
        if (i <= 6) { lo = p[i + 1]; hi = p[i + 2]; } else { const ci = (typeof PCI !== 'undefined' && PCI[d.z] && PCI[d.z][m.key]) || []; lo = ci[0]; hi = ci[1]; }
      } else { v = d[m.key]; lo = d[m.key + 'Lo']; hi = d[m.key + 'Hi']; }
      return v == null ? null : { v, lo: lo == null ? null : lo, hi: hi == null ? null : hi, cv: null, ci: true };
    }
    const v = d[m.key], moe = d[m.key + 'M'];
    if (v == null) return null;
    const cv = moe != null && v !== 0 ? 100 * (moe / 1.645) / Math.abs(v) : null;
    return { v, lo: moe == null ? null : v - moe, hi: moe == null ? null : v + moe, moe, cv, ci: false };
  }

  const fmt = (m, v) => {
    const t = Number(v).toLocaleString('en-US', { minimumFractionDigits: m.dec, maximumFractionDigits: m.dec });
    return DOLLARS.has(m.key) ? '$' + t : m.unit === 'percent' ? t + '%' : t;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stateOf = d => d.st || ((String(d.place || '').match(/, ([A-Z]{2})$/) || [])[1]) || '';

  // Extra ACS measures (child poverty, Gini and so on) live in their own shard files; load the one for this ZIP's prefix.
  const extraState = {};
  function ensureExtras(d) {
    if (!bench || !bench.measures.some(m => m.key === 'child')) return;
    const prefix = String(d.z).slice(0, 3);
    const st = extraState[prefix];
    if (st && st.data) { const row = st.data.z[d.z]; if (row && !d.__extra) { st.data.f.forEach((k, i) => { d[k] = row[i]; }); d.__extra = true; } return; }
    if (st) return;
    extraState[prefix] = { pending: true };
    fetch(ROOT + 'zcta-extra/' + prefix + '.json').then(r => { if (!r.ok) throw new Error('none'); return r.json(); })
      .then(j => { extraState[prefix] = { data: j }; render(); }).catch(() => { extraState[prefix] = { none: true }; });
  }

  function rank(b, m, f, st) {
    const g = st ? b.states[st] : b.us;
    if (!g || !g.q[m.key] || !g.q[m.key].length) return null;
    const q = g.q[m.key];
    const mid = pctl(q, f.v);
    const a = f.lo == null ? null : pctl(q, f.lo), z = f.hi == null ? null : pctl(q, f.hi);
    return { mid: mid == null ? null : Math.round(mid), a: a == null ? null : Math.round(a), z: z == null ? null : Math.round(z), n: g.n[m.key] };
  }
  const cell = r => (r && r.mid != null
    ? '<b>' + r.mid + '</b>' + (r.a != null && r.z != null && (r.a !== r.mid || r.z !== r.mid) ? ' <span class="muted">(' + r.a + '\u2013' + r.z + ')</span>' : '') + '<br><span class="small muted">' + esc(L().of(r.n)) + '</span>'
    : '<span class="muted">\u2013</span>');

  function methodsHref() {
    const site = window.ZL_SITE, pg = site && site.views.research.pages.find(p => p.key === 'data');
    return pg ? ROOT + pg.slug + '/' + INDEX + '#method' : '#method';
  }

  function render() {
    const t = L();
    let panel = document.getElementById('zl-benchmarks');
    if (!panel) { panel = document.createElement('div'); panel.id = 'zl-benchmarks'; panel.className = 'panel gap14'; readout.insertAdjacentElement('afterend', panel); }
    const d = typeof sel !== 'undefined' ? BYZ[sel] : null;
    if (!d) { panel.hidden = true; return; }
    panel.hidden = false;
    if (!bench) {
      panel.innerHTML = '<h3>' + esc(t.title) + '</h3><p class="small muted" role="status">' + esc(failed ? t.fail : t.loading) + '</p>';
      if (!failed) load().then(render).catch(render);
      return;
    }
    const st = stateOf(d);
    ensureExtras(d);
    const rows = bench.measures.map(m => {
      const f = figures(m, d);
      if (!f) return '';
      const unc = f.ci ? (f.lo != null && f.hi != null ? t.ci(fmt(m, f.lo), fmt(m, f.hi)) : t.none) : (f.moe != null ? t.moe(fmt(m, f.moe).replace(/^\$/, '$')) : t.none);
      const us = rank(bench, m, f, ''), sr = st ? rank(bench, m, f, st) : null;
      return { m, html: '<tr><th scope="row">' + esc(m.label) + '</th><td>' + esc(fmt(m, f.v)) + '</td><td class="small">' + esc(unc) + '</td><td>' + (f.cv == null ? '<span class="muted">\u2013</span>' : f.cv.toFixed(1) + '%') + '</td><td>' + cell(us) + '</td><td>' + cell(sr) + '</td></tr>' };
    }).filter(Boolean);
    const groupRows = (places) => rows.filter(r => !!r.m.places === places).map(r => r.html).join('');
    const head = '<thead><tr><th scope="col">' + esc(t.measure) + '</th><th scope="col">' + esc(t.est) + '</th><th scope="col">' + esc(t.unc) + '</th><th scope="col">' + esc(t.cv) + '</th><th scope="col">' + esc(t.us) + '</th><th scope="col">' + esc(t.st) + (st ? ' (' + esc(st) + ')' : '') + '</th></tr></thead>';
    const sub = label => '<tr><th colspan="6" scope="colgroup" class="sublab" style="text-align:left">' + esc(label) + '</th></tr>';
    panel.innerHTML = '<h3>' + esc(t.title) + '</h3><p class="small muted">' + esc(t.lede) + '</p>' +
      '<div class="tablewrap"><table style="min-width:760px"><caption class="visually-hidden">' + esc(t.title) + ' ' + esc(d.place) + ' ' + esc(d.z) + '</caption>' + head + '<tbody>' + sub(t.census) + groupRows(false) + sub(t.health) + groupRows(true) + '</tbody></table></div>' +
      '<p class="small muted">' + esc(t.note1) + '</p><p class="small muted">' + esc(t.note2) + ' <a href="' + esc(methodsHref()) + '">' + esc(t.method) + '</a>.</p>';
  }

  new MutationObserver(render).observe(readout, { childList: true });
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  render();
  if (typeof window !== 'undefined') window.zlPercentile = pctl; // for the tests
})();
