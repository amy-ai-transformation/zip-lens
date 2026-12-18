/* Five-year ACS comparison. Loads only the selected ZCTA shard and never changes source data. */
(() => {
  'use strict';
  const compareSection = document.getElementById('compare');
  if (!compareSection || document.getElementById('zl-five-year')) return;
  const panel = document.createElement('div');
  panel.id = 'zl-five-year';
  panel.className = 'panel gap14 zl-five-year';
  panel.setAttribute('aria-labelledby','zl-five-year-title');
  panel.innerHTML = '<div class="zl-five-year-head"><div><p class="zl-kicker">COMMUNITY CHANGE · ACS FIVE-YEAR ESTIMATES</p><h3 id="zl-five-year-title">Five-year comparison</h3><p id="zl-five-year-intro">Compare 2015–2019 with 2020–2024 for the ZIP area selected above. Earlier-period income and rent estimates, including their margins of error, are adjusted to 2024 dollars.</p></div><p class="zl-five-year-status" id="zl-five-year-status" role="status" aria-live="polite">Select a ZIP code to load its comparison.</p></div><div id="zl-five-year-caveat" class="zl-five-year-caveat"></div><div class="zl-five-year-table-wrap" id="zl-five-year-table-wrap"><div class="note"><b>Comparison dataset is not published yet.</b><p>The comparison data is not available yet. No estimates have been invented. The dataset will appear here after its separate Census download and review.</p></div></div><p class="zl-five-year-sources" id="zl-five-year-sources">Sources: U.S. Census Bureau American Community Survey; BLS R-CPI-U-RS inflation research series.</p>';
  const head = compareSection.querySelector('.head');
  if (head) head.insertAdjacentElement('afterend',panel); else compareSection.prepend(panel);
  const status = panel.querySelector('#zl-five-year-status');
  const tableWrap = panel.querySelector('#zl-five-year-table-wrap');
  tableWrap.setAttribute('role','region');
  tableWrap.setAttribute('aria-label','Scrollable five-year comparison table');
  tableWrap.setAttribute('tabindex','0');
  const caveat = panel.querySelector('#zl-five-year-caveat');
  const sources = panel.querySelector('#zl-five-year-sources');
  const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
  const number = new Intl.NumberFormat('en-US',{maximumFractionDigits:1});
  const labels = {
    pov:'Poverty rate',inc:'Median household income',pci:'Income per person',rent:'Median gross rent',
    rb:'Renters paying 30% or more of income on rent',ba:'Adults with a bachelor’s degree or higher',
    com:'Average commute time',nov:'Households without a vehicle'
  };
  const units = {pov:'%',inc:'USD',pci:'USD',rent:'USD',rb:'%',ba:'%',com:'minutes',nov:'%'};
  let metaPromise;
  const shardPromises = new Map();
  function fmt(v,key) {
    if (v === null || v === undefined || !Number.isFinite(v)) return 'Not available';
    if (units[key] === 'USD') return money.format(v);
    if (units[key] === '%') return number.format(v) + '%';
    return number.format(v) + ' min';
  }
  function delta(v,key) {
    if (v === null || v === undefined || !Number.isFinite(v)) return 'Not available';
    const sign = v > 0 ? '+' : '';
    if (units[key] === 'USD') return sign + money.format(v);
    if (units[key] === '%') return sign + number.format(v) + ' percentage points';
    return sign + number.format(v) + ' minutes';
  }
  function node(tag,cls,content) {
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(content!==undefined)el.textContent=content;
    return el;
  }
  function cell(row,value,header=false) {
    const el=node(header?'th':'td','',value);
    if(header)el.scope='col';
    row.appendChild(el);
  }
  function render(record,zip,metadata) {
    tableWrap.replaceChildren();
    if(!record){status.textContent='No comparison record was returned for ZIP ' + zip + '.';return;}
    const table=node('table','zl-five-year-table');
    const caption=node('caption','', 'ACS five-year estimates, changes and 90% margins of error');
    table.appendChild(caption);
    const thead=node('thead'),hr=node('tr');
    ['Measure','2015–2019 estimate (2024 dollars for money measures)','2020–2024 estimate','Change','90% MOE of change','Interpretation'].forEach(x=>cell(hr,x,true));
    thead.appendChild(hr);table.appendChild(thead);
    const tbody=node('tbody');
    for(const key of Object.keys(labels)){
      const metric=record.metrics?.[key]||{};
      const tr=node('tr');
      const a=fmt(metric.earlier,key),b=fmt(metric.later,key);
      const moeA=metric.earlierMoe===null||metric.earlierMoe===undefined?'MOE unavailable':'± '+fmt(metric.earlierMoe,key);
      const moeB=metric.laterMoe===null||metric.laterMoe===undefined?'MOE unavailable':'± '+fmt(metric.laterMoe,key);
      cell(tr,labels[key]);
      cell(tr,a+(metric.earlier!==null&&metric.earlier!==undefined?' ('+moeA+')':''));
      cell(tr,b+(metric.later!==null&&metric.later!==undefined?' ('+moeB+')':''));
      cell(tr,delta(metric.change,key));
      cell(tr,metric.changeMoe===null||metric.changeMoe===undefined?'Unavailable':'± '+fmt(metric.changeMoe,key));
      const interpretation=metric.status==='statistically-different-at-90-percent'?'Statistically different at 90%':metric.status==='not-statistically-different-at-90-percent'?'Difference not statistically significant at 90%':metric.status==='uncertainty-unavailable'?'Uncertainty unavailable':metric.status==='geography-not-returned-in-both-periods'?'Not returned in both periods':'Estimate unavailable';
      cell(tr,interpretation);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);tableWrap.appendChild(table);
    status.textContent='Showing comparison for ZIP ' + zip + '. Estimates are survey estimates, not exact counts.';
    caveat.textContent=(metadata.geographyNote||'ZCTA boundaries can change between Census vintages. Treat ZIP-area differences with caution.')+' '+(metadata.comparabilityNote||'The Census Bureau advises caution when comparing 2020–2024 ACS estimates with earlier periods because of population-control and weighting changes.')+' '+(metadata.moeNote||'Some derived percentage margins of error are approximations and do not account for covariance between component estimates.');
    sources.replaceChildren();
    const intro=node('span','', 'Earlier-period dollar estimates and MOEs are inflation-adjusted to 2024 dollars. ');
    sources.appendChild(intro);
    const censusInflation=node('a','','Census guidance on comparing ACS periods');censusInflation.href=metadata.cpi?.source||'https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html';censusInflation.target='_blank';censusInflation.rel='noopener';sources.appendChild(censusInflation);sources.append(' · ');const bls=node('a','','BLS R-CPI-U-RS inflation research series');bls.href='https://www.bls.gov/cpi/research-series/r-cpi-u-rs-home.htm';bls.target='_blank';bls.rel='noopener';sources.appendChild(bls);
    sources.append(' · ');
    const method=node('span','', 'The two period MOEs are combined as √(MOE₁² + MOE₂²). A change is marked statistically different only when its absolute value exceeds that combined 90% margin of error. ');
    sources.appendChild(method);
    const census=node('a','','Census ACS statistical testing guidance');census.href=metadata.statisticalReference||'https://www.census.gov/programs-surveys/acs/';census.target='_blank';census.rel='noopener';sources.appendChild(census);
    sources.append(' · ');
    const comparability=node('a','','Census guidance on comparing 2024 ACS data');comparability.href=metadata.comparabilityReference||'https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html';comparability.target='_blank';comparability.rel='noopener';sources.appendChild(comparability);
    sources.append(' · ');
    const derived=node('a','','Census guidance on derived-estimate MOEs');derived.href=metadata.derivedMoeReference||'https://www.census.gov/content/dam/Census/library/publications/2018/acs/acs_general_handbook_2018_ch08.pdf';derived.target='_blank';derived.rel='noopener';sources.appendChild(derived);
  }
  async function loadMeta() {
    if(!metaPromise)metaPromise=fetch((window.ZL_ROOT||'')+'comparison/meta.json').then(r=>{if(!r.ok)throw new Error('Comparison dataset is not published yet.');return r.json();});
    return metaPromise;
  }
  async function loadZip(zip) {
    const prefix=zip.slice(0,3);
    if(!shardPromises.has(prefix))shardPromises.set(prefix,fetch((window.ZL_ROOT||'')+'comparison/'+prefix+'.json').then(r=>{if(!r.ok)throw new Error('No comparison shard for this ZIP area.');return r.json();}));
    return (await shardPromises.get(prefix)).z?.[zip]||null;
  }
  async function show(zip) {
    if(!/^\d{5}$/.test(String(zip||'')))return;
    status.textContent='Loading the two ACS periods for ZIP '+zip+'…';
    try {
      const [metadata,record]=await Promise.all([loadMeta(),loadZip(String(zip))]);
      render(record,String(zip),metadata);
    } catch(error) {
      tableWrap.replaceChildren(node('p','muted','The comparison data is not available yet. No estimates have been invented. The dataset will appear here after its separate Census download and review.'));
      status.textContent=error.message;
    }
  }
  const originalPick=window.pick;
  if(typeof originalPick==='function'&&!window.__zlFiveYearWrapped){
    window.pick=function(zip,...args){const result=originalPick.call(this,zip,...args);show(zip);return result;};
    window.__zlFiveYearWrapped=true;
  }
  const match=location.hash.match(/^#zip-(\d{5})$/);
  if(match)show(match[1]);
  else if(document.documentElement.getAttribute('data-zl-zip')!=='none'&&typeof sel !== 'undefined' && String(sel).length === 5 && /^[0-9]{5}$/.test(String(sel)))show(String(sel));
})();
