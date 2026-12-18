/* Zip Lens page layer. Every page is its own HTML file; this script gives each one its menu,
   view links, search box and display settings. It changes organization and explanation only,
   never the data or calculations. window.ZL_PAGE and window.ZL_SITE are written by the build. */
(() => {
  'use strict';
  const PAGE = window.ZL_PAGE, SITE = window.ZL_SITE, ROOT = window.ZL_ROOT || '';
  const main = document.querySelector('main.wrap');
  const nav = document.getElementById('secnav');
  const hero = document.querySelector('.hero-in');
  if (!PAGE || !SITE || !main || !nav || !hero) return;
  document.documentElement.dataset.zlView = PAGE.view;
  document.documentElement.dataset.zlPage = PAGE.key;
  if (PAGE.sections.includes('lookup')) document.documentElement.dataset.zlHasLookup = 'true';
  let pendingHomeProfile = false;
  const hasLookup = PAGE.sections.includes('lookup');
  function isSpanish(){return(document.documentElement.lang||'en').toLowerCase().startsWith('es');}
  function languageCopy(){
    const base=copy[isSpanish()?'es':'en'];
    return PAGE.view==='research'?Object.assign({},base,researchCopy[isSpanish()?'es':'en']):base;
  }
  const L = obj => obj[isSpanish() ? 'es' : 'en'];
  /* The selected ZIP rides along in the address so it follows you from page to page. */
  const zipHash = () => (/^#zip-\d{5}$/.test(window.location.hash) ? window.location.hash : '');
  const urlFor = (slug, hash) => ROOT + (slug ? slug + '/' : '') + (window.ZL_INDEX || '') + (hash || '');
  function renderNavigation(){
    nav.classList.add('zl-nav');
    nav.setAttribute('aria-label', isSpanish() ? 'Páginas de esta vista' : 'Pages in this view');
    const list = document.createElement('div'); list.className = 'zl-nav-grid';
    SITE.views[PAGE.view].pages.filter(p => !p.footer).forEach(p => {
      const a = document.createElement('a');
      a.href = urlFor(p.slug, zipHash()); a.textContent = L(p.label); a.dataset.zlPageLink = p.key;
      if (p.key === PAGE.key) a.setAttribute('aria-current', 'page');
      list.appendChild(a);
    });
    nav.replaceChildren(list);
  }
  /* A bar that is always on screen: the two views and the pages of the view you are in, so nothing needs a scroll back up. */
  function renderStickyNav(){
    let bar=document.getElementById('zl-sticky');
    if(!bar){
      bar=document.createElement('nav');bar.id='zl-sticky';bar.className='zl-sticky';
      const skip=document.querySelector('a.skip');
      if(skip&&skip.parentNode===document.body)skip.insertAdjacentElement('afterend',bar);else document.body.insertBefore(bar,document.body.firstChild);
      document.body.classList.add('zl-has-sticky');
    }
    const es=isSpanish();
    bar.setAttribute('aria-label',es?'Vistas y páginas':'Views and pages');
    const views=document.createElement('div');views.className='zl-sticky-views';
    ['community','research'].forEach(v=>{
      const first=SITE.views[v].pages[0];
      const a=document.createElement('a');a.href=urlFor(first.slug,zipHash());
      a.textContent=v==='research'?(es?'Investigación':'Research'):(es?'Comunidad':'Community');
      if(v===PAGE.view)a.setAttribute('aria-current','true');
      views.appendChild(a);
    });
    const list=document.createElement('div');list.className='zl-sticky-list';
    SITE.views[PAGE.view].pages.filter(p=>!p.footer).forEach(p=>{
      const a=document.createElement('a');a.href=urlFor(p.slug,zipHash());a.textContent=L(p.label);a.dataset.zlStickyLink=p.key;
      if(p.key===PAGE.key)a.setAttribute('aria-current','page');
      list.appendChild(a);
    });
    bar.replaceChildren(views,list);
  }
  /* At the end of each page, the other pages of the view, so nobody has to scroll back up to move on. */
  const PAGE_BLURB={
    en:{lookup:'Look up any ZIP code.',compare:'Put two places side by side.','get-help':'Find help and ways to act.',stories:'Stories and what helped.',evidence:'Research, programs and audits.',history:'How we got here, from the 1600s to now.',data:'The dataset, methods and limitations.'},
    es:{lookup:'Busque cualquier código postal.',compare:'Ponga dos lugares lado a lado.','get-help':'Encuentre ayuda y formas de actuar.',stories:'Historias y lo que ayudó.',evidence:'Investigaciones, programas y auditorías.',history:'Cómo llegamos aquí, desde el siglo XVII.',data:'Los datos, los métodos y sus límites.'}
  };
  function renderPageEnd(){
    const main=document.querySelector('main'); if(!main)return;
    let box=document.getElementById('zl-keep-going');
    const es=isSpanish();
    if(!box){box=document.createElement('section');box.id='zl-keep-going';box.className='zl-keep-going';const foot=main.querySelector('footer');if(foot)foot.insertAdjacentElement('beforebegin',box);else main.appendChild(box);}
    const h=document.createElement('h2');h.textContent=es?'Siga explorando':'Keep exploring';
    const grid=document.createElement('div');grid.className='zl-keep-grid';
    SITE.views[PAGE.view].pages.filter(p=>!p.footer&&p.key!==PAGE.key).forEach(p=>{
      const a=document.createElement('a');a.href=urlFor(p.slug,zipHash());
      const t=document.createElement('strong');t.textContent=L(p.label);
      const d=document.createElement('span');d.textContent=(PAGE_BLURB[es?'es':'en']||{})[p.key]||'';
      a.append(t,d);grid.appendChild(a);
    });
    box.replaceChildren(h,grid);
  }
  /* About, privacy and help are linked from the footer, as on most sites, not from the top menu. */
  function renderFooterLinks(){
    const slot = document.getElementById('zl-foot-links'); if (!slot) return;
    const about = SITE.views[PAGE.view].pages.find(p => p.footer); if (!about) return;
    const es = isSpanish();
    const links = [[es ? 'Preguntas y ayuda' : 'Help and questions', '#faq'], [es ? 'Acerca de y privacidad' : 'About and privacy', ''], [es ? 'Accesibilidad' : 'Accessibility', '#accessibility']];
    slot.replaceChildren();
    links.forEach(([text, hash]) => {
      slot.append(' · ');
      const a = document.createElement('a'); a.textContent = text; a.href = urlFor(about.slug, hash);
      if (PAGE.key === about.key && !hash) a.setAttribute('aria-current', 'page');
      slot.append(a);
    });
  }
  function createViewSelector(){
    if (document.getElementById('zl-view-switcher')) return;
    const box = document.createElement('div'); box.id = 'zl-view-switcher'; box.className = 'zl-view-switcher';
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', isSpanish() ? 'Elija una vista de Zip Lens' : 'Choose a Zip Lens view');
    box.innerHTML = '<div class="zl-view-options"></div>';
    const opts = box.firstChild;
    Object.entries(SITE.views).forEach(([id, v]) => {
      const a = document.createElement('a'); a.className = 'zl-view-choice'; a.dataset.zlViewChoice = id;
      a.href = urlFor(v.pages[0].slug, zipHash());
      a.innerHTML = '<span class="zl-view-label"></span><span class="zl-view-description"></span>';
      if (id === PAGE.view) a.setAttribute('aria-current', 'true');
      opts.appendChild(a);
    });
    const lede = hero.querySelector('.lede');
    if (lede) lede.insertAdjacentElement('afterend', box); else hero.appendChild(box);
  }
  function renderChrome(){
    document.querySelectorAll('[data-zl-view-choice]').forEach(a => {
      const v = SITE.views[a.dataset.zlViewChoice];
      a.querySelector('.zl-view-label').textContent = L(v.label);
      a.querySelector('.zl-view-description').textContent = L(v.description);
    });
    const eyebrow = hero.querySelector('.eyebrow'), title = hero.querySelector('h1'), lede = hero.querySelector('.lede');
    if (!hasLookup) {
      if (eyebrow) { eyebrow.removeAttribute('data-i18n'); eyebrow.textContent = L(SITE.views[PAGE.view].label).toUpperCase() + ' · ZIP LENS'; }
      if (title) title.textContent = PAGE.title;
      if (lede) lede.hidden = true;
    }
  }
  /* Links and buttons that point at a section living on another page go to that page. */
  function pageForTarget(id){
    const list = SITE.where[id]; if (!list || !list.length) return null;
    return list.find(p => p.view === PAGE.view) || list[0];
  }
  function onThisPage(id){const el=document.getElementById(id);return !!el && !el.closest('[hidden]');}
  function go(id){
    if (onThisPage(id)) return false;
    const p = pageForTarget(id); if (!p) return false;
    window.location.href = urlFor(p.slug, '#' + id); return true;
  }
  function routeHash(){
    const id = decodeURIComponent((window.location.hash || '').slice(1));
    if (!id || /^zip-\d{5}$/.test(id)) return;
    if (!onThisPage(id)) { go(id); return; }
    const el = document.getElementById(id), d = el.closest('details'); if (d) d.open = true;
    el.scrollIntoView({block:'start'});
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), g = e.target.closest('[data-goto]');
    const id = a ? decodeURIComponent(a.getAttribute('href').slice(1)) : g ? g.dataset.goto : '';
    if (!id || /^zip-\d{5}$/.test(id)) return;
    if (!onThisPage(id) && pageForTarget(id)) { e.preventDefault(); e.stopPropagation(); go(id); }
  }, true);
  /* Carry the selected ZIP to the next page at the moment of the click. */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-zl-page-link], a[data-zl-view-choice], #zl-sticky a, #zl-keep-going a'); if (!a || a.getAttribute('href').charAt(0)==='#') return;
    const base = a.getAttribute('href').split('#')[0]; a.setAttribute('href', base + zipHash());
  }, true);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-open-settings]') && window.zlOpenAccessibility) window.zlOpenAccessibility();
  });
  window.addEventListener('hashchange', () => { renderNavigation(); renderStickyNav(); renderPageEnd(); document.querySelectorAll('[data-zl-view-choice]').forEach(a => { a.href = urlFor(SITE.views[a.dataset.zlViewChoice].pages[0].slug, zipHash()); }); routeHash(); });
  // Researchers are not looking for "their community": the Research view talks about ZIP codes, measures and sources.
  const researchCopy = {
    en:{
      heroEyebrow:'RESEARCH · ZIP LENS',
      heroTitle:'Economic and health measures by ZIP code',
      heroLede:'Census and CDC measures for any U.S. ZIP code, with margins of error, sources and vintage.',
      zipLabel:'Look up a ZIP code',
      communityTitle:'ZIP profile',
      communityIntro:'Key measures with their margins of error, definitions and sources.',
      compareTitle:'Compare ZIP codes',
      compareIntro:'Compare any two ZIP codes you type, or see how one ZIP changed between two five-year periods.'
    },
    es:{
      heroEyebrow:'INVESTIGACIÓN · ZIP LENS',
      heroTitle:'Medidas económicas y de salud por código postal',
      heroLede:'Medidas del Censo y los CDC para cualquier código postal de EE. UU., con márgenes de error, fuentes y vigencia.',
      zipLabel:'Busque un código postal',
      communityTitle:'Perfil del código postal',
      communityIntro:'Medidas principales con sus márgenes de error, definiciones y fuentes.',
      compareTitle:'Comparar códigos postales',
      compareIntro:'Compare dos códigos postales que escriba, o vea cómo cambió uno entre dos periodos de cinco años.'
    }
  };
  const copy = {
    en:{
      heroEyebrow:'THE COMMUNITY ATLAS',
      heroLede:'Understand your community. See what’s changing. Find a way forward.',
      heroTitle:'Economic well-being in your community',
      zipLabel:'Find your community',
      zipFieldLabel:'Enter a U.S. ZIP code',
      exampleLabel:'Or try a sample ZIP code',
      settingsLabel:'Display and accessibility settings',
      communityTitle:'Your community at a glance',
      communityIntro:'A plain-language snapshot of key measures, what they mean, and where the numbers come from.',
      compareTitle:'Compare two places',
      compareIntro:'Type any two ZIP codes to see them side by side. The Census figures come with margins of error, so you can tell a real gap from a small difference.',
      actionsTitle:'Explore practical actions',
      researchTitle:'Research & evidence',
      researchIntro:'Detailed measures, source definitions, uncertainty, methods and limitations for research, teaching and policy analysis.',
      whatWorksTitle:'Evidence and programs',
      dataTitle:'Data, methods & sources',
      trendsLink:'Explore change over time',
      dataMethodLink:'Read methodology and limitations'
    },
    es:{
      heroEyebrow:'EL ATLAS COMUNITARIO',
      heroLede:'Comprenda su comunidad. Vea qué está cambiando. Encuentre un camino a seguir.',
      heroTitle:'Bienestar económico en su comunidad',
      zipLabel:'Encuentre su comunidad',
      zipFieldLabel:'Ingrese un código postal de EE. UU.',
      exampleLabel:'O pruebe un código postal de ejemplo',
      settingsLabel:'Ajustes de pantalla y accesibilidad',
      communityTitle:'Su comunidad de un vistazo',
      communityIntro:'Un resumen claro de las medidas principales, su significado y el origen de las cifras.',
      compareTitle:'Comparar dos lugares',
      compareIntro:'Escriba dos códigos postales para verlos lado a lado. Las cifras del Censo traen márgenes de error, para distinguir una diferencia real de una pequeña.',
      actionsTitle:'Explore acciones prácticas',
      researchTitle:'Investigación y evidencia',
      researchIntro:'Medidas detalladas, definiciones de fuentes, incertidumbre, métodos y limitaciones para investigación, enseñanza y análisis de políticas.',
      whatWorksTitle:'Evidencia y programas',
      dataTitle:'Datos, métodos y fuentes',
      trendsLink:'Explorar cambios a través del tiempo',
      dataMethodLink:'Leer metodología y limitaciones'
    }
  };
  function createHomeSearch(){
    if(document.getElementById('zl-home-search'))return;
    const finder=document.getElementById('finder'),examples=document.getElementById('zipbtns');
    if(!finder)return;
    const search=document.createElement('div');search.id='zl-home-search';
    search.innerHTML='<div class="zl-search-heading"><p class="zl-kicker" id="zl-zip-label"></p></div><div id="zl-finder-slot"></div><details class="zl-examples"><summary id="zl-example-label"></summary><div id="zl-example-slot"></div></details>';
    const anchor=hero.querySelector('.zl-view-switcher')||hero.querySelector('.lede');
    if(anchor)anchor.insertAdjacentElement('afterend',search);else hero.appendChild(search);
    search.querySelector('#zl-finder-slot').appendChild(finder);
    const message=document.getElementById('msg');
    if(message){message.setAttribute('role','status');message.setAttribute('aria-live','polite');message.setAttribute('aria-atomic','true');finder.insertAdjacentElement('afterend',message);}
    search.addEventListener('submit',()=>{pendingHomeProfile=true;},true);
    search.addEventListener('click',event=>{if(event.target.closest('[data-z]'))pendingHomeProfile=true;},true);
    if(examples)search.querySelector('#zl-example-slot').appendChild(examples);
    const label=finder.querySelector('label[for="zipin"]');if(label)label.removeAttribute('data-i18n');
    const chips=hero.querySelector('.chips');
    if(chips){
      const coverage=document.createElement('details');coverage.id='zl-coverage';
      coverage.innerHTML='<summary id="zl-coverage-label"></summary><div class="zl-coverage-content"></div>';
      coverage.querySelector('.zl-coverage-content').appendChild(chips);search.appendChild(coverage);
    }
  }
  function renderHome(){
    const t=languageCopy();
    const title=hero.querySelector('h1'),eyebrow=hero.querySelector('.eyebrow'),lede=hero.querySelector('.lede');
    if(title)title.textContent=t.heroTitle;
    if(eyebrow){eyebrow.removeAttribute('data-i18n');eyebrow.textContent=t.heroEyebrow;}
    if(lede){lede.removeAttribute('data-i18n');lede.textContent=t.heroLede;}
    const zipLabel=document.getElementById('zl-zip-label'),exampleLabel=document.getElementById('zl-example-label');
    const zipInputLabel=document.querySelector('label[for="zipin"]');
    if(zipLabel)zipLabel.textContent=t.zipLabel;if(zipInputLabel)zipInputLabel.textContent=t.zipFieldLabel;
    if(exampleLabel)exampleLabel.textContent=t.exampleLabel;
    renderAccessibilityCopy();
    renderChrome();
    const coverageLabel=document.getElementById('zl-coverage-label');
    if(coverageLabel)coverageLabel.textContent=isSpanish()?'Cobertura y fuentes de datos':'Data coverage and sources';
    const summaries={
      'zl-health-summary':isSpanish()?'Salud e indicadores adicionales':'Health and additional indicators',
      'zl-context-summary':isSpanish()?'Contexto y cómo leer las cifras':'Context and how to read the figures',
      'zl-map-summary':isSpanish()?(PAGE.view==='research'?'Geografía del código postal':'Geografía de la comunidad'):(PAGE.view==='research'?'ZIP geography':'Community geography'),
      'zl-share-summary':isSpanish()?'Compartir este perfil':'Share this profile'
    };
    Object.entries(summaries).forEach(([id,label])=>{const el=document.getElementById(id);if(el)el.textContent=label;});
    updatePrimarySectionCopy();
  }
  /* Accessibility is its own clear control in the top bar: display, text size and motion. Nothing else lives in it. */
  function createAccessibility(){
    const settings=document.querySelector('#settings .settings'),topNavigation=hero.querySelector('.topnav');
    if(!settings||!topNavigation||document.getElementById('zl-a11y-btn'))return;
    const button=document.createElement('button');button.type='button';button.id='zl-a11y-btn';button.className='zl-a11y-btn';
    button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','zl-a11y-panel');
    button.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="6.6" r="1.7" fill="currentColor"/><path d="M6.4 9.4l5.6 1 5.6-1M12 10.4v3.2m0 0l-2.6 5m2.6-5l2.6 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span id="zl-a11y-label"></span>';
    const panel=document.createElement('div');panel.id='zl-a11y-panel';panel.className='zl-a11y-panel';panel.setAttribute('role','region');panel.hidden=true;
    panel.innerHTML='<div class="zl-a11y-head"><h2 id="zl-a11y-title"></h2><button type="button" class="btn zl-a11y-close" id="zl-a11y-close"></button></div><div id="zl-a11y-slot"></div><p class="small zl-a11y-note" id="zl-a11y-note"></p>';
    panel.querySelector('#zl-a11y-slot').appendChild(settings);
    panel.setAttribute('aria-labelledby','zl-a11y-title');
    const lang=topNavigation.querySelector('.langtog');
    if(lang)lang.insertAdjacentElement('beforebegin',button);else topNavigation.appendChild(button);
    topNavigation.insertAdjacentElement('afterend',panel);
    const setOpen=open=>{panel.hidden=!open;button.setAttribute('aria-expanded',String(open));};
    button.addEventListener('click',()=>{setOpen(panel.hidden);if(!panel.hidden){const first=panel.querySelector('select,input');if(first)first.focus({preventScroll:true});}});
    panel.querySelector('#zl-a11y-close').addEventListener('click',()=>{setOpen(false);button.focus();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){setOpen(false);button.focus();}});
    window.zlOpenAccessibility=()=>{setOpen(true);panel.scrollIntoView({block:'start'});const first=panel.querySelector('select,input');if(first)first.focus({preventScroll:true});};
  }
  function renderAccessibilityCopy(){
    const sp=isSpanish();
    const set=(id,t)=>{const el=document.getElementById(id);if(el)el.textContent=t;};
    set('zl-a11y-label',sp?'Accesibilidad':'Accessibility');
    set('zl-a11y-title',sp?'Accesibilidad y pantalla':'Accessibility');
    set('zl-a11y-close',sp?'Cerrar':'Close');
    const note=document.getElementById('zl-a11y-note');
    if(note)note.innerHTML=sp?'Sus elecciones se recuerdan en este navegador y se aplican a todas las páginas. <a href="#accessibility">Más sobre accesibilidad</a>':'Your choices are remembered in this browser and apply to every page. <a href="#accessibility">More about accessibility</a>';
  }
  function wrapInDetails(element,id,summaryId){
    if(!element||element.closest('details'))return;
    const details=document.createElement('details');details.className='zl-detail';details.id=id;
    const summary=document.createElement('summary');summary.id=summaryId;if(id==='zl-map-details'||id==='zl-health-details')details.open=true;
    details.appendChild(summary);element.parentNode.insertBefore(details,element);details.appendChild(element);
  }
  function organizeCommunityDetails(){
    const lookup=document.getElementById('lookup');
    if(!lookup||lookup.dataset.zlOrganized)return;
    wrapInDetails(document.getElementById('health'),'zl-health-details','zl-health-summary');
    /* The "how to read a ZIP" block, the map of sample places and the layer table are not shown on the profile. */
    const how=lookup.querySelector('.two.gap14');if(how)how.hidden=true;
    const layers=document.getElementById('zlayers');if(layers)layers.hidden=true;
    wrapInDetails(document.getElementById('share'),'zl-share-details','zl-share-summary');
    lookup.dataset.zlOrganized='true';
  }
  function organizeReadout(){
    const readout=document.getElementById('readout');
    if(!readout||readout.querySelector(':scope > .zl-profile-core'))return;
    const primaryLabels=['Poverty rate','Median household income','Median rent','Renters paying 30%+ of income on rent'];
    readout.classList.add('zl-editorial-readout');
    readout.querySelector('.readout-head')?.classList.add('zl-readout-masthead');
    const stats=Array.from(readout.querySelectorAll(':scope > .stats .stat, :scope > .sublab + .stats .stat'));
    stats.forEach(el=>el.classList.add('zl-editorial-metric'));
    if(!stats.length)return;
    const labelOf=el=>el.querySelector('.k')?.textContent.trim()||'';
    const primary=primaryLabels.map(label=>stats.find(el=>labelOf(el)===label)).filter(Boolean);
    if(primary.length<2)return;
    const core=document.createElement('div');core.className='stats zl-profile-core zl-metric-leads';core.setAttribute('aria-label',isSpanish()?'Indicadores principales':'Key community measures');
    primary.forEach(el=>core.appendChild(el));
    const supporting=stats.filter(el=>!primary.includes(el));
    const originalStats=readout.querySelector(':scope > .stats');
    const localLabel=readout.querySelector(':scope > .sublab');
    const localStats=localLabel?.nextElementSibling?.classList.contains('stats')?localLabel.nextElementSibling:null;
    if(originalStats)originalStats.replaceWith(core);
    if(localLabel)localLabel.remove();
    if(localStats)localStats.remove();
    if(supporting.length){
      const details=document.createElement('details');details.className='zl-profile-more';
      const summary=document.createElement('summary');summary.textContent=isSpanish()?(PAGE.view==='research'?'Más medidas':'Más indicadores de la comunidad'):(PAGE.view==='research'?'Additional measures':'Additional community measures');
      const grid=document.createElement('div');grid.className='stats zl-supporting-metrics';
      supporting.forEach(el=>grid.appendChild(el));
      details.append(summary,grid);
      core.insertAdjacentElement('afterend',details);
    }
  }
  function updatePrimarySectionCopy(){
    const t=languageCopy();
    const lookup=document.querySelector('#lookup .head');
    if(lookup){
      const h=lookup.querySelector('h2'),p=lookup.querySelector('p');
      if(h){h.removeAttribute('data-i18n');h.textContent=t.communityTitle;}
      if(p){p.textContent=t.communityIntro;}
    }
    const compare=document.querySelector('#compare .head');
    if(compare){
      const h=compare.querySelector('h2'),p=compare.querySelector('p');
      if(h){h.removeAttribute('data-i18n');h.textContent=t.compareTitle;}
      if(p)p.textContent=t.compareIntro;
      if(p&&!document.getElementById('zl-trends-link')){
        const link=document.createElement('a');link.id='zl-trends-link';link.href='#trends';link.textContent=t.trendsLink;
        p.append(' ');p.appendChild(link);
      } else if(document.getElementById('zl-trends-link')) document.getElementById('zl-trends-link').textContent=t.trendsLink;
    }
    const titles={act:t.actionsTitle,lenses:t.researchTitle,works:t.whatWorksTitle,data:t.dataTitle};
    Object.entries(titles).forEach(([id,label])=>{
      const h=document.querySelector('#'+id+' > .head h2');
      if(h){h.removeAttribute('data-i18n');h.textContent=label;}
    });
    const researchDescription=document.querySelector('#lenses > .head p');
    if(researchDescription)researchDescription.textContent=t.researchIntro;
    const method=document.querySelector('#data .head p');
    if(method&&!document.getElementById('zl-method-link')){
      const link=document.createElement('a');link.id='zl-method-link';link.href='#method';link.textContent=t.dataMethodLink;
      method.append(' ');method.appendChild(link);
    } else if(document.getElementById('zl-method-link')) document.getElementById('zl-method-link').textContent=t.dataMethodLink;
  }
  function enhanceDisclosures(){
    const language=isSpanish();
    document.querySelectorAll('details > summary').forEach(summary=>{
      if(summary.dataset.zlDisclosureEnhanced==='true')return;
      const details=summary.parentElement;
      if(!details)return;
      summary.dataset.zlDisclosureEnhanced='true';
      const hint=document.createElement('span');
      hint.className='zl-disclosure-hint';
      hint.setAttribute('aria-hidden','true');
      summary.appendChild(hint);
      const update=()=>{
        hint.textContent=details.open ? (language?'Cerrar':'Close') : (language?'Ver información':'View details');
        summary.setAttribute('aria-label',(summary.textContent.replace(/Ver información|View details|Cerrar|Close/g,'').trim()||'Additional information')+(details.open?(language?' — seleccionar para cerrar':' — select to close'):(language?' — seleccionar para ver información adicional':' — select to view additional information')));
      };
      details.addEventListener('toggle',update);
      update();
    });
  }



  /* A simple ZIP box on every page that has no lookup of its own. It drives the same lookup as the home page, so anything
     on the page that reacts to the selected ZIP updates, and it always shows a short answer for that ZIP with links on. */
  const zipBarCopy = {
    en:{label:'Type a ZIP code to see it here',go:'Show',five:'Enter five digits.',now:'Showing',zip:'ZIP',county:'County',pov:'Poverty rate',inc:'Median household income',pop:'Population',
      profile:'Full profile for this ZIP',compare:'Compare with another place',help:'Get help for this ZIP',data:'Export this ZIP as CSV',hist:n=>n+(n===1?' history entry is':' history entries are')+' pinned to this ZIP.',noHist:'No history entries are pinned to this ZIP. The national history is below.'},
    es:{label:'Escriba un código postal para verlo aquí',go:'Mostrar',five:'Ingrese cinco dígitos.',now:'Mostrando',zip:'Código postal',county:'Condado',pov:'Tasa de pobreza',inc:'Ingreso mediano del hogar',pop:'Población',
      profile:'Perfil completo de este código postal',compare:'Comparar con otro lugar',help:'Obtener ayuda para este código postal',data:'Exportar este código postal en CSV',hist:n=>n+(n===1?' entrada de historia está':' entradas de historia están')+' vinculadas a este código postal.',noHist:'No hay entradas de historia vinculadas a este código postal. La historia nacional está abajo.'}
  };

  /* On the pages that have their own lookup, a direct way from the ZIP you just looked up to comparing it with another place. */
  function renderCompareLink(){
    if(!hasLookup)return;
    const search=document.getElementById('zl-home-search');if(!search)return;
    let p=document.getElementById('zl-compare-link');
    if(!p){p=document.createElement('p');p.id='zl-compare-link';p.className='zl-compare-link';const anchor=document.getElementById('zl-finder-slot')||search;anchor.insertAdjacentElement('afterend',p);}
    const page=SITE.views[PAGE.view].pages.find(x=>x.key==='compare');
    if(!page||typeof sel==='undefined'){p.hidden=true;return;}
    p.hidden=false;
    const text=isSpanish()?'Comparar el código postal '+sel+' con otro lugar':'Compare ZIP '+sel+' with another place';
    p.innerHTML='<a></a>';const a=p.firstChild;a.textContent=text;a.href=urlFor(page.slug,'#zip-'+sel);
  }
  /* Community pages start empty: nothing is shown for a ZIP until the visitor types one. */
  function renderZipPrompt(){
    if(!(PAGE.view==='community'?['lookup','get-help']:['lookup','compare','data']).includes(PAGE.key))return;
    if(document.documentElement.getAttribute('data-zl-zip')!=='none'){const old=document.getElementById('zl-zip-first');if(old)old.remove();return;}
    let p=document.getElementById('zl-zip-first');
    if(!p){
      p=document.createElement('p');p.id='zl-zip-first';p.className='zl-zip-first';
      const anchor=document.getElementById('zl-home-search')||document.getElementById('zl-zipbar');
      if(!anchor)return;anchor.insertAdjacentElement('afterend',p);
    }
    const es=isSpanish();
    p.textContent=PAGE.view==='research'?(es?'Escriba un código postal arriba para ver su perfil, su comparación y su descarga.':'Type a ZIP code above to see its profile, five-year change and download.'):PAGE.key==='get-help'?(es?'Escriba su código postal arriba para ver la ayuda de su estado.':'Type your ZIP code above to see help for your state.'):(es?'Escriba su código postal arriba para ver su comunidad.':'Type your ZIP code above to see your community.');
  }
  function createZipBar(){
    /* The history page is the same for everyone, so it has no ZIP box. */
    if(PAGE.key==='history')return;
    if(document.getElementById('zl-zipbar'))return;
    const anchor=hero.querySelector('.zl-view-switcher')||hero.querySelector('.lede')||hero.querySelector('h1');
    if(!anchor)return;
    const form=document.createElement('form');form.id='zl-zipbar';form.className='zl-zipbar';form.setAttribute('role','search');form.noValidate=true;
    form.innerHTML='<label for="zl-zipbar-in" id="zl-zipbar-label"></label><div class="zl-zipbar-row"><input type="text" id="zl-zipbar-in" inputmode="numeric" maxlength="5" autocomplete="off" pattern="[0-9]{5}" placeholder="32304"><button class="btn" type="submit" id="zl-zipbar-go"></button></div><p id="zl-zipbar-msg" class="small" role="status" aria-live="polite"></p><div id="zl-zipbar-card" class="zl-zipbar-card"></div>';
    anchor.insertAdjacentElement('afterend',form);
    const input=form.querySelector('#zl-zipbar-in'),msg=form.querySelector('#zl-zipbar-msg');
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const v=input.value.trim();
      if(!/^\d{5}$/.test(v)){msg.textContent=L(zipBarCopy).five;return;}
      if(typeof lookup==='function')lookup(v);
    });
    // The template's lookup writes its progress ("Looking up...", "does not have a matching ZCTA...") to #msg: mirror it here.
    const source=document.getElementById('msg');
    if(source)new MutationObserver(()=>{msg.textContent=source.textContent;}).observe(source,{childList:true,characterData:true,subtree:true});
    renderZipBar();
  }
  function renderZipBar(){
    const form=document.getElementById('zl-zipbar');if(!form)return;
    const c=L(zipBarCopy);
    form.querySelector('#zl-zipbar-label').textContent=c.label;
    form.querySelector('#zl-zipbar-go').textContent=c.go;
    const card=form.querySelector('#zl-zipbar-card');
    const d=typeof sel!=='undefined'&&typeof BYZ!=='undefined'?BYZ[sel]:null;
    if(!d){card.innerHTML='';return;}
    const esc=x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const fact=(k,v)=>v==null?'':'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>';
    const money=v=>v==null?null:'$'+Math.round(v).toLocaleString('en-US');
    const hash='#zip-'+sel,pages=SITE.views[PAGE.view].pages,find=key=>pages.find(p=>p.key===key);
    const link=(p,text)=>p?'<a href="'+esc(urlFor(p.slug,hash))+'">'+esc(text)+'</a>':'';
    const links=[link(find('lookup'),c.profile)];
    if(PAGE.key!=='compare')links.push(link(find('compare'),c.compare));
    if(PAGE.view==='community'&&PAGE.key!=='get-help')links.push(link(find('get-help'),c.help));
    if(PAGE.view==='research'&&PAGE.key!=='data')links.push(link(find('data'),c.data));
    let extra='';
    if(PAGE.key==='history'&&typeof H!=='undefined'){const n=H.filter(h=>h.zip===sel).length;extra='<p class="small">'+esc(n?c.hist(n):c.noHist)+'</p>';}
    card.innerHTML='<h2 class="zl-zipbar-title">'+esc(c.now)+' '+esc(d.place)+' <span class="muted">'+esc(c.zip)+' '+esc(sel)+'</span></h2>'+
      '<dl class="zl-zipbar-facts">'+fact(c.county,d.county)+fact(c.pop,d.pop==null?null:Math.round(d.pop).toLocaleString('en-US'))+fact(c.pov,d.pov==null?null:d.pov.toFixed(1)+'%'+(d.povM!=null?' \u00b1'+d.povM.toFixed(1):''))+fact(c.inc,money(d.inc)+(d.incM!=null?' \u00b1'+money(d.incM).slice(1):''))+'</dl>'+extra+
      '<p class="zl-zipbar-links">'+links.filter(Boolean).join(' ')+'</p>';
  }

  /* The community view is for typing in your own ZIP codes. The 18-place sample map, scatter, table and the layer-by-layer
     data table are for researchers, so they stay in the Research view. */
  function hideForCommunity(){
    ['zlayers','scatter','tbl'].forEach(id=>{const e=document.getElementById(id);if(e)e.hidden=true;});
    const map=document.getElementById('mapbox');if(map){map.hidden=true;if(map.parentElement&&map.parentElement.classList.contains('two'))map.parentElement.hidden=true;}
  }
  /* "Read the entry in History" lives on the Research History page; open it with that entry selected. */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hgo]'); if (!b || onThisPage('history')) return;
    const p = pageForTarget('history'); if (!p) return;
    e.preventDefault(); e.stopPropagation();
    window.location.href = urlFor(p.slug, '').replace(/#.*$/, '') + '?h=' + encodeURIComponent(b.dataset.hgo) + (typeof sel !== 'undefined' ? '#zip-' + sel : '');
  }, true);
  function openRequestedHistoryEntry(){
    if(PAGE.key!=='history'||typeof H==='undefined')return;
    const id=new URLSearchParams(window.location.search).get('h');
    if(id&&H.some(x=>x.id===id)){hsel=id;era='all';renderHistory();}
  }
  function initialize(){
    createViewSelector();
    if (hasLookup) createHomeSearch(); else createZipBar();
    renderCompareLink();
    createAccessibility();
    hideForCommunity();
    openRequestedHistoryEntry();
    organizeCommunityDetails();
    organizeReadout();
    enhanceDisclosures();
    renderHome();
    renderNavigation();
    renderStickyNav();
    renderPageEnd();
    renderFooterLinks();
    renderZipPrompt();
    renderChrome();
    const roleSelect=document.getElementById('role');
    if(roleSelect&&roleSelect.options.length){roleSelect.value=PAGE.view==='research'?'res':'self';roleSelect.dispatchEvent(new Event('change'));}
    document.title = PAGE.title + ' | Zip Lens';
  }
  initialize();
  const originalPick=window.pick;
  if(typeof originalPick==='function'&&!window.__zlPickWrapped){
    window.pick=function(...args){
      const shouldScroll=pendingHomeProfile;
      pendingHomeProfile=false;
      document.documentElement.setAttribute('data-zl-zip','set');
      const result=originalPick.apply(this,args);
      renderZipBar();
      renderCompareLink();
      if(shouldScroll){
        const target=document.getElementById('lookup');
        const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.requestAnimationFrame(()=>target&&target.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}));
      }
      return result;
    };
    window.__zlPickWrapped=true;
  }
  const readout=document.getElementById('readout');
  if(readout){const observer=new MutationObserver(()=>organizeReadout());observer.observe(readout,{childList:true});organizeReadout();}
  const status=document.getElementById('msg');
  if(status){
    const statusObserver=new MutationObserver(()=>{
      if(!pendingHomeProfile)return;
      const message=status.textContent.trim();
      if(message&& !message.startsWith('Looking up '))pendingHomeProfile=false;
    });
    statusObserver.observe(status,{childList:true,characterData:true,subtree:true});
  }
  const languageObserver=new MutationObserver(()=>{renderHome();renderNavigation();renderStickyNav();renderPageEnd();renderFooterLinks();renderZipPrompt();renderZipBar();renderCompareLink();});
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  routeHash();
  window.addEventListener('load',()=>setTimeout(()=>{if((window.location.hash||'').length>1&&!/^#zip-/.test(window.location.hash))routeHash();},80));
})();
