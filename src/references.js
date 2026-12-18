/* Zip Lens, Research view: a reference list for the History and Evidence pages, and a "Cite this entry" button on each
   history entry. The list is built from the sources already attached to each entry or claim. Authors and dates were
   not recorded for most of them, so none are invented: the list says so and asks readers to check the source page. */
(() => {
  'use strict';
  const main = document.querySelector('main');
  if (!main || (window.ZL_PAGE && !['history', 'evidence'].includes(window.ZL_PAGE.key))) return;
  const isEs = () => document.documentElement.lang === 'es';
  const T = {
    en: { h: 'References', lede: n => n + ' sources are named on this page. Each is listed once, with the entries or sections that use it.', usedIn: 'Used in', note: 'Authors and publication dates were not recorded for most of these sources, so none are shown. Open the source and take the author, date and title from its own page before you cite it formally. A source listed as a news report or a reference source should be checked against a primary or scholarly source first.', copy: 'Copy the list', bib: 'Copy as BibTeX', done: 'Copied.', fail: 'Copy did not work here. Select the list and copy it.', cite: 'Cite this entry', citeDone: 'Citation copied.' },
    es: { h: 'Referencias', lede: n => n + ' fuentes se nombran en esta p\u00e1gina. Cada una aparece una vez, con las entradas o secciones que la usan.', usedIn: 'Usada en', note: 'No se registraron autores ni fechas de publicaci\u00f3n para la mayor\u00eda de estas fuentes, as\u00ed que no se muestran. Abra la fuente y tome el autor, la fecha y el t\u00edtulo de su propia p\u00e1gina antes de citarla formalmente.', copy: 'Copiar la lista', bib: 'Copiar como BibTeX', done: 'Copiado.', fail: 'No se pudo copiar aqu\u00ed. Seleccione la lista y c\u00f3piela.', cite: 'Citar esta entrada', citeDone: 'Cita copiada.' }
  };
  const L = () => (isEs() ? T.es : T.en);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const today = () => new Date().toISOString().slice(0, 10);
  const norm = u => String(u).replace(/#.*$/, '').replace(/\/$/, '');

  function collect() {
    const map = new Map();
    const add = (url, title, where, kind) => {
      const k = norm(url);
      if (!map.has(k)) map.set(k, { url, title, where: [], kinds: new Set() });
      const e = map.get(k);
      if (title && title.length > e.title.length) e.title = title;
      if (where && !e.where.includes(where)) e.where.push(where);
      if (kind) e.kinds.add(kind);
    };
    if (typeof H !== 'undefined' && window.ZL_PAGE && window.ZL_PAGE.key === 'history') {
      H.forEach(h => (h.src || []).forEach(s => add(s[1], s[0], h.year + ': ' + h.title, typeof CHK !== 'undefined' && CHK[h.chk] ? CHK[h.chk][0] : '')));
    } else {
      document.querySelectorAll('main section').forEach(sec => {
        const head = (sec.querySelector('.head h2') || {}).textContent || sec.id;
        sec.querySelectorAll('.srcline a[href^="http"], .links a[href^="http"]').forEach(a => add(a.href, a.textContent.trim(), head.trim(), ''));
      });
    }
    return [...map.values()].sort((a, b) => a.title.localeCompare(b.title));
  }
  const apa = e => e.title.replace(/\.$/, '') + '. ' + e.url + ' (accessed ' + today() + ')';
  const bibKey = (e, i) => (e.title.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'src') + (i + 1);
  const bib = (e, i) => '@misc{' + bibKey(e, i) + ',\n  title = {' + e.title.replace(/[{}]/g, '') + '},\n  howpublished = {\\url{' + e.url + '}},\n  note = {Accessed ' + today() + '. Author and date not recorded; check the source page.' + (e.kinds.size ? ' Source type: ' + [...e.kinds].join(', ') + '.' : '') + '}\n}';

  function copy(text, msgEl) {
    const t = L();
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { msgEl.textContent = t.done; }, () => { msgEl.textContent = t.fail; });
  }

  function render() {
    const t = L(), list = collect(); if (!list.length) return;
    let box = document.getElementById('zl-references');
    if (!box) {
      box = document.createElement('section'); box.id = 'zl-references'; box.className = 'panel gap14';
      const end = document.getElementById('zl-keep-going');
      if (end) end.insertAdjacentElement('beforebegin', box); else main.appendChild(box);
    }
    box.innerHTML = '<h2 style="margin-top:0">' + esc(t.h) + '</h2><p class="small muted">' + esc(t.lede(list.length)) + '</p>' +
      '<div class="row"><button class="btn" type="button" id="zl-ref-copy">' + esc(t.copy) + '</button><button class="btn" type="button" id="zl-ref-bib">' + esc(t.bib) + '</button><span class="small muted" id="zl-ref-msg" role="status" aria-live="polite"></span></div>' +
      '<ol class="srcs" style="margin-top:12px">' + list.map(e => '<li><a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.title) + '</a>' +
        (e.where.length ? '<br><span class="small muted">' + esc(t.usedIn) + ': ' + esc(e.where.slice(0, 6).join('; ')) + (e.where.length > 6 ? ' (+' + (e.where.length - 6) + ')' : '') + '</span>' : '') + '</li>').join('') + '</ol>' +
      '<p class="small muted">' + esc(t.note) + '</p>';
    const msg = box.querySelector('#zl-ref-msg');
    box.querySelector('#zl-ref-copy').addEventListener('click', () => copy(list.map((e, i) => (i + 1) + '. ' + apa(e)).join('\n'), msg));
    box.querySelector('#zl-ref-bib').addEventListener('click', () => copy(list.map(bib).join('\n\n'), msg));
  }

  // History: a "Cite this entry" button under each entry's text.
  function entryButton() {
    const d = document.getElementById('hdetail');
    if (!d || typeof HBY === 'undefined' || typeof hsel === 'undefined' || d.querySelector('[data-zl-cite-entry]')) return;
    const t = L(), h = HBY[hsel]; if (!h) return;
    const p = document.createElement('p'); p.className = 'row';
    p.innerHTML = '<button class="btn" type="button" data-zl-cite-entry="1">' + esc(t.cite) + '</button><span class="small muted" role="status" aria-live="polite"></span>';
    d.appendChild(p);
    p.querySelector('button').addEventListener('click', () => {
      const e = HBY[hsel];
      const page = location.href.replace(/#.*$/, '');
      const text = 'Smith, A. (2026). ' + e.title + ' (' + e.year + '). In Zip Lens, a history of poverty. ' + page + ' (accessed ' + today() + '). Based on: ' + (e.src || []).map(s => s[0] + ' ' + s[1]).join('; ') + '. Check each source page for author and date before formal citation.';
      copy(text, p.querySelector('span')); p.querySelector('span').textContent = '';
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { p.querySelector('span').textContent = L().citeDone; }, () => { p.querySelector('span').textContent = L().fail; });
    });
  }

  render();
  const hd = window.ZL_PAGE && window.ZL_PAGE.key === 'history' ? document.getElementById('hdetail') : null;
  if (hd) { entryButton(); new MutationObserver(entryButton).observe(hd, { childList: true }); }
  new MutationObserver(() => { render(); const b = document.querySelector('[data-zl-cite-entry]'); if (b) b.textContent = L().cite; }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
