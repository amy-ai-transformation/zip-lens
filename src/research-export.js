/* Zip Lens, Research view: CSV export of the numbers behind the page.
   Reads the same Census and CDC figures already on the page; it computes nothing new. */
(() => {
  'use strict';
  const section = document.getElementById('export');
  if (!section || typeof Z === 'undefined') return;
  const ACS_FIELDS = [
    ['pop', 'Population', 'people', null, 'ACS'],
    ['age', 'Median age', 'years', 'ageM', 'ACS'],
    ['inc', 'Median household income', 'US dollars', 'incM', 'ACS'],
    ['pci', 'Income per person', 'US dollars', 'pciM', 'ACS'],
    ['pov', 'Poverty rate', 'percent', 'povM', 'ACS'],
    ['povN', 'People below the poverty line', 'people', 'povNM', 'ACS'],
    ['ba', 'Bachelor\u2019s degree or higher, adults 25+', 'percent', 'baM', 'ACS'],
    ['rent', 'Median gross rent', 'US dollars', 'rentM', 'ACS'],
    ['rb', 'Renters paying 30% or more of income on rent', 'percent', 'rbM', 'ACS'],
    ['com', 'Average one-way commute', 'minutes', 'comM', 'ACS'],
    ['nov', 'Households without a car', 'percent', 'novM', 'ACS'],
    ['earn', 'Median earnings per worker', 'US dollars', 'earnM', 'ACS']
  ];
  const cell = v => { const t = String(v == null ? '' : v); return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const line = a => a.map(cell).join(',');
  const acsLabel = () => (typeof ZMETA !== 'undefined' && ZMETA && ZMETA.acs) ? ZMETA.acs : 'ACS __ACS_YEAR__ 5-year estimates';
  const refreshed = () => (typeof ZMETA !== 'undefined' && ZMETA && ZMETA.refreshed) ? ZMETA.refreshed : '__CENSUS_REFRESHED__';
  const health = d => {
    const row = typeof P !== 'undefined' ? P[d.z] : null;
    return MEAS.map(m => {
      if (row) return [m, row[m.i], m.ci ? row[m.i + 1] : null, m.ci ? row[m.i + 2] : null];
      return [m, d[m.k], d[m.k + 'Lo'], d[m.k + 'Hi']];
    }).filter(x => x[1] != null);
  };
  const footer = () => ['',
    line(['Notes']),
    line(['Census figures: ' + acsLabel() + ', U.S. Census Bureau API, refreshed ' + refreshed() + '. Margins of error are at 90% confidence. ZIP Code Tabulation Areas approximate ZIP codes; they are not neighborhoods.']),
    line(['Health figures: CDC PLACES, 2025 release, crude model-based estimates shown with 95% confidence ranges where the CDC gave them. They are not counts.']),
    line(['Not read: a blank cell means the source gave no value for that measure.']),
    line([typeof DISCLAIMER === 'string' ? DISCLAIMER : 'Zip Lens is an independent project by Amy Smith. Estimates, not advice.']),
    line(['Cite Zip Lens and the original source named in the Source column.'])
  ];
  const nameFor = (kind) => 'zip-lens-' + kind + '-' + (kind === 'profile' ? sel : new Date().toISOString().slice(0, 10));
  function profileCsv() {
    const d = BYZ[sel]; if (!d) return null;
    const rows = [line(['ZIP', 'Place', 'Measure', 'Estimate', 'Unit', 'Margin of error (90%, Census)', 'Range low (95%, CDC)', 'Range high (95%, CDC)', 'Source', 'Vintage'])];
    ACS_FIELDS.forEach(f => { if (d[f[0]] != null) rows.push(line([d.z, d.place, f[1], d[f[0]], f[2], f[3] && d[f[3]] != null ? d[f[3]] : '', '', '', 'U.S. Census Bureau, American Community Survey', acsLabel()])); });
    health(d).forEach(([m, v, lo, hi]) => rows.push(line([d.z, d.place, m.name + ': ' + m.def, v, 'percent', '', lo == null ? '' : lo, hi == null ? '' : hi, 'CDC PLACES', '2025 release'])));
    return rows.concat(footer()).join('\n');
  }
  function compareCsv() {
    const set = CMP();
    const head = ['ZIP', 'Place', 'County'];
    ACS_FIELDS.forEach(f => { head.push(f[1] + ' (' + f[2] + ')'); if (f[3]) head.push(f[1] + ' margin of error (90%)'); });
    MEAS.forEach(m => { head.push(m.name + ' (percent)'); if (m.ci) { head.push(m.name + ' low (95%)'); head.push(m.name + ' high (95%)'); } });
    const rows = [line(head)];
    set.forEach(d => {
      const out = [d.z, d.place, d.county || (typeof COUNTY !== 'undefined' ? COUNTY[d.z] : '') || ''];
      ACS_FIELDS.forEach(f => { out.push(d[f[0]]); if (f[3]) out.push(d[f[3]]); });
      const h = Object.fromEntries(health(d).map(x => [x[0].k, x]));
      MEAS.forEach(m => { const x = h[m.k]; out.push(x ? x[1] : ''); if (m.ci) { out.push(x && x[2] != null ? x[2] : ''); out.push(x && x[3] != null ? x[3] : ''); } });
      rows.push(line(out));
    });
    return { text: rows.concat(footer()).join('\n'), n: set.length };
  }
  function describe() {
    const d = BYZ[sel];
    const set = CMP();
    const pr = document.getElementById('export-profile-desc'), cr = document.getElementById('export-compare-desc');
    if (pr) pr.textContent = d ? 'ZIP ' + d.z + ', ' + d.place + '. One row per measure, with its margin of error or confidence range, source and vintage.' : 'Pick a ZIP code first.';
    if (cr) cr.textContent = set.length + ' places in your comparison (the sample' + (typeof MINE !== 'undefined' && MINE.length ? ' plus ' + MINE.length + ' you added' : '') + '). One row per ZIP, with a margin-of-error column beside each Census measure.';
  }
  function say(t) { const s = document.getElementById('exportstatus'); if (s) s.textContent = t; }
  function save(name, text) {
    const b = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name + '.csv'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  section.addEventListener('click', e => {
    const b = e.target.closest('[data-csv]'); if (!b) return;
    const kind = b.dataset.csv;
    try {
      if (kind === 'profile') { const t = profileCsv(); if (!t) { say('Pick a ZIP code on the ZIP profile page first.'); return; } save(nameFor('profile'), t); say('Saved ' + nameFor('profile') + '.csv'); }
      else if (kind === 'compare') { const r = compareCsv(); save(nameFor('compare'), r.text); say('Saved ' + r.n + ' places to ' + nameFor('compare') + '.csv'); }
      else if (kind === 'dashboard') { if (window.__dash && typeof doExport === 'function') { doExport('csv'); say('Saved the current dashboard table.'); } else say('Open Compare and trends and choose a dashboard first.'); }
    } catch (err) { say('That export did not work in this browser. Try again, or copy the numbers from the table view.'); }
  });
  window.addEventListener('hashchange', describe);
  document.addEventListener('click', e => { if (!e.target.closest('[data-csv]')) setTimeout(describe, 0); });
  describe();
  window.__zlExportCsv = { profile: profileCsv, compare: compareCsv };
})();
