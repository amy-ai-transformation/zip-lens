/* Zip Lens: two audience experiences using the same source-backed ZIP data.
   Everyday users get a clear start; research users retain the complete evidence trail.
   This layer changes organization and explanation only, not data or calculations. */
(() => {
  'use strict';
  const destinations = [
    {id:'community-overview',title:{en:'Community Overview',es:'Resumen de la comunidad'},sections:['lookup','placestory']},
    {id:'compare-change',title:{en:'Compare & Measure Change',es:'Comparar y medir cambios'},sections:['compare','dashboards','trends']},
    {id:'action-center',title:{en:'Economic & Anti-Poverty Actions',es:'Acciones económicas y contra la pobreza'},sections:['act','assist','officials','community-guide']},
    {id:'research-evidence',title:{en:'Research & Evidence',es:'Investigación y evidencia'},sections:['lenses','opportunity-atlas','hope','works','history','accountability','money','policy']},
    {id:'data-methods',title:{en:'Data & Methodology',es:'Datos y metodología'},sections:['data','layers','method','glossary','faq','accessibility','feedback','about']}
  ];
  const researchOnlySections=['dashboards','lenses','history','accountability','money','policy','data','layers','method','glossary'];
  const communityOnlySections=['assist'];
  function currentView(){return document.documentElement.dataset.zlView==='research'?'research':'community';}
  function isResearchOnly(id){return researchOnlySections.includes(id);}
  function isCommunityOnly(id){return communityOnlySections.includes(id);}
  function destinationIsVisible(item){return item.sections.some(id=>!isResearchOnly(id)||currentView()==='research');}
  function destinationTitle(item){
    if(item.id==='research-evidence'&&currentView()==='community')return isSpanish()?'Evidencia y programas':'Evidence & What Works';
    return item.title[isSpanish()?'es':'en'];
  }
  function applyView(){
    const research=currentView()==='research';
    document.documentElement.dataset.zlView=research?'research':'community';
    researchOnlySections.forEach(id=>{
      const section=document.getElementById(id);
      if(!section)return;
      const container=section.closest('details.zl-section-accordion')||section;
      container.hidden=!research;
    });
    communityOnlySections.forEach(id=>{
      const section=document.getElementById(id);
      if(!section)return;
      const container=section.closest('details.zl-section-accordion')||section;
      container.hidden=research;
    });
    destinations.forEach(item=>{
      const wrapper=document.getElementById(item.id);
      if(wrapper)wrapper.hidden=!destinationIsVisible(item);
    });
    updateViewButtons();
  }
  function updateViewButtons(){
    const research=currentView()==='research';
    const community=document.querySelector('[data-zl-view-choice="community"]');
    const academic=document.querySelector('[data-zl-view-choice="research"]');
    if(community){community.setAttribute('aria-pressed',String(!research));const label=community.querySelector('.zl-view-label'),description=community.querySelector('.zl-view-description');if(label)label.textContent=isSpanish()?'Vista comunitaria':'Community View';if(description)description.textContent=isSpanish()?'Para residentes, familias, estudiantes y grupos comunitarios.':'For residents, families, students and community groups.';}
    if(academic){academic.setAttribute('aria-pressed',String(research));const label=academic.querySelector('.zl-view-label'),description=academic.querySelector('.zl-view-description');if(label)label.textContent=isSpanish()?'Vista de investigación y académica':'Research & Academic View';if(description)description.textContent=isSpanish()?'Para investigadores, educadores, analistas y equipos de políticas públicas.':'For researchers, educators, analysts and policy teams.';}
  }
  function setView(view){
    const nextView=view==='research'?'research':'community';
    const currentHash=decodeURIComponent((window.location.hash||'').slice(1));
    const hashDestination=destinations.find(item=>item.id===currentHash);
    const destinationWillBeHidden=hashDestination&&!hashDestination.sections.some(id=>!isResearchOnly(id));
    if(nextView==='community'&&(isResearchOnly(currentHash)||destinationWillBeHidden)){
      window.history.replaceState(null,'','#community-overview');
    }
    if(nextView==='research'&&isCommunityOnly(currentHash)){
      window.history.replaceState(null,'','#community-overview');
    }
    document.documentElement.dataset.zlView=nextView;
    applyView();
    renderNavigation();
    updateActiveDestination();
  }
  function createViewSelector(){
    if(document.getElementById('zl-view-switcher'))return;
    const selector=document.createElement('div');
    selector.id='zl-view-switcher';
    selector.className='zl-view-switcher';
    selector.setAttribute('role','group');
    selector.setAttribute('aria-label',isSpanish()?'Elija una vista de Zip Lens':'Choose a Zip Lens view');
    selector.innerHTML='<p class="zl-view-prompt">'+(isSpanish()?'Elija cómo desea explorar los datos':'Choose how you want to explore the data')+'</p><div class="zl-view-options"><button type="button" data-zl-view-choice="community" aria-pressed="true" aria-describedby="zl-community-view-help"><span class="zl-view-label">Community View</span><span class="zl-view-description" id="zl-community-view-help">For residents, families, students and community groups.</span></button><button type="button" data-zl-view-choice="research" aria-pressed="false" aria-describedby="zl-research-view-help"><span class="zl-view-label">Research &amp; Academic View</span><span class="zl-view-description" id="zl-research-view-help">For researchers, educators, analysts and policy teams.</span></button></div><span class="zl-view-status" role="status" aria-live="polite" aria-atomic="true"></span>';
    selector.addEventListener('click',event=>{
      const button=event.target.closest('[data-zl-view-choice]');
      if(button){setView(button.dataset.zlViewChoice);const status=selector.querySelector('.zl-view-status');if(status)status.textContent=isSpanish()?(button.dataset.zlViewChoice==='research'?'Se activó la vista de investigación y académica.':'Se activó la vista comunitaria.'):(button.dataset.zlViewChoice==='research'?'Research & Academic View is now active.':'Community View is now active.');}
    });
    const lede=hero.querySelector('.lede');
    if(lede)lede.insertAdjacentElement('afterend',selector);else hero.appendChild(selector);
    updateViewButtons();
  }
  const main=document.querySelector('main.wrap');
  const nav=document.getElementById('secnav');
  const hero=document.querySelector('.hero-in');
  let pendingHomeProfile=false;
  if(!main||!nav||!hero)return;
  function isSpanish(){return(document.documentElement.lang||'en').toLowerCase().startsWith('es');}
  function languageCopy(){return copy[isSpanish()?'es':'en'];}
  function renderNavigation(){
    nav.classList.add('zl-nav');
    nav.setAttribute('aria-label',isSpanish()?'Destinos principales':'Primary destinations');
    const grid=document.createElement('div');grid.className='zl-nav-grid';
    destinations.filter(destinationIsVisible).forEach(item=>{
      const link=document.createElement('a');
      link.href='#'+item.id;
      link.textContent=destinationTitle(item);
      link.dataset.zlDestination=item.id;
      if(window.location.hash==='#'+item.id)link.setAttribute('aria-current','location');
      grid.appendChild(link);
    });
    nav.replaceChildren(grid);
  }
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
      compareTitle:'Compare communities',
      compareIntro:'Compare the selected example ZIP areas or add a ZIP you look up. These examples are curated for exploration; they are not a statistically representative sample of the country.',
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
      compareTitle:'Comparar comunidades',
      compareIntro:'Explore diferencias y cambios con explicaciones claras de lo que los datos pueden y no pueden mostrar.',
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
    const settingsSummary=document.getElementById('zl-settings-summary');
    if(settingsSummary)settingsSummary.textContent=t.settingsLabel;
    updateViewButtons();
    const coverageLabel=document.getElementById('zl-coverage-label');
    if(coverageLabel)coverageLabel.textContent=isSpanish()?'Cobertura y fuentes de datos':'Data coverage and sources';
    const summaries={
      'zl-health-summary':isSpanish()?'Salud e indicadores adicionales':'Health and additional indicators',
      'zl-context-summary':isSpanish()?'Contexto y cómo leer las cifras':'Context and how to read the figures',
      'zl-map-summary':isSpanish()?'Geografía de la comunidad':'Community geography',
      'zl-share-summary':isSpanish()?'Compartir este perfil':'Share this profile'
    };
    Object.entries(summaries).forEach(([id,label])=>{const el=document.getElementById(id);if(el)el.textContent=label;});
    destinations.forEach(item=>{const wrapper=document.getElementById(item.id);if(wrapper)wrapper.setAttribute('aria-label',destinationTitle(item));});
    updatePrimarySectionCopy();
  }
  function createDiscoveryPathways(){
    if(document.getElementById('zl-discovery-pathways'))return;
    const panel=document.createElement('nav');
    panel.id='zl-discovery-pathways';
    panel.className='zl-discovery-pathways';
    panel.setAttribute('aria-label',isSpanish()?'Formas de explorar Zip Lens':'Ways to explore Zip Lens');
    const items=isSpanish()?[
      {step:'01',title:'Comience con un resumen',body:'Vea los indicadores principales de su comunidad y lo que significan.',href:'#lookup',link:'Ver el resumen'},
      {step:'02',title:'Explore la evidencia',body:'Compare comunidades, examine tendencias y conozca la evidencia detrás de las cifras.',href:'#compare',link:'Explorar la evidencia'},
      {step:'03',title:'Investigue los detalles',body:'Consulte fuentes, definiciones, incertidumbre, métodos y limitaciones.',href:'#method',link:'Consultar métodos y fuentes'}
    ]:[
      {step:'01',title:'Start with a snapshot',body:'See key measures for a community and understand what they mean.',href:'#lookup',link:'View the snapshot'},
      {step:'02',title:'Explore the evidence',body:'Compare communities, examine trends and learn what supports the numbers.',href:'#compare',link:'Explore the evidence'},
      {step:'03',title:'Investigate the details',body:'Review sources, definitions, uncertainty, methods and limitations.',href:'#method',link:'Review methods and sources'}
    ];
    const heading=document.createElement('h2');
    heading.className='zl-discovery-heading';
    heading.textContent=isSpanish()?'Elija qué tan profundo desea explorar':'Choose how deeply you want to explore';
    panel.appendChild(heading);
    const grid=document.createElement('div');
    grid.className='zl-discovery-grid';
    items.forEach(item=>{
      const article=document.createElement('article');
      article.className='zl-discovery-card';
      const step=document.createElement('span');step.className='zl-discovery-step';step.textContent=item.step;
      const title=document.createElement('h3');title.textContent=item.title;
      const body=document.createElement('p');body.textContent=item.body;
      const link=document.createElement('a');link.href=item.href;link.textContent=item.link;
      article.append(step,title,body,link);grid.appendChild(article);
    });
    panel.appendChild(grid);
    const search=document.getElementById('zl-home-search');
    if(search)search.insertAdjacentElement('afterend',panel);
    else hero.appendChild(panel);
  }
  function createSettingsDisclosure(){
    const settings=document.querySelector('#settings .settings');
    if(!settings)return;
    let details=document.getElementById('zl-settings-details');
    if(!details){
      details=document.createElement('details');details.id='zl-settings-details';
      const summary=document.createElement('summary');summary.id='zl-settings-summary';
      details.appendChild(summary);details.appendChild(settings);
      document.getElementById('settings').prepend(details);
    }
    if(!document.getElementById('zl-accessibility-shortcut')){
      const shortcut=document.createElement('button');
      shortcut.type='button';
      shortcut.id='zl-accessibility-shortcut';
      shortcut.className='btn zl-accessibility-shortcut';
      shortcut.setAttribute('aria-controls','zl-settings-details');
      shortcut.setAttribute('aria-expanded','false');
      shortcut.textContent=isSpanish()?'Accesibilidad y ajustes de pantalla':'Accessibility & display settings';
      shortcut.addEventListener('click',()=>{
        details.open=true;
        shortcut.setAttribute('aria-expanded','true');
        const firstControl=details.querySelector('select, input, button');
        if(firstControl)firstControl.focus({preventScroll:true});
      });
      details.addEventListener('toggle',()=>shortcut.setAttribute('aria-expanded',String(details.open)));
      const topNavigation=hero.querySelector('.topnav');
      if(topNavigation){
        topNavigation.insertAdjacentElement('afterend',shortcut);
        shortcut.insertAdjacentElement('afterend',details);
      }else{
        hero.insertBefore(details,hero.firstChild);
        hero.insertBefore(shortcut,details);
      }
    }
  }
  function wrapInDetails(element,id,summaryId){
    if(!element||element.closest('details'))return;
    const details=document.createElement('details');details.className='zl-detail';details.id=id;
    const summary=document.createElement('summary');summary.id=summaryId;if(id==='zl-map-details')details.open=true;
    details.appendChild(summary);element.parentNode.insertBefore(details,element);details.appendChild(element);
  }
  function organizeCommunityDetails(){
    const lookup=document.getElementById('lookup');
    if(!lookup||lookup.dataset.zlOrganized)return;
    wrapInDetails(document.getElementById('health'),'zl-health-details','zl-health-summary');
    wrapInDetails(lookup.querySelector('.two.gap14'),'zl-context-details','zl-context-summary');
    wrapInDetails(document.getElementById('zlayers'),'zl-map-details','zl-map-summary');
    const geography=document.getElementById('zl-map-details');
    const map=document.getElementById('mapbox');
    const layerTable=document.getElementById('zlayers');
    if(geography&&map&&layerTable&&!geography.contains(map)){
      map.classList.add('zl-community-map');
      geography.insertBefore(map,layerTable);
      geography.open=true;
    }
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
      const summary=document.createElement('summary');summary.textContent=isSpanish()?'Más indicadores de la comunidad':'Additional community measures';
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
  function organizeSecondarySections(){
    destinations.forEach(item=>{
      item.sections.slice(1).forEach(id=>{
        const section=document.getElementById(id);
        if(!section||section.dataset.zlAccordion==='true')return;
        const heading=section.querySelector('.head h2');
        if(!heading)return;
        const details=document.createElement('details');
        details.className='zl-section-accordion';
        details.id='zl-accordion-'+id;
        const summary=document.createElement('summary');
        summary.appendChild(heading);
        details.appendChild(summary);
        section.parentNode.insertBefore(details,section);
        details.appendChild(section);
        section.dataset.zlAccordion='true';
      });
    });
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

  function openHashDetails(){
    const id=decodeURIComponent((window.location.hash||'').slice(1));
    if(!id)return;
    const deepLinkDestination=destinations.find(item=>item.id===id);
    if((isResearchOnly(id)||(deepLinkDestination&&!destinationIsVisible(deepLinkDestination)))&&currentView()==='community')setView('research');
    if(isCommunityOnly(id)&&currentView()==='research')setView('community');
    const target=document.getElementById(id);
    const details=target?.closest('details.zl-section-accordion');
    if(details)details.open=true;
  }
  function initialize(){
    createViewSelector();
    createHomeSearch();
    createDiscoveryPathways();
    createSettingsDisclosure();
    organizeCommunityDetails();
    organizeReadout();
    organizeDestinations();
    organizeSecondarySections();
    enhanceDisclosures();
    applyView();
    renderHome();
    renderNavigation();
  }
  function updateActiveDestination(){
    const hash=window.location.hash;
    const target=hash?document.getElementById(hash.slice(1)):null;
    const active=/^#zip-\d{5}$/.test(hash)?'community-overview':target?.closest('.zl-destination')?.id || (hash?destinations.find(d=>d.sections.includes(hash.slice(1)))?.id:null);
    nav.querySelectorAll('a[data-zl-destination]').forEach(link=>{
      if(link.dataset.zlDestination===active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('hashchange',()=>{openHashDetails();renderNavigation();updateActiveDestination();});
  initialize();
  const originalPick=window.pick;
  if(typeof originalPick==='function'&&!window.__zlPickWrapped){
    window.pick=function(...args){
      const shouldScroll=pendingHomeProfile;
      pendingHomeProfile=false;
      const result=originalPick.apply(this,args);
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
  const languageObserver=new MutationObserver(()=>{renderNavigation();renderHome();applyView();updateActiveDestination();});
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  openHashDetails();
  updateActiveDestination();
})();
