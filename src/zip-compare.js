/* Zip Lens: compare any two ZIP codes side by side by typing them.
   Uses the same Census and CDC figures, lookup files and wording as the rest of the page. It computes nothing new
   except the difference, and it only says two places are "clearly different" when the gap is larger than the
   combined Census margins of error (the rule in the Sources section). */
(() => {
  'use strict';
  const section = document.getElementById('compare');
  if (!section || typeof BYZ === 'undefined' || typeof loadZfile !== 'function') return;
  const es = () => (document.documentElement.lang || 'en').toLowerCase().startsWith('es');
  const T = {
    en: { h: 'Compare two ZIP codes', p: 'Type any two U.S. ZIP codes to see them side by side. The first one is the ZIP code you picked.',
      a: 'First ZIP code', b: 'Second ZIP code', go: 'Compare', swap: 'Swap', five: 'Enter two ZIP codes of five digits each.', same: 'Those are the same ZIP code. Enter two different ones.',
      loading: 'Looking up both ZIP codes...', none: z => z + ' does not have a matching Census ZIP Code Tabulation Area (ZCTA) in the current dataset. Postal ZIP codes and Census ZCTAs are different geographies, so some PO-box and unique ZIP codes have no match.',
      fail: 'The data for one of those ZIP codes could not be loaded. Check your connection and try again.',
      measure: 'Measure', gap: 'Is the gap real?', clear: 'Clearly different', close: 'Too close to tell', nr: 'Not read', na: '',
      tryit: 'Type any two ZIP codes to compare them.',
      census: 'Census, ACS 5-year estimates. A plus-or-minus figure is the 90% margin of error. A gap is called clear only when it is larger than the two margins combined.',
      cdc: 'Health figures: CDC PLACES, crude model-based estimates for the ZIP area, not counts. They have no margin-of-error test here.',
      note: 'A gap between two places does not by itself say what caused it. ZIP areas approximate the postal ZIP code and are not the same thing.',
      group1: 'Census measures', group2: 'Health measures (CDC)', cap: (a, b) => 'Side-by-side measures for ' + a + ' and ' + b },
    es: { h: 'Compare dos códigos postales', p: 'Escriba dos códigos postales de EE. UU. para verlos lado a lado. El primero es el código postal que eligió.',
      a: 'Primer código postal', b: 'Segundo código postal', go: 'Comparar', swap: 'Intercambiar', five: 'Ingrese dos códigos postales de cinco dígitos.', same: 'Es el mismo código postal. Ingrese dos distintos.',
      loading: 'Buscando ambos códigos postales...', none: z => z + ' no tiene un Área de Tabulación de Códigos Postales (ZCTA) del Censo en el conjunto de datos actual.',
      fail: 'No se pudieron cargar los datos de uno de los códigos postales. Revise su conexión e inténtelo de nuevo.',
      measure: 'Medida', gap: '¿La diferencia es real?', clear: 'Claramente distintos', close: 'Muy cerca para saberlo', nr: 'No leído', na: '',
      tryit: 'Escriba dos códigos postales cualesquiera para compararlos.',
      census: 'Censo, estimaciones de 5 años de la ACS. Una cifra con más o menos es el margen de error al 90 %. La diferencia es clara solo si supera los dos márgenes combinados.',
      cdc: 'Salud: CDC PLACES, estimaciones modeladas del área, no conteos. Aquí no tienen prueba de margen de error.',
      note: 'Una diferencia entre dos lugares no explica por sí sola su causa. Las áreas ZIP aproximan el código postal y no son lo mismo.',
      group1: 'Medidas del Censo', group2: 'Salud (CDC)', cap: (a, b) => 'Medidas lado a lado para ' + a + ' y ' + b }
  };
  const t = () => T[es() ? 'es' : 'en'];
  const MEASURES = {
    en: [['pop', 'Population', 'n', null], ['age', 'Median age', 'y', 'ageM'], ['inc', 'Median household income', '$', 'incM'], ['pci', 'Income per person', '$', 'pciM'], ['pov', 'Poverty rate', '%', 'povM'],
      ['ba', 'Bachelor\u2019s degree or higher', '%', 'baM'], ['rent', 'Median rent', '$', 'rentM'], ['rb', 'Renters paying 30% or more of income', '%', 'rbM'], ['com', 'Average commute (minutes)', 'm', 'comM'],
      ['nov', 'Households without a car', '%', 'novM'], ['earn', 'Median earnings per worker', '$', 'earnM']],
    es: [['pop', 'Población', 'n', null], ['age', 'Edad mediana', 'y', 'ageM'], ['inc', 'Ingreso mediano del hogar', '$', 'incM'], ['pci', 'Ingreso por persona', '$', 'pciM'], ['pov', 'Tasa de pobreza', '%', 'povM'],
      ['ba', 'Licenciatura o más', '%', 'baM'], ['rent', 'Alquiler mediano', '$', 'rentM'], ['rb', 'Inquilinos que pagan 30 % o más del ingreso', '%', 'rbM'], ['com', 'Viaje promedio (minutos)', 'm', 'comM'],
      ['nov', 'Hogares sin automóvil', '%', 'novM'], ['earn', 'Ingreso mediano por trabajador', '$', 'earnM']]
  };
  const HEALTH = { en: [['Poor mental health', 0, 1], ['Depression', 3, 4], ['Binge drinking', 6, 7], ['No health insurance', 9, 0], ['Any disability', 10, 0], ['Current smoking', 11, 0]],
    es: [['Mala salud mental', 0, 1], ['Depresión', 3, 4], ['Consumo excesivo de alcohol', 6, 7], ['Sin seguro médico', 9, 0], ['Alguna discapacidad', 10, 0], ['Fumador actual', 11, 0]] };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = (v, u) => v == null ? null : u === '$' ? '$' + Math.round(v).toLocaleString('en-US') : u === '%' ? (+v).toFixed(1) + '%' : u === 'n' ? Math.round(v).toLocaleString('en-US') : (+v).toFixed(u === 'y' ? 1 : 0);
  const withMoe = (d, k, mk, u) => { const v = fmt(d[k], u); if (v == null) return null; const m = mk && d[mk] != null ? ' \u00b1' + fmt(d[mk], u) : ''; return v + m; };

  const panel = document.createElement('div');
  panel.id = 'zl-zip-compare';
  panel.className = 'panel gap14 zl-zip-compare';
  panel.innerHTML = '<h3 id="zl-zc-h"></h3><p id="zl-zc-p"></p>' +
    '<form id="zl-zc-form" class="ctlrow" novalidate autocomplete="off"><div class="c"><label for="zl-zc-a" id="zl-zc-la"></label><input type="text" id="zl-zc-a" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="32304"></div>' +
    '<div class="c"><label for="zl-zc-b" id="zl-zc-lb"></label><input type="text" id="zl-zc-b" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" placeholder="48205"></div>' +
    '<div class="c row"><button class="btn" type="submit" id="zl-zc-go"></button></div></form>' +
    '<p class="small muted" id="zl-zc-try"></p><div id="zl-zc-msg" class="small" role="status" aria-live="polite"></div><div id="zl-zc-out"></div>';
  const head = section.querySelector('.head');
  if (head && head.nextSibling) head.parentNode.insertBefore(panel, head.nextSibling); else section.appendChild(panel);
  const $ = id => document.getElementById(id);
  let last = null; // the two loaded places, kept so the table can be redrawn when the language changes

  function labels() {
    const L = t();
    $('zl-zc-h').textContent = L.h; $('zl-zc-p').textContent = L.p; $('zl-zc-la').textContent = L.a; $('zl-zc-lb').textContent = L.b;
    $('zl-zc-go').textContent = L.go; $('zl-zc-try').textContent = L.tryit;
  }
  function healthOf(z) { return typeof P !== 'undefined' ? P[z] : null; }
  async function load(z) {
    if (!BYZ[z]) {
      const file = await loadZfile(z.slice(0, 3));
      const row = file && file.z && file.z[z];
      if (!row) return null;
      addExtra(z, file.f, row);
    }
    return BYZ[z];
  }
  function draw() {
    if (!last) return;
    const L = t(), A = last[0], B = last[1];
    const rows = MEASURES[es() ? 'es' : 'en'].map(([k, name, u, mk]) => {
      const a = withMoe(A, k, mk, u), b = withMoe(B, k, mk, u);
      let verdict = L.na;
      if (mk && A[k] != null && B[k] != null && A[mk] != null && B[mk] != null) verdict = Math.abs(A[k] - B[k]) > Math.sqrt(A[mk] * A[mk] + B[mk] * B[mk]) ? L.clear : L.close;
      return '<tr><th scope="row">' + esc(name) + '</th><td>' + esc(a || L.nr) + '</td><td>' + esc(b || L.nr) + '</td><td>' + esc(verdict) + '</td></tr>';
    }).join('');
    const pa = healthOf(A.z), pb = healthOf(B.z);
    const hrows = pa || pb ? HEALTH[es() ? 'es' : 'en'].map(([name, i]) => {
      const f = p => (!p || p[i] == null) ? L.nr : p[i].toFixed(1) + '%';
      return '<tr><th scope="row">' + esc(name) + '</th><td>' + esc(f(pa)) + '</td><td>' + esc(f(pb)) + '</td><td></td></tr>';
    }).join('') : '';
    const place = d => esc(d.place) + ' <span class="muted">' + esc(d.z) + '</span>';
    $('zl-zc-out').innerHTML = '<div class="tablewrap" role="region" tabindex="0" aria-label="' + esc(L.cap(A.z, B.z)) + '"><table style="min-width:560px"><caption class="sr-only" style="position:absolute;left:-9999px">' + esc(L.cap(A.z, B.z)) + '</caption>' +
      '<thead><tr><th scope="col">' + esc(L.measure) + '</th><th scope="col">' + place(A) + '</th><th scope="col">' + place(B) + '</th><th scope="col">' + esc(L.gap) + '</th></tr></thead><tbody>' +
      '<tr><th scope="row" colspan="4" class="sublab">' + esc(L.group1) + '</th></tr>' + rows + (hrows ? '<tr><th scope="row" colspan="4" class="sublab">' + esc(L.group2) + '</th></tr>' + hrows : '') +
      '</tbody></table></div>' + (window.ZL_VIEW === 'research' ? '<div class="row"><button class="btn" type="button" id="zl-zc-csv">' + esc(es() ? 'Descargar esta comparaci\u00f3n (CSV)' : 'Download this comparison (CSV)') + '</button></div>' : '') + '<p class="small muted">' + esc(L.census) + ' ' + (hrows ? esc(L.cdc) + ' ' : '') + esc(L.note) + '</p>';
  }
  function csvCell(v) { const t = v == null ? '' : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }
  function downloadCsv() {
    if (!last) return;
    const head = ['Measure', 'Unit', 'ZIP ' + last[0].z + ' estimate', 'ZIP ' + last[0].z + ' margin of error (90%)', 'ZIP ' + last[1].z + ' estimate', 'ZIP ' + last[1].z + ' margin of error (90%)', 'Clearly different at 90%'];
    const rows = [head];
    MEASURES.en.forEach(([k, name, u, mk]) => {
      const A = last[0], B = last[1];
      const diff = mk && A[k] != null && B[k] != null && A[mk] != null && B[mk] != null ? (Math.abs(A[k] - B[k]) > Math.sqrt(A[mk] * A[mk] + B[mk] * B[mk]) ? 'yes' : 'no') : '';
      rows.push([name, u, A[k], mk ? A[mk] : '', B[k], mk ? B[mk] : '', diff]);
    });
    [['Frequent mental distress', 0], ['Depression', 3], ['Binge drinking', 6], ['No health insurance, 18-64', 9], ['Any disability', 10], ['Current smoking', 11]].forEach(([name, i]) => {
      const pa = healthOf(last[0].z), pb = healthOf(last[1].z);
      rows.push(['CDC PLACES: ' + name, 'percent (model-based, crude)', pa ? pa[i] : '', '', pb ? pb[i] : '', '', '']);
    });
    rows.push([]); rows.push(['Source: U.S. Census Bureau ACS 5-year estimates and CDC PLACES. Margins of error are 90% (Census). Estimates describe ZIP Code Tabulation Areas, not neighborhoods or individuals. Cite the original sources.']);
    const text = '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = 'zip-lens-compare-' + last[0].z + '-' + last[1].z + '.csv'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  document.addEventListener('click', e => { if (e.target && e.target.id === 'zl-zc-csv') downloadCsv(); });
  async function run(ev) {
    if (ev) ev.preventDefault();
    const L = t(), a = $('zl-zc-a').value.trim(), b = $('zl-zc-b').value.trim(), msg = $('zl-zc-msg');
    if (!/^\d{5}$/.test(a) || !/^\d{5}$/.test(b)) { msg.textContent = L.five; return; }
    if (a === b) { msg.textContent = L.same; return; }
    msg.textContent = L.loading;
    try {
      const [A, B] = await Promise.all([load(a), load(b)]);
      if (!A) { msg.textContent = L.none(a); return; }
      if (!B) { msg.textContent = L.none(b); return; }
      msg.textContent = '';
      last = [A, B]; draw();
    } catch (e) { msg.textContent = L.fail; }
  }
  $('zl-zc-form').addEventListener('submit', run);
  // Until the five-year dataset has been built, the community view hides its empty panel instead of showing "not published yet".
  if (window.ZL_PAGE && window.ZL_PAGE.view === 'community') {
    fetch((window.ZL_ROOT || '') + 'comparison/meta.json').then(r => { if (!r.ok) throw new Error('none'); }).catch(() => { const f = document.getElementById('zl-five-year'); if (f) f.hidden = true; });
  }
  labels();
  // The first box starts with the ZIP the visitor chose (typed, or carried in the address). With none chosen it stays empty.
  const carried = (/^#zip-(\d{5})$/.exec(location.hash) || [])[1] || '';
  const chosen = document.documentElement.dataset.zlZip !== 'none';
  const start = carried || (chosen && typeof sel !== 'undefined' && /^\d{5}$/.test(sel) ? sel : '');
  $('zl-zc-a').value = start;
  new MutationObserver(() => { labels(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
