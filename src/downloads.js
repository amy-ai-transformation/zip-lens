/* Zip Lens, Research view: lists the downloadable dataset files from downloads/metadata.json.
   If the files are not on this host (the review preview does not carry them), it says so plainly. */
(() => {
  'use strict';
  const body = document.getElementById('zl-dl-body'), status = document.getElementById('zl-dl-status');
  if (!body || !status) return;
  const ROOT = window.ZL_ROOT || '';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const size = n => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');
  fetch(ROOT + 'downloads/metadata.json').then(r => { if (!r.ok) throw new Error('missing'); return r.json(); }).then(m => {
    status.textContent = '';
    const rows = m.files.map(f => '<tr><th scope="row"><a href="' + esc(ROOT + 'downloads/' + f.name) + '" download>' + esc(f.name) + '</a></th><td class="small">' + esc(f.about) + '</td><td>' + (f.rows ? Number(f.rows).toLocaleString('en-US') + ' &times; ' + f.columns : '') + '</td><td>' + size(f.bytes) + '</td><td class="small"><code>' + esc(String(f.sha256 || '').slice(0, 12)) + '&hellip;</code></td></tr>').join('');
    body.innerHTML = '<p class="small"><b>Version ' + esc(m.version) + '</b> &middot; data refreshed ' + esc(m.dataRefreshed) + ' &middot; ' + Number(m.zctas).toLocaleString('en-US') + ' ZCTAs (' + Number(m.zctasWithHealthEstimates).toLocaleString('en-US') + ' with CDC PLACES estimates) &middot; license ' + esc(m.license.id) + '</p>' +
      '<div class="tablewrap"><table style="min-width:640px"><thead><tr><th scope="col">File</th><th scope="col">What it holds</th><th scope="col">Rows &times; columns</th><th scope="col">Size</th><th scope="col">SHA-256 (start)</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small muted">The full SHA-256 for each file is in <a href="' + esc(ROOT + 'downloads/metadata.json') + '">metadata.json</a>. Missing values are empty cells. ZIP codes are text, so open the CSV with the zcta column as text or leading zeros will be lost.</p>' +
      '<ul class="plain small">' + (m.readThisFirst || []).map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>';
    const cite = document.getElementById('zl-dl-cite'), txt = document.getElementById('zl-dl-citetxt');
    if (cite && txt) {
      cite.hidden = false; txt.value = m.suggestedCitation;
      const lic = document.getElementById('zl-dl-license'); if (lic) lic.textContent = m.license.note;
      const btn = document.getElementById('zl-dl-copy'), msg = document.getElementById('zl-dl-copymsg');
      btn.addEventListener('click', () => { txt.select(); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt.value) : Promise.reject()).then(() => { msg.textContent = 'Citation copied.'; }, () => { msg.textContent = 'Press Ctrl+C or Cmd+C to copy.'; }); });
    }
  }).catch(() => {
    status.textContent = 'The dataset files are published with the live site and are not part of this review preview. They are built from the same data files as every page: the full table of ZCTAs (CSV and Parquet), exact percentiles, a data dictionary, metadata with checksums, and a CITATION.cff file.';
  });
})();
