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
      {title:{en:'Start with a place',es:'Empiece por un lugar'},ids:['lookup','placestory']},
      {title:{en:'Understand and act',es:'Comprender y actuar'},ids:['lenses','act','assist','officials','hope']},
      {title:{en:'Tools and trust',es:'Herramientas y confianza'},ids:['settings','glossary','feedback','method','about']}
    ],
    explorer: [
      {title:{en:'Explore and compare',es:'Explorar y comparar'},ids:['lookup','compare','dashboards','trends','layers','policy']},
      {title:{en:'Research and context',es:'Investigación y contexto'},ids:['lenses','money','works','history','accountability','data']},
      {title:{en:'Tools and trust',es:'Herramientas y confianza'},ids:['settings','glossary','feedback','method','about']}
    ]
  };
  const labels = {
    placestory:{en:'Community snapshot',es:'Resumen de la comunidad'},
    layers:{en:'Maps and layers',es:'Mapas y capas'},
    glossary:{en:'What the numbers mean',es:'Qué significan las cifras'},
    settings:{en:'Display settings',es:'Ajustes de pantalla'},
    glossary:{en:'Plain-language glossary',es:'Glosario en lenguaje sencillo'},
    feedback:{en:'Feedback',es:'Comentarios'},
    method:{en:'Sources and method',es:'Fuentes y metodología'},
    about:{en:'About and privacy',es:'Acerca de y privacidad'}
  };
  const copy = {
    en:{
      pickerKicker:'Choose your path',pickerTitle:'Two ways to explore Zip Lens',
      pickerIntro:'Start with the community story or go straight to the evidence. Your ZIP lookup and the underlying public data stay the same.',
      glanceNumber:'01 · Everyday view',glanceTitle:'Understanding Your Community',
      glanceCopy:'A clear community snapshot, plain-language explanations, local assistance and practical next steps.',
      glanceAction:'Use the community view',explorerNumber:'02 · Research view',
      explorerTitle:'Economic Conditions & Trends',explorerCopy:'Compare ZIP codes, explore dashboards and trends, and examine research, public datasets and sources.',
      explorerAction:'Explore the full data',glanceEyebrow:'A clear picture of your community',
      glanceLede:'Start with a ZIP code. Understand local conditions in everyday language, find useful resources and see what you can do next.',
      explorerEyebrow:'Public data, ready to explore',
      explorerLede:'Research a ZIP code, compare places and examine the public evidence behind poverty, income, housing and health.',
      activeGlance:'You are viewing At a Glance.',activeExplorer:'You are viewing Data Explorer.',
      navGlance:'Understanding Your Community sections',navExplorer:'Economic Conditions & Trends sections',
      pickerGroup:'Zip Lens viewing experiences'
    },
    es:{
      pickerKicker:'Elija su recorrido',pickerTitle:'Dos maneras de explorar Zip Lens',
      pickerIntro:'Comience con la historia de la comunidad o vaya directamente a los datos. La búsqueda y los datos públicos son los mismos.',
      glanceNumber:'01 · Vista cotidiana',glanceTitle:'Comprender su comunidad',
      glanceCopy:'Un resumen claro de la comunidad, explicaciones sencillas, ayuda local y próximos pasos prácticos.',
      glanceAction:'Usar la vista comunitaria',explorerNumber:'02 · Vista de investigación',
      explorerTitle:'Condiciones económicas y tendencias',
      explorerCopy:'Compare códigos postales, explore paneles y tendencias, e investigue estudios, conjuntos de datos y fuentes.',
      explorerAction:'Explorar todos los datos',glanceEyebrow:'Una imagen clara de su comunidad',
      glanceLede:'Comience con un código postal. Comprenda las condiciones locales, encuentre recursos y descubra próximos pasos.',
      explorerEyebrow:'Datos públicos para explorar',
      explorerLede:'Investigue un código postal, compare lugares y examine los datos públicos sobre pobreza, ingresos, vivienda y salud.',
      activeGlance:'Está viendo De un vistazo.',activeExplorer:'Está viendo el Explorador de datos.',
      navGlance:'Secciones para comprender su comunidad',navExplorer:'Secciones de condiciones económicas y tendencias',
      pickerGroup:'Vistas de Zip Lens'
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
      const heading=document.createElement('span');heading.className='zl-nav-label';
      heading.textContent=groupInfo.title[isSpanish()?'es':'en'];group.appendChild(heading);
      groupInfo.ids.forEach(id=>{
        const link=ensureAnchor(id);
        if(link.dataset.zlGeneratedLink==='true')link.textContent=labels[id][isSpanish()?'es':'en'];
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
      '<div class="zl-view-grid" role="group" aria-label="Zip Lens viewing experiences">',
      '<button type="button" class="zl-view-card" data-zl-view-choice="glance" aria-pressed="true"><span class="zl-card-number" data-zl-card="glance-number"></span><strong data-zl-card="glance-title"></strong><span class="zl-card-copy" data-zl-card="glance-copy"></span><span class="zl-card-action"><span data-zl-card="glance-action"></span><span aria-hidden="true">→</span></span></button>',
      '<button type="button" class="zl-view-card" data-zl-view-choice="explorer" aria-pressed="false"><span class="zl-card-number" data-zl-card="explorer-number"></span><strong data-zl-card="explorer-title"></strong><span class="zl-card-copy" data-zl-card="explorer-copy"></span><span class="zl-card-action"><span data-zl-card="explorer-action"></span><span aria-hidden="true">→</span></span></button>',
      '</div><p class="zl-view-status" id="zl-view-status" aria-live="polite" aria-atomic="true"></p>'
    ].join('');
    const lede=hero.querySelector('.lede');
    if(lede)lede.insertAdjacentElement('afterend',picker);else hero.appendChild(picker);
    picker.addEventListener('click',event=>{
      const button=event.target instanceof Element?event.target.closest('[data-zl-view-choice]'):null;
      if(!button)return;
      const view=button.getAttribute('data-zl-view-choice');
      if(view==='glance'||view==='explorer')setView(view,{updateUrl:true});
    });
    return picker;
  }
  function renderPicker(view){
    const picker=createPicker(),t=languageCopy();
    const values={
      'picker-kicker':t.pickerKicker,'picker-title':t.pickerTitle,'picker-intro':t.pickerIntro,
      'glance-number':t.glanceNumber,'glance-title':t.glanceTitle,'glance-copy':t.glanceCopy,'glance-action':t.glanceAction,
      'explorer-number':t.explorerNumber,'explorer-title':t.explorerTitle,'explorer-copy':t.explorerCopy,'explorer-action':t.explorerAction
    };
    Object.entries(values).forEach(([key,value])=>{
      const target=picker.querySelector('[data-zl-card="'+key+'"]')||picker.querySelector('#zl-'+key);
      if(target)target.textContent=value;
    });
    const group=picker.querySelector('.zl-view-grid');if(group)group.setAttribute('aria-label',t.pickerGroup);
    picker.querySelectorAll('[data-zl-view-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.getAttribute('data-zl-view-choice')===view)));
    const eyebrow=hero.querySelector('.eyebrow'),lede=hero.querySelector('.lede');
    if(eyebrow)eyebrow.textContent=view==='glance'?t.glanceEyebrow:t.explorerEyebrow;
    if(lede)lede.textContent=view==='glance'?t.glanceLede:t.explorerLede;
    const status=picker.querySelector('#zl-view-status');
    if(status)status.textContent=view==='glance'?t.activeGlance:t.activeExplorer;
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
  const languageObserver=new MutationObserver(()=>{renderNavigation(currentView);renderPicker(currentView);});
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
