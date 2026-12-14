/* Zip Lens: two clear routes through one shared public-data application.
   This layer changes navigation and section visibility only. It does not alter
   ZIP values, calculations, data files, exports, or source attribution. */
(() => {
  'use strict';
  const sectionModes = {
    placestory:'glance', act:'glance', assist:'glance', officials:'glance', hope:'glance',
    compare:'explorer', dashboards:'explorer', trends:'explorer', money:'explorer',
    works:'explorer', history:'explorer', accountability:'explorer', data:'explorer',
    layers:'explorer', policy:'explorer'
  };
  const navigation = {
    glance: [
      {title:{en:'Community Overview',es:'Resumen de la comunidad'},ids:['lookup']},
      {title:{en:'Compare & Measure Change',es:'Comparar y medir cambios'},ids:['compare']},
      {title:{en:'Economic & Anti-Poverty Actions',es:'Acciones económicas y contra la pobreza'},ids:['act']},
      {title:{en:'Research & Evidence',es:'Investigación y evidencia'},ids:['works']},
      {title:{en:'Data & Methodology',es:'Datos y metodología'},ids:['data']}
    ],
    explorer: [
      {title:{en:'Community Overview',es:'Resumen de la comunidad'},ids:['lookup']},
      {title:{en:'Compare & Measure Change',es:'Comparar y medir cambios'},ids:['compare']},
      {title:{en:'Economic & Anti-Poverty Actions',es:'Acciones económicas y contra la pobreza'},ids:['act']},
      {title:{en:'Research & Evidence',es:'Investigación y evidencia'},ids:['works']},
      {title:{en:'Data & Methodology',es:'Datos y metodología'},ids:['data']}
    ]
  };
  const labels = {
    lookup:{en:'Community Overview',es:'Resumen de la comunidad'},
    compare:{en:'Compare & Measure Change',es:'Comparar y medir cambios'},
    act:{en:'Economic & Anti-Poverty Actions',es:'Acciones económicas y contra la pobreza'},
    works:{en:'Research & Evidence',es:'Investigación y evidencia'},
    data:{en:'Data & Methodology',es:'Datos y metodología'},
    glossary:{en:'Plain-language glossary',es:'Glosario en lenguaje sencillo'},
    settings:{en:'Display and accessibility settings',es:'Ajustes de pantalla y accesibilidad'},
    feedback:{en:'Feedback',es:'Comentarios'},
    method:{en:'Sources and methodology',es:'Fuentes y metodología'},
    about:{en:'About and privacy',es:'Acerca de y privacidad'}
  };
  const copy = {
    en:{
      pickerKicker:'A public-data guide to economic conditions and anti-poverty action',
      pickerTitle:'One place. A clearer picture.',
      pickerIntro:'Understand your community. See what is changing. Find a way forward.',
      glanceEyebrow:'ZIP LENS · THE COMMUNITY ATLAS',
      glanceLede:'Understand your community. See what is changing. Find a way forward.',
      explorerEyebrow:'PUBLIC DATA · RESEARCH · ACCOUNTABILITY',
      explorerLede:'Explore the evidence behind economic conditions, compare places and examine what the data can—and cannot—tell us.',
      communityTitle:'Community Profile',
      communityIntro:'Start with a few key measures. Open the supporting detail when you want to explore further.',
      compareTitle:'Compare & Measure Change',
      compareIntro:'Compare communities and explore how conditions change over time, including five-year trends where data is available.',
      actionsTitle:'Economic & Anti-Poverty Actions',
      researchTitle:'Research & Evidence',
      dataTitle:'Data & Methodology',
      zipLabel:'Enter a 5-digit ZIP code',
      exampleLabel:'Or explore an example community',
      settingsLabel:'Display, text size and language settings',
      detailsHealth:'Health, access and additional indicators',
      detailsContext:'More community context and how to read the numbers',
      detailsMap:'Maps and geographic detail',
      detailsShare:'Share this community view',
      trendsLink:'See changes over time',
      dataMethodLink:'Explore sources, methods and limitations',
      navGlance:'Primary destinations',
      navExplorer:'Primary destinations',
      pickerGroup:'Explore Zip Lens'
    },
    es:{
      pickerKicker:'Una guía de datos públicos sobre las condiciones económicas y las acciones contra la pobreza',
      pickerTitle:'Un lugar. Una imagen más clara.',
      pickerIntro:'Comprenda su comunidad. Vea qué está cambiando. Encuentre un camino a seguir.',
      glanceEyebrow:'ZIP LENS · EL ATLAS COMUNITARIO',
      glanceLede:'Comprenda su comunidad. Vea qué está cambiando. Encuentre un camino a seguir.',
      explorerEyebrow:'DATOS PÚBLICOS · INVESTIGACIÓN · RENDICIÓN DE CUENTAS',
      explorerLede:'Explore la evidencia sobre las condiciones económicas, compare lugares y examine lo que los datos pueden —y no pueden— decir.',
      communityTitle:'Perfil de la comunidad',
      communityIntro:'Comience con algunas medidas clave. Abra los detalles cuando quiera profundizar.',
      compareTitle:'Comparar y medir cambios',
      compareIntro:'Compare comunidades y explore cómo cambian las condiciones con el tiempo, incluidas tendencias de cinco años cuando hay datos disponibles.',
      actionsTitle:'Acciones económicas y contra la pobreza',
      researchTitle:'Investigación y evidencia',
      dataTitle:'Datos y metodología',
      zipLabel:'Ingrese un código postal de 5 dígitos',
      exampleLabel:'O explore una comunidad de ejemplo',
      settingsLabel:'Ajustes de pantalla, tamaño de texto e idioma',
      detailsHealth:'Salud, acceso e indicadores adicionales',
      detailsContext:'Más contexto comunitario y cómo leer las cifras',
      detailsMap:'Mapas y detalles geográficos',
      detailsShare:'Compartir esta vista comunitaria',
      trendsLink:'Ver los cambios a lo largo del tiempo',
      dataMethodLink:'Explorar fuentes, métodos y limitaciones',
      navGlance:'Destinos principales',
      navExplorer:'Destinos principales',
      pickerGroup:'Explore Zip Lens'
    }
  };
  const main=document.querySelector('main.wrap');
  const nav=document.getElementById('secnav');
  const hero=document.querySelector('.hero-in');
  if(!main||!nav||!hero)return;
  let currentView='glance';
  const anchorCache=new Map(Array.from(nav.querySelectorAll('a[href^="#"]')).map(link=>[link.getAttribute('href').slice(1),link]));
  function isSpanish(){return(document.documentElement.lang||'en').toLowerCase().startsWith('es');}
  function languageCopy(){return copy[isSpanish()?'es':'en'];}
  function ensureAnchor(id){
    let link=anchorCache.get(id);
    if(link)return link;
    link=document.createElement('a');link.href='#'+id;
    link.textContent=(labels[id]||{en:id,es:id})[isSpanish()?'es':'en'];
    link.dataset.zlGeneratedLink='true';anchorCache.set(id,link);return link;
  }
  function renderNavigation(view){
    const t=languageCopy();nav.classList.add('zl-nav');
    nav.setAttribute('aria-label',view==='glance'?t.navGlance:t.navExplorer);
    const grid=document.createElement('div');grid.className='zl-nav-grid';
    navigation[view].forEach(groupInfo=>{
      const group=document.createElement('div');group.className='zl-nav-group';
      if(groupInfo.ids.length>1){
        const heading=document.createElement('span');heading.className='zl-nav-label';
        heading.textContent=groupInfo.title[isSpanish()?'es':'en'];group.appendChild(heading);
      }
      groupInfo.ids.forEach(id=>{
        const link=ensureAnchor(id);
        link.textContent=(labels[id]||{en:id,es:id})[isSpanish()?'es':'en'];
        link.removeAttribute('aria-current');
        if(window.location.hash==='#'+id)link.setAttribute('aria-current','location');
        group.appendChild(link);
      });
      grid.appendChild(group);
    });
    nav.replaceChildren(grid);
  }
  function createPicker(){
    let picker=document.getElementById('zl-view-picker');if(picker)return picker;
    picker=document.createElement('section');picker.id='zl-view-picker';
    picker.setAttribute('aria-labelledby','zl-picker-title');
    picker.innerHTML=[
      '<div class="zl-picker-heading"><div><p class="zl-kicker" id="zl-picker-kicker"></p><h2 id="zl-picker-title"></h2></div><p id="zl-picker-intro"></p></div>',
      '<div class="zl-view-grid" aria-label="Explore Zip Lens">',
      '<a class="zl-view-card" data-zl-path="community" href="#lookup"><span class="zl-card-number">01</span><strong data-zl-card="community-title"></strong><span class="zl-card-copy" data-zl-card="community-copy"></span><span class="zl-card-action"><span data-zl-card="community-action"></span><span aria-hidden="true">→</span></span></a>',
      '<a class="zl-view-card" data-zl-path="trends" href="#trends"><span class="zl-card-number">02</span><strong data-zl-card="trends-title"></strong><span class="zl-card-copy" data-zl-card="trends-copy"></span><span class="zl-card-action"><span data-zl-card="trends-action"></span><span aria-hidden="true">→</span></span></a>',
      '<a class="zl-view-card" data-zl-path="actions" href="#act"><span class="zl-card-number">03</span><strong data-zl-card="actions-title"></strong><span class="zl-card-copy" data-zl-card="actions-copy"></span><span class="zl-card-action"><span data-zl-card="actions-action"></span><span aria-hidden="true">→</span></span></a>',
      '<a class="zl-view-card" data-zl-path="evidence" href="#works"><span class="zl-card-number">04</span><strong data-zl-card="evidence-title"></strong><span class="zl-card-copy" data-zl-card="evidence-copy"></span><span class="zl-card-action"><span data-zl-card="evidence-action"></span><span aria-hidden="true">→</span></span></a>',
      '</div>'
    ].join('');
    const lede=hero.querySelector('.lede');
    if(lede)lede.insertAdjacentElement('afterend',picker);else hero.appendChild(picker);
    createHomeSearch(picker);
    createSettingsDisclosure();
    organizeCommunityDetails();
    organizeReadout();
    updatePrimarySectionCopy();
    return picker;
  }
  function createHomeSearch(picker){
    if(document.getElementById('zl-home-search'))return;
    const finder=document.getElementById('finder'),examples=document.getElementById('zipbtns');
    if(!finder)return;
    const search=document.createElement('div');search.id='zl-home-search';
    search.innerHTML='<div class="zl-search-heading"><p class="zl-kicker" id="zl-zip-label"></p></div><div id="zl-finder-slot"></div><details class="zl-examples"><summary id="zl-example-label"></summary><div id="zl-example-slot"></div></details>';
    picker.insertAdjacentElement('beforebegin',search);
    search.querySelector('#zl-finder-slot').appendChild(finder);
    if(examples)search.querySelector('#zl-example-slot').appendChild(examples);
    const label=finder.querySelector('label[for="zipin"]');
    if(label)label.removeAttribute('data-i18n');
    const chips=hero.querySelector('.chips');
    if(chips){
      const coverage=document.createElement('details');coverage.id='zl-coverage';
      coverage.innerHTML='<summary id="zl-coverage-label"></summary><div class="zl-coverage-content"></div>';
      coverage.querySelector('.zl-coverage-content').appendChild(chips);
      search.appendChild(coverage);
    }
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
  function renderPicker(view){
    const picker=createPicker(),t=languageCopy();
    const values={
      'picker-kicker':t.pickerKicker,'picker-title':t.pickerTitle,'picker-intro':t.pickerIntro,
      'community-title':t.communityTitle,'community-copy':t.communityIntro,'community-action':t.zipLabel,
      'trends-title':isSpanish()?'Ver qué está cambiando':'See what is changing',
      'trends-copy':isSpanish()?'Compare períodos y explore tendencias de cinco años.':'Compare periods and explore five-year trends.',
      'trends-action':t.trendsLink,
      'actions-title':t.actionsTitle,
      'actions-copy':isSpanish()?'Encuentre programas, asistencia y organizaciones que trabajan en las comunidades.':'Find programs, assistance and organizations working in communities.',
      'actions-action':isSpanish()?'Explore recursos':'Explore resources',
      'evidence-title':t.researchTitle,
      'evidence-copy':isSpanish()?'Investigue qué funciona, revise auditorías, historia, políticas y fuentes públicas.':'Explore what works, audits, history, policy and public evidence.',
      'evidence-action':isSpanish()?'Explore la evidencia':'Explore the evidence'
    };
    Object.entries(values).forEach(([key,value])=>{
      const target=picker.querySelector('[data-zl-card="'+key+'"]')||picker.querySelector('#zl-'+key);
      if(target)target.textContent=value;
    });
    const eyebrow=hero.querySelector('.eyebrow'),lede=hero.querySelector('.lede'),title=hero.querySelector('h1');
    if(title)title.textContent='Zip Lens';
    if(eyebrow)eyebrow.textContent=t.glanceEyebrow;
    if(lede)lede.textContent=t.glanceLede;
    const zipLabel=picker.parentElement.querySelector('#zl-zip-label');
    const exampleLabel=picker.parentElement.querySelector('#zl-example-label');
    const zipInputLabel=document.querySelector('label[for="zipin"]');
    if(zipLabel)zipLabel.textContent=t.zipLabel;
    if(zipInputLabel)zipInputLabel.textContent=t.zipLabel;
    if(exampleLabel)exampleLabel.textContent=t.exampleLabel;
    const settingsSummary=document.getElementById('zl-settings-summary');
    if(settingsSummary)settingsSummary.textContent=t.settingsLabel;
    const coverageLabel=document.getElementById('zl-coverage-label');
    if(coverageLabel)coverageLabel.textContent=isSpanish()?'Cobertura y fuentes de datos':'Data coverage and sources';
    const summaries={
      'zl-health-summary':t.detailsHealth,'zl-context-summary':t.detailsContext,
      'zl-map-summary':t.detailsMap,'zl-share-summary':t.detailsShare
    };
    Object.entries(summaries).forEach(([id,label])=>{const el=document.getElementById(id);if(el)el.textContent=label;});
    updatePrimarySectionCopy();
  }
  function viewForHash(hash){
    const id=(hash||'').replace(/^#/,'');if(!id)return null;
    const target=document.getElementById(id),section=target&&target.closest('section[id]');
    const sectionId=section?section.id:id;return sectionModes[sectionId]||null;
  }
  function setView(view,options={}){
    if(view!=='glance'&&view!=='explorer')return;
    currentView=view;document.documentElement.dataset.zlView=view;document.body.dataset.zlView=view;
    Object.entries(sectionModes).forEach(([id,owner])=>{const section=document.getElementById(id);if(section)section.hidden=owner!==view;});
    // The extended map/data-layer controls stay in Explorer; the everyday ZIP snapshot stays concise.
    const extendedLayers=document.getElementById('zlayers');
    if(extendedLayers)extendedLayers.hidden=view==='glance';
    renderNavigation(view);renderPicker(view);window.dispatchEvent(new Event('resize'));
    if(options.updateUrl){
      const url=new URL(window.location.href);url.searchParams.set('view',view);
      if(options.targetId)url.hash=options.targetId;
      else if(!/^#zip-\d{5}$/.test(window.location.hash))url.hash='';
      window.history.pushState({zipLensView:view},'',url);
    }
    if(options.scrollToTarget&&options.targetId)requestAnimationFrame(()=>{
      const target=document.getElementById(options.targetId);if(target)target.scrollIntoView({block:'start'});
    });
  }
  function viewFromLocation(){
    const fromHash=viewForHash(window.location.hash);if(fromHash)return fromHash;
    const requested=new URLSearchParams(window.location.search).get('view');
    return requested==='explorer'?'explorer':'glance';
  }
  document.addEventListener('click',event=>{
    const link=event.target instanceof Element?event.target.closest('a[href^="#"]'):null;if(!link)return;
    const id=link.getAttribute('href').slice(1),next=viewForHash('#'+id);
    if(next&&next!==currentView){event.preventDefault();setView(next,{updateUrl:true,targetId:id,scrollToTarget:true});}
  });
  window.addEventListener('popstate',()=>{
    const next=viewFromLocation();setView(next,{scrollToTarget:true,targetId:window.location.hash.slice(1)});
  });
  window.addEventListener('hashchange',()=>{
    const next=viewForHash(window.location.hash);
    if(next&&next!==currentView)setView(next,{scrollToTarget:true,targetId:window.location.hash.slice(1)});
    else renderNavigation(currentView);
  });
  const initial=viewFromLocation();
  setView(initial,{scrollToTarget:Boolean(viewForHash(window.location.hash)),targetId:window.location.hash.slice(1)});
  const readout=document.getElementById('readout');
  if(readout){const readoutObserver=new MutationObserver(()=>organizeReadout());readoutObserver.observe(readout,{childList:true});organizeReadout();}
  const languageObserver=new MutationObserver(()=>{renderNavigation(currentView);renderPicker(currentView);});
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
