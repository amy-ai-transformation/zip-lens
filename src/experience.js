/* Zip Lens: five clear destinations through one shared public-data research publication.
   This layer organizes navigation and presentation. It does not alter ZIP values,
   calculations, data files, exports, or source attribution. */
(() => {
  'use strict';
  const destinations = [
    {id:'community-overview',title:{en:'Community Overview',es:'Resumen de la comunidad'},sections:['lookup','placestory']},
    {id:'compare-change',title:{en:'Compare & Measure Change',es:'Comparar y medir cambios'},sections:['compare','dashboards','trends']},
    {id:'action-center',title:{en:'Economic & Anti-Poverty Actions',es:'Acciones económicas y contra la pobreza'},sections:['act','assist','officials']},
    {id:'research-accountability',title:{en:'Research & Accountability',es:'Investigación y rendición de cuentas'},sections:['lenses','hope','works','history','accountability','money','policy']},
    {id:'data-sources',title:{en:'Data & Sources',es:'Datos y fuentes'},sections:['data','layers','feedback','method','about','glossary']}
  ];
  const labels = {
    lookup:{en:'Community Overview',es:'Resumen de la comunidad'},
    compare:{en:'Compare & Measure Change',es:'Comparar y medir cambios'},
    act:{en:'Economic & Anti-Poverty Actions',es:'Acciones económicas y contra la pobreza'},
    works:{en:'Research & Accountability',es:'Investigación y rendición de cuentas'},
    data:{en:'Data & Sources',es:'Datos y fuentes'}
  };
  const main=document.querySelector('main.wrap');
  const nav=document.getElementById('secnav');
  const hero=document.querySelector('.hero-in');
  if(!main||!nav||!hero)return;
  function isSpanish(){return(document.documentElement.lang||'en').toLowerCase().startsWith('es');}
  function languageCopy(){return copy[isSpanish()?'es':'en'];}
  function renderNavigation(){
    nav.classList.add('zl-nav');
    nav.setAttribute('aria-label',isSpanish()?'Destinos principales':'Primary destinations');
    const grid=document.createElement('div');grid.className='zl-nav-grid';
    destinations.forEach(item=>{
      const link=document.createElement('a');
      link.href='#'+item.id;
      link.textContent=item.title[isSpanish()?'es':'en'];
      link.dataset.zlDestination=item.id;
      if(window.location.hash==='#'+item.id)link.setAttribute('aria-current','location');
      grid.appendChild(link);
    });
    nav.replaceChildren(grid);
  }
  const copy = {
    en:{
      heroEyebrow:'PUBLIC DATA · COMMUNITY CONDITIONS · PRACTICAL ACTION',
      heroLede:'Explore economic conditions in any U.S. ZIP code. Understand the numbers, compare change over time and find evidence and resources.',
      zipLabel:'Start with a 5-digit ZIP code',
      exampleLabel:'Or explore an example community',
      settingsLabel:'Display and accessibility settings',
      communityTitle:'Community Profile',
      communityIntro:'A clear starting point: key economic measures, local context and the sources behind the numbers.',
      compareTitle:'Compare & Measure Change',
      compareIntro:'Compare communities and explore change across non-overlapping five-year periods.',
      actionsTitle:'Economic & Anti-Poverty Actions',
      researchTitle:'Research & Accountability',
      dataTitle:'Data & Sources',
      trendsLink:'Explore five-year change',
      dataMethodLink:'Read sources, methods and limitations'
    },
    es:{
      heroEyebrow:'DATOS PÚBLICOS · CONDICIONES COMUNITARIAS · ACCIÓN PRÁCTICA',
      heroLede:'Explore las condiciones económicas en cualquier código postal de EE. UU. Comprenda las cifras, compare los cambios y encuentre evidencia y recursos.',
      zipLabel:'Comience con un código postal de 5 dígitos',
      exampleLabel:'O explore una comunidad de ejemplo',
      settingsLabel:'Ajustes de pantalla y accesibilidad',
      communityTitle:'Perfil de la comunidad',
      communityIntro:'Un punto de partida claro: medidas económicas clave, contexto local y fuentes de las cifras.',
      compareTitle:'Comparar y medir cambios',
      compareIntro:'Compare comunidades y explore cambios entre períodos de cinco años que no se superponen.',
      actionsTitle:'Acciones económicas y contra la pobreza',
      researchTitle:'Investigación y rendición de cuentas',
      dataTitle:'Datos y fuentes',
      trendsLink:'Explorar cambios de cinco años',
      dataMethodLink:'Leer fuentes, métodos y limitaciones'
    }
  };
  function createHomeSearch(){
    if(document.getElementById('zl-home-search'))return;
    const finder=document.getElementById('finder'),examples=document.getElementById('zipbtns');
    if(!finder)return;
    const search=document.createElement('div');search.id='zl-home-search';
    search.innerHTML='<div class="zl-search-heading"><p class="zl-kicker" id="zl-zip-label"></p></div><div id="zl-finder-slot"></div><details class="zl-examples"><summary id="zl-example-label"></summary><div id="zl-example-slot"></div></details>';
    const lede=hero.querySelector('.lede');
    if(lede)lede.insertAdjacentElement('afterend',search);else hero.appendChild(search);
    search.querySelector('#zl-finder-slot').appendChild(finder);
    const message=document.getElementById('msg');
    if(message){message.setAttribute('role','status');message.setAttribute('aria-live','polite');message.setAttribute('aria-atomic','true');finder.insertAdjacentElement('afterend',message);}
    if(examples)search.querySelector('#zl-example-slot').appendChild(examples);
    const label=finder.querySelector('label[for="zipin"]');if(label)label.removeAttribute('data-i18n');
    const chips=hero.querySelector('.chips');
    if(chips){
      const coverage=document.createElement('details');coverage.id='zl-coverage';
      coverage.innerHTML='<summary id="zl-coverage-label"></summary><div class="zl-coverage-content"></div>';
      coverage.querySelector('.zl-coverage-content').appendChild(chips);search.appendChild(coverage);
    }
  }
  function organizeDestinations(){
    if(document.getElementById('community-overview'))return;
    destinations.forEach(item=>{
      const wrapper=document.createElement('div');wrapper.className='zl-destination';wrapper.id=item.id;
      wrapper.setAttribute('aria-label',item.title[isSpanish()?'es':'en']);
      const first=document.getElementById(item.sections[0]);if(!first)return;
      first.parentNode.insertBefore(wrapper,first);
      item.sections.forEach(id=>{const section=document.getElementById(id);if(section)wrapper.appendChild(section);});
    });
  }
  function organizeCommunityDetails(){
    const lookup=document.getElementById('lookup');
    if(!lookup||lookup.dataset.zlOrganized)return;
    wrapInDetails(document.getElementById('health'),'zl-health-details','zl-health-summary');
    wrapInDetails(lookup.querySelector('.two.gap14'),'zl-context-details','zl-context-summary');
    wrapInDetails(document.getElementById('zlayers'),'zl-map-details','zl-map-summary');
    wrapInDetails(document.getElementById('share'),'zl-share-details','zl-share-summary');
    lookup.dataset.zlOrganized='true';
  }
  function wrapInDetails(element,id,summaryId){
    if(!element||element.closest('details'))return;
    const details=document.createElement('details');details.className='zl-detail';details.id=id;
    const summary=document.createElement('summary');summary.id=summaryId;
    details.appendChild(summary);element.parentNode.insertBefore(details,element);details.appendChild(element);
  }
  function organizeReadout(){
    const readout=document.getElementById('readout');
    if(!readout||readout.querySelector(':scope > .zl-profile-core'))return;
    const primaryLabels=['Poverty rate','Median household income','Median rent','Renters paying 30%+ of income on rent'];
    const stats=Array.from(readout.querySelectorAll(':scope > .stats .stat, :scope > .sublab + .stats .stat'));
    if(!stats.length)return;
    const labelOf=el=>el.querySelector('.k')?.textContent.trim()||'';
    const primary=primaryLabels.map(label=>stats.find(el=>labelOf(el)===label)).filter(Boolean);
    if(primary.length<2)return;
    const core=document.createElement('div');core.className='stats zl-profile-core';
    core.setAttribute('aria-label',isSpanish()?'Indicadores principales':'Key community measures');
    primary.forEach(el=>core.appendChild(el));
    const supporting=stats.filter(el=>!primary.includes(el));
    const originalStats=readout.querySelector(':scope > .stats');
    const localLabel=readout.querySelector(':scope > .sublab');
    const localStats=localLabel?.nextElementSibling?.classList.contains('stats')?localLabel.nextElementSibling:null;
    if(originalStats)originalStats.replaceWith(core);
    if(localLabel)localLabel.remove();if(localStats)localStats.remove();
    if(supporting.length){
      const details=document.createElement('details');details.className='zl-profile-more';
      const summary=document.createElement('summary');
      summary.textContent=isSpanish()?'Más indicadores de la comunidad':'Additional community measures';
      const grid=document.createElement('div');grid.className='stats';supporting.forEach(el=>grid.appendChild(el));
      details.append(summary,grid);core.insertAdjacentElement('afterend',details);
    }
  }
  function updatePrimarySectionCopy(){
    const t=languageCopy();
    const lookup=document.querySelector('#lookup .head');
    if(lookup){
      const h=lookup.querySelector('h2'),p=lookup.querySelector('p');
      if(h){h.removeAttribute('data-i18n');h.textContent=t.communityTitle;}
      if(p)p.textContent=t.communityIntro;
    }
    const compare=document.querySelector('#compare .head');
    if(compare){
      const h=compare.querySelector('h2'),p=compare.querySelector('p');
      if(h){h.removeAttribute('data-i18n');h.textContent=t.compareTitle;}
      if(p)p.textContent=t.compareIntro;
      if(p&&!document.getElementById('zl-trends-link')){
        const link=document.createElement('a');link.id='zl-trends-link';link.href='#trends';link.textContent=t.trendsLink;
        p.append(' ');p.appendChild(link);
      }else if(document.getElementById('zl-trends-link'))document.getElementById('zl-trends-link').textContent=t.trendsLink;
    }
    const titles={act:t.actionsTitle,works:t.researchTitle,data:t.dataTitle};
    Object.entries(titles).forEach(([id,label])=>{
      const h=document.querySelector('#'+id+' > .head h2');
      if(h){h.removeAttribute('data-i18n');h.textContent=label;}
    });
    const method=document.querySelector('#method .head p');
    if(method&&!document.getElementById('zl-method-link')){
      const link=document.createElement('a');link.id='zl-method-link';link.href='#glossary';link.textContent=t.dataMethodLink;
      method.append(' ');method.appendChild(link);
    }else if(document.getElementById('zl-method-link'))document.getElementById('zl-method-link').textContent=t.dataMethodLink;
  }
  function renderHome(){
    const t=languageCopy();
    const title=hero.querySelector('h1'),eyebrow=hero.querySelector('.eyebrow'),lede=hero.querySelector('.lede');
    if(title)title.textContent='Zip Lens';
    if(eyebrow){eyebrow.removeAttribute('data-i18n');eyebrow.textContent=t.heroEyebrow;}
    if(lede){lede.removeAttribute('data-i18n');lede.textContent=t.heroLede;}
    const zipLabel=document.getElementById('zl-zip-label'),exampleLabel=document.getElementById('zl-example-label');
    const zipInputLabel=document.querySelector('label[for="zipin"]');
    if(zipLabel)zipLabel.textContent=t.zipLabel;if(zipInputLabel)zipInputLabel.textContent=t.zipLabel;
    if(exampleLabel)exampleLabel.textContent=t.exampleLabel;
    const settingsSummary=document.getElementById('zl-settings-summary');
    if(settingsSummary)settingsSummary.textContent=t.settingsLabel;
    const coverageLabel=document.getElementById('zl-coverage-label');
    if(coverageLabel)coverageLabel.textContent=isSpanish()?'Cobertura y fuentes de datos':'Data coverage and sources';
    const summaries={
      'zl-health-summary':isSpanish()?'Salud e indicadores adicionales':'Health and additional indicators',
      'zl-context-summary':isSpanish()?'Contexto y cómo leer las cifras':'Context and how to read the figures',
      'zl-map-summary':isSpanish()?'Mapas y detalles geográficos':'Maps and geographic detail',
      'zl-share-summary':isSpanish()?'Compartir este perfil':'Share this profile'
    };
    Object.entries(summaries).forEach(([id,label])=>{const el=document.getElementById(id);if(el)el.textContent=label;});
    updatePrimarySectionCopy();
  }
  function createSettingsDisclosure(){
    const settings=document.querySelector('#settings .settings');
    if(!settings||document.getElementById('zl-settings-details'))return;
    const details=document.createElement('details');details.id='zl-settings-details';
    const summary=document.createElement('summary');summary.id='zl-settings-summary';
    details.appendChild(summary);details.appendChild(settings);
    document.getElementById('settings').prepend(details);
  }
  function wrapInDetails(element,id,summaryId){
    if(!element||element.closest('details'))return;
    const details=document.createElement('details');details.className='zl-detail';details.id=id;
    const summary=document.createElement('summary');summary.id=summaryId;
    details.appendChild(summary);element.parentNode.insertBefore(details,element);details.appendChild(element);
  }
  function organizeCommunityDetails(){
    const lookup=document.getElementById('lookup');
    if(!lookup||lookup.dataset.zlOrganized)return;
    wrapInDetails(document.getElementById('health'),'zl-health-details','zl-health-summary');
    wrapInDetails(lookup.querySelector('.two.gap14'),'zl-context-details','zl-context-summary');
    wrapInDetails(document.getElementById('zlayers'),'zl-map-details','zl-map-summary');
    wrapInDetails(document.getElementById('share'),'zl-share-details','zl-share-summary');
    lookup.dataset.zlOrganized='true';
  }
  function organizeReadout(){
    const readout=document.getElementById('readout');
    if(!readout||readout.querySelector(':scope > .zl-profile-core'))return;
    const primaryLabels=['Poverty rate','Median household income','Median rent','Renters paying 30%+ of income on rent'];
    const stats=Array.from(readout.querySelectorAll(':scope > .stats .stat, :scope > .sublab + .stats .stat'));
    if(!stats.length)return;
    const labelOf=el=>el.querySelector('.k')?.textContent.trim()||'';
    const primary=primaryLabels.map(label=>stats.find(el=>labelOf(el)===label)).filter(Boolean);
    if(primary.length<2)return;
    const core=document.createElement('div');core.className='stats zl-profile-core';core.setAttribute('aria-label',isSpanish()?'Indicadores principales':'Key community measures');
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
      const summary=document.createElement('summary');summary.textContent=isSpanish()?'Más indicadores de la comunidad':'Additional community measures';
      const grid=document.createElement('div');grid.className='stats';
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
    const titles={act:t.actionsTitle,works:t.researchTitle,data:t.dataTitle};
    Object.entries(titles).forEach(([id,label])=>{
      const h=document.querySelector('#'+id+' > .head h2');
      if(h){h.removeAttribute('data-i18n');h.textContent=label;}
    });
    const method=document.querySelector('#data .head p');
    if(method&&!document.getElementById('zl-method-link')){
      const link=document.createElement('a');link.id='zl-method-link';link.href='#method';link.textContent=t.dataMethodLink;
      method.append(' ');method.appendChild(link);
    } else if(document.getElementById('zl-method-link')) document.getElementById('zl-method-link').textContent=t.dataMethodLink;
  }
  function initialize(){
    createHomeSearch();
    createSettingsDisclosure();
    organizeCommunityDetails();
    organizeReadout();
    organizeDestinations();
    renderHome();
    renderNavigation();
  }
  function updateActiveDestination(){
    const hash=window.location.hash;
    const target=hash?document.getElementById(hash.slice(1)):null;
    const active=target?.closest('.zl-destination')?.id || (hash?destinations.find(d=>d.sections.some(id=>hash==='#'+id))?.id:null);
    nav.querySelectorAll('a[data-zl-destination]').forEach(link=>{
      if(link.dataset.zlDestination===active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('hashchange',()=>{renderNavigation();updateActiveDestination();});
  initialize();
  const originalPick=window.pick;
  if(typeof originalPick==='function'&&!window.__zlPickWrapped){
    window.pick=function(...args){
      const result=originalPick.apply(this,args);
      const target=document.getElementById('lookup');
      const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.requestAnimationFrame(()=>target&&target.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}));
      return result;
    };
    window.__zlPickWrapped=true;
  }
  const readout=document.getElementById('readout');
  if(readout){const observer=new MutationObserver(()=>organizeReadout());observer.observe(readout,{childList:true});organizeReadout();}
  const languageObserver=new MutationObserver(()=>{renderNavigation();renderHome();});
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  updateActiveDestination();
})();
