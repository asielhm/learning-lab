/* Progressive lesson pages. Keep the original apparatus mounted so navigation
   never resets measurements, chart data, construction work or recording forms. */
const parameters=new URL(location.href).searchParams;
if(parameters.get('view')==='all')document.documentElement.classList.add('ll-notes');
else{
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
 else mount();
}
function mount(){
 const main=document.querySelector('main');if(!main||main.dataset.journeyReady)return;
 const spanish=document.documentElement.lang==='es',texts=spanish?{
  start:'Comenzar',study:'Comprender',investigate:'Investigar',apply:'Aplicar',play:'Jugar',review:'Repasar',reference:'Consultar',back:'← Anterior',next:'Siguiente →',menu:'Páginas',up:'Después',unit:'Volver al catálogo →',notes:'Ver apuntes para imprimir',route:'RECORRIDO DE APRENDIZAJE',page:'Página',of:'de',visited:'páginas visitadas en esta pestaña',scope:'El avance indica navegación; las notas se guardan solo en las actividades que lo indican.'
 }:{start:'Start',study:'Understand',investigate:'Investigate',apply:'Apply',play:'Play',review:'Review',reference:'Reference',back:'← Back',next:'Next →',menu:'Lesson pages',up:'Up next',unit:'Unit menu →',notes:'View printable notes',route:'LEARNING JOURNEY',page:'Page',of:'of',visited:'pages visited in this tab',scope:'Progress shows pages visited. Marks are saved only by activities that explicitly record results.'};
 const one=s=>main.querySelector(s),all=s=>[...main.querySelectorAll(s)],steps=[],claimed=new Set(),omitted=new Set();
 let routing=false,current=0;
 const title=(node,fallback='')=>{const heading=node?.querySelector('h1,h2,h3,summary,legend');const raw=heading?[...heading.childNodes].map(n=>n.nodeType===Node.TEXT_NODE?n.textContent:' '+n.textContent+' ').join(''):fallback||node?.textContent||'';return raw.replace(/\s+/g,' ').replace(/^\d+\s*[·/—.]\s*/,'').trim();};
 const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90)||'page';
 const nodes=s=>typeof s==='string'?all(s):[s].flat().filter(Boolean);
 function add(label,kind,items,before=null,id=''){
  const elements=nodes(items);if(!elements.length)return;
  let key=clean(id||label),n=2;while(steps.some(s=>s.id===key))key=clean(id||label)+'-'+n++;
  const step={id:key,label:label||texts[kind],kind,nodes:elements,before};steps.push(step);
  for(const element of elements){let top=element;while(top.parentElement!==main&&top.parentElement)top=top.parentElement;claimed.add(top);}
  return step;
 }
 function omit(selector){for(const el of all(selector)){omitted.add(el);el.dataset.journeyOmit='';}}
 function activateControl(control){if(!control)return;if(control.tagName==='OPTION'){const select=control.parentElement;if(select.value!==control.value){select.value=control.value;select.dispatchEvent(new Event('change',{bubbles:true}));}}else{if(control.matches('[aria-current="page"],[aria-current="step"],[aria-pressed="true"]'))return;if(control.tagName==='A')control.addEventListener('click',event=>event.preventDefault(),{once:true});control.click();}}
 function choices(controls,items,kind='investigate'){
  for(const control of all(controls)){
   const label=control.tagName==='OPTION'?control.textContent:(control.querySelector('b:not(.lesson-section-number):not(.stepno)')||control.querySelector('span:not(.lesson-section-number)'))?.textContent||control.textContent;
   // The 3D titration has its own instrument page. Entering a lesson page must
   // not redirect immediately (otherwise Back would repeatedly reopen the lab).
   if(control.tagName==='OPTION'&&control.value==='titration'&&one('.titration-3d-link')&&!parameters.has('illustrated-titration')){
    add(label.trim(),kind,one('.titration-3d-link'),null,'investigate-titration');continue;
   }
   const step=add(label.replace(/^\d+\s*[·.]?\s*/, '').replace(/\s+/g,' ').trim(),kind,items,()=>activateControl(control),kind+'-'+(control.value||control.dataset.law||control.dataset.section||control.dataset.step||clean(label)));
   if(!step)continue;
   const followup=items.some?.(node=>node?.matches?.('#workbench'))?one('.explain-card'):items.some?.(node=>node?.matches?.('.physics-layout'))?one('.physics-explain'):null;
   if(followup)add((spanish?'Explicá · ':'Explain · ')+step.label,'apply',followup,()=>activateControl(control),'explain-'+(control.value||clean(label)));
   if(control.tagName==='OPTION')control.parentElement.addEventListener('change',()=>{if(!routing&&control.selected)go(steps.indexOf(step));});
   else control.addEventListener('click',()=>{if(!routing)go(steps.indexOf(step));});
  }
 }
 // A short opening screen, followed by individual concepts rather than a unit essay.
 const hero=one('.unit-hero,.chem-hero,.physics-hero,.gdc-topic-hero,.gas-intro,.algebra-intro,.unit-heading,.hero,.intro,.barometer-hero,.lab-title,.studio-hero,.example-heading');
 const unitTitle=title(hero,document.title.split('|')[0]);
 add(unitTitle,'start',[hero,...all(':scope > .goals,:scope > .class-objectives,:scope > .learning-goals,:scope > .unit-prerequisites,:scope > .syllabus,:scope > .gdc-course-bar')],null,'start');
 const reading=one('#learn-first');
 if(reading){
  const intro=reading.querySelector('.reading-introduction');
  if(intro){const introParts=[...intro.children];add(spanish?'La idea de partida':'Start with the idea','study',introParts[0],null,'big-idea');if(introParts[1])add(spanish?'Una conexión con el mundo real':'Connect it to the real world','study',introParts[1],null,'real-world');}
  const topics=[...reading.querySelectorAll('.reading-topic,.reading-grid > article,.learn-grid > article')];
  for(const topic of topics){if(topic.tagName==='DETAILS')topic.open=true;add(title(topic),'study',topic);}
  if(!topics.length&&!intro)add(title(reading),'study',reading);
  for(const grid of reading.querySelectorAll('.reading-grid,.learn-grid'))grid.dataset.journeyGrid='';
 }
 const book=one('.alcohol-book');
 if(book){
  all('.book-page').forEach((page,i)=>add(title(page),'study',[page,...all('.functional-colour-key')],()=>activateControl(one(`[data-book-page="${i}"]`)),'chapter-'+(i+1)));
 }else for(const article of all('#class-reading > .class-topic'))add(title(article),'study',article);
 // Olympiad lessons keep their own comprehension checks and local progress.
 for(const lesson of all('[data-lesson]')){
  const heading=lesson.querySelector('h3'),intro=[...lesson.children].filter(n=>!n.matches('.worked-problem,.worked,.memory,.trap,.lesson-check,.lesson-next,.reading-connection'));
  const index=lesson.dataset.lesson,before=()=>activateControl(one(`[data-lesson-link="${index}"]`));
  add(title(lesson),'study',intro,before,'lesson-'+(Number(index)+1));
  add((spanish?'Ejemplo · ':'Example · ')+title(lesson),'apply',[heading,...lesson.querySelectorAll(':scope > .reading-connection,:scope > .worked-problem,:scope > .worked')],before,'example-'+(Number(index)+1));
  add((spanish?'Comprobá · ':'Check · ')+title(lesson),'apply',[heading,...lesson.querySelectorAll(':scope > .memory,:scope > .trap,:scope > .lesson-check')],before,'check-'+(Number(index)+1));
 }
 // Each maths widget is an independent activity page; shared route controls stay nearby.
 for(const widget of all('#unit-activities > .math-widget'))add(title(widget),'investigate',[widget,one('.learning-tools')]);
 if(one('#equation-workbench'))add(title(one('#equation-workbench')),'investigate',one('#equation-workbench'));
 for(const panel of all('#translatePanel,#collectPanel,#bagsPanel')){
  const button=one(`.algebra-steps [data-section="${panel.id.replace('Panel','')}"]`);
  const step=add(title(panel),'investigate',[panel,one('.algebra-steps')],()=>activateControl(button));
  button?.addEventListener('click',()=>{if(!routing)go(steps.indexOf(step));});
 }
 // The apparatus, controls, graph and notebook are intentionally one page.
 const chemistry=[...all(':scope > .class-model-note,:scope > .investigation-chooser,:scope > #workbench,:scope > .notebook')];
 if(one('#workbench')){
  const options=all('#experiment-select option');
  if(options.length)choices('#experiment-select option',chemistry);
  else add(spanish?'Laboratorio':'Your laboratory','investigate',chemistry);
  if(!options.length)for(const card of all(':scope > .explain-card'))add(title(card),'apply',card);
 }
 if(one('.physics-layout')){
  const lab=[one('.physics-heading'),one('.physics-layout')];
  if(one('#physics-investigation option'))choices('#physics-investigation option',lab);else add('Investigate the physics','investigate',lab);
  if(!one('#physics-investigation option'))add(title(one('.physics-explain')),'apply',one('.physics-explain'));
 }
 if(one('#experiment.gas-layout'))choices('.law-menu button',[one('.investigation-heading'),one('.law-menu'),one('#experiment'),one('.lab-notebook')]);
 if(one('#practical-workspace')){
  const group=[one('.steps'),one('#practical-workspace')];
  if(one('.steps button'))choices('.steps button',group);else add('Explore the model','investigate',group);
 }
 for(const form of all('.class-question'))add((spanish?'Practicá · ':'Practise · ')+title(form,form.querySelector('legend')?.textContent),'apply',[form,one('#class-practice-score')]);
 // Detailed subtopic notes are also separate pages, not another long essay.
 for(const detail of all('.theory-section details,.physics-theory > details')){
  if(steps.some(s=>s.kind==='study'&&clean(s.label)===clean(title(detail)))){
   omitted.add(detail);let top=detail;while(top.parentElement!==main)top=top.parentElement;claimed.add(top);continue;
  }
  detail.open=true;add(title(detail),'study',detail);
 }
 if(one('.object-layout'))add('Try it yourself','investigate',[one('.object-layout'),one('.evidence')]);
 // Standalone instrument pages: keep setup instructions and evidence with the bench.
 if(!one('#workbench')&&!one('.physics-layout')){
  for(const selector of ['#barometer-bench','#experiment-bench','.lab']){
   const bench=one(selector);if(!bench||[...claimed].some(n=>n.contains(bench)))continue;
   add(title(bench,spanish?'Investigá en el laboratorio':'Investigate on the bench'),'investigate',[bench,...all(':scope > .toolbar,:scope > .how-to,:scope > .barometer-prediction,:scope > .barometer-evidence,:scope > .notebook,:scope > details:not(.sources)').filter(n=>!title(n).includes('Ready to test your understanding'))]);
  }
 }
 omit('.reading-toc,.reading-heading,.reading-bottom,.book-sidebar,.book-controls,.book-navigation,.lesson-nav,.lesson-next,.unit-path,.unit-nav,.physics-units,.gdc-topic-nav,.class-toc,.example-tabs,#activity-links');
 // Every remaining top-level section stays reachable, with revision invitations last.
 const final=[];
 for(const node of [...main.children]){
  if(claimed.has(node)||omitted.has(node)||node.matches('script,style,noscript,footer,nav.breadcrumbs,nav.crumbs'))continue;
  if(node.matches('nav.unit-bottom')){final.push(node);continue;}
  if(node.matches('nav')&&!node.matches('.algebra-steps,.steps')){omitted.add(node);continue;}
  if(node.matches('.prep-unit-link,.unit-review,.chem-review,.physics-review,.lesson-review,.revision-invite,.revision-invitation,.review-invitation,.revision-card,#repaso')||/Ready to test your understanding/.test(title(node))){final.push(node);continue;}
  let kind=node.matches('#laboratorio,#vessel-lab,#blood-composition,#static-lab,#construction,#guided-skills,#examples,#applications')?'investigate':node.matches('#games,.gas-games,.game-lesson-invite,.rpg-discovery,.mission-section,#transport-game')?'play':node.matches('.sources,.resources,.lesson-resources,.physics-resources,.gdc-manual-section,.model-limits')?'reference':node.matches('.quick-check,.physics-explain,.explain-card,.challenge,#practice,.barometer-question,.investigation')?'apply':'study';
  // A grid of short reading cards has one concept on each page.
  const cards=[...node.querySelectorAll(':scope > .connections > article,:scope > .connection-grid > article,:scope > .reading-grid > article,:scope > .learn-grid > article')];
  if(cards.length>1){for(const card of cards){card.parentElement.dataset.journeyGrid='';add(title(card),kind,card);}continue;}
  add(title(node,spanish?'Relacioná las ideas':'Connect the ideas'),kind,node.id==='guided-skills'?[node,one('.gdc-course-bar')]:node);
 }
 if(final.length)add(spanish?'Repasá y comprobá lo aprendido':'Ready to test your understanding?','review',final,null,'review');
 if(steps.length<2)return;
 main.dataset.journeyReady='';document.body.classList.add('ll-journey');
 const header=document.createElement('section');header.className='journey-header';header.setAttribute('aria-label',texts.route);
 header.innerHTML=`<div class="journey-topline"><p class="journey-course"></p><label class="journey-index"><span></span><select id="journey-pages"></select></label></div><div class="journey-heading"><span class="journey-number" aria-hidden="true"></span><div><span class="journey-stage-label"></span><h1 id="journey-title" tabindex="-1"></h1></div></div><nav class="journey-track" aria-label="${spanish?'Etapas del recorrido':'Learning stages'}"></nav><progress class="journey-meter" max="${steps.length}" value="1" aria-label="${spanish?'Página actual':'Current page'}"></progress><p class="journey-status" role="status" aria-live="polite"></p>`;
 header.querySelector('.journey-course').textContent=texts.route+' · '+unitTitle;
 header.querySelector('.journey-index span').textContent=texts.menu;
 const select=header.querySelector('select');steps.forEach((s,i)=>select.add(new Option(`${String(i+1).padStart(2,'0')} · ${texts[s.kind]} · ${s.label}`,s.id)));
 const phases=['start','study','investigate','apply','play','review'];
 for(const phase of phases){const index=steps.findIndex(s=>s.kind===phase);if(index<0)continue;const button=document.createElement('button');button.type='button';button.textContent=texts[phase];button.dataset.phase=phase;button.onclick=()=>go(index);header.querySelector('nav').append(button);}
 const footer=document.createElement('nav');footer.className='journey-footer';footer.setAttribute('aria-label',spanish?'Navegación entre páginas':'Lesson page navigation');
 footer.innerHTML=`<button type="button" class="journey-btn journey-back"></button><p class="journey-next-preview"></p><button type="button" class="journey-btn journey-btn-primary journey-next"></button>`;
 const print=document.createElement('p');print.className='journey-print';const printLink=document.createElement('a');const notesURL=new URL(location.href);notesURL.searchParams.delete('step');notesURL.searchParams.set('view','all');notesURL.hash='';printLink.href=notesURL.href;printLink.textContent=texts.notes;print.append(printLink);
 const breadcrumbs=one(':scope > nav.breadcrumbs,:scope > nav.crumbs');if(breadcrumbs)breadcrumbs.after(header);else main.prepend(header);main.append(footer,print);
 const persistents=new Set([header,footer,print,breadcrumbs,...all(':scope > script,:scope > style,:scope > noscript,:scope > footer')].filter(Boolean));
 let seen;const storageKey='learning-lab-journey-v1:'+location.pathname;
 try{seen=new Set(JSON.parse(sessionStorage.getItem(storageKey)||'[]').filter(id=>steps.some(s=>s.id===id)));}catch{seen=new Set();}
 function mask(allowed){
  for(const el of all('[data-journey-hidden]'))el.removeAttribute('data-journey-hidden');
  function walk(parent){for(const child of parent.children){
   if(persistents.has(child)||child.matches('script,style'))continue;
   if(omitted.has(child)||child.hasAttribute('data-journey-omit')){child.setAttribute('data-journey-hidden','');continue;}
   if(allowed.includes(child))continue;
   if(allowed.some(el=>child.contains(el)))walk(child);else child.setAttribute('data-journey-hidden','');
  }}walk(main);
  for(const el of omitted)el.setAttribute('data-journey-hidden','');
 }
 function go(index,{history=true,focus=true}={}){
  if(index<0||index>=steps.length||routing)return;
  routing=true;current=index;const step=steps[index],priorURL=location.href,priorState=window.history.state;
  step.before?.();
  // Some original tools replace their hash when selecting a model/chapter.
  // Preserve the previous history entry before adding the new lesson page.
  if(location.href!==priorURL)window.history.replaceState(priorState,'',priorURL);
  mask(step.nodes);
  main.dataset.journeyKind=step.kind;
  header.querySelector('h1').textContent=step.label;header.querySelector('.journey-number').textContent=String(index+1).padStart(2,'0');header.querySelector('.journey-stage-label').textContent=texts[step.kind];header.querySelector('progress').value=index+1;
  seen.add(step.id);try{sessionStorage.setItem(storageKey,JSON.stringify([...seen]));}catch{}
  header.querySelector('.journey-status').textContent=`${texts.page} ${index+1} ${texts.of} ${steps.length} · ${seen.size} ${!spanish&&seen.size===1?'page visited in this tab':texts.visited}`;
  header.querySelector('.journey-status').title=texts.scope;select.value=step.id;
  for(const button of header.querySelectorAll('[data-phase]')){if(button.dataset.phase===step.kind)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');}
  footer.querySelector('.journey-back').textContent=texts.back;footer.querySelector('.journey-back').disabled=index===0;
  const next=steps[index+1],preview=footer.querySelector('.journey-next-preview');preview.replaceChildren();
  if(next){preview.append(texts.up);const b=document.createElement('b');b.textContent=next.label;preview.append(b);}
  const primary=footer.querySelector('.journey-next');primary.textContent=next?(next.kind==='investigate'?texts.investigate+' →':next.kind==='play'?texts.play+' →':next.kind==='review'?texts.review+' →':texts.next):texts.unit;
  if(history){const url=new URL(location.href);url.searchParams.set('step',step.id);url.hash='';window.history.pushState({journey:step.id},'',url);}
  document.dispatchEvent(new CustomEvent('learning-lab:pagechange',{detail:{id:step.id,kind:step.kind,index}}));
  requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));if(focus){header.scrollIntoView({block:'start',behavior:'instant'});header.querySelector('h1').focus({preventScroll:true});}});
  routing=false;
 }
 footer.querySelector('.journey-back').onclick=()=>go(current-1);
 footer.querySelector('.journey-next').onclick=()=>{if(current+1<steps.length)go(current+1);else{
  const link=one('.unit-bottom a')||document.querySelector('.site-header nav a[href*="index.html#"],.site-header nav a[href*="/years/"],.crumbs a,.breadcrumbs a');
  location.href=link?.href||new URL('../../../../index.html',location.href).href;
 }};
 select.onchange=()=>go(steps.findIndex(s=>s.id===select.value));
 function targetIndex(target){if(!target)return-1;return steps.findIndex(s=>s.nodes.some(node=>node===target||node.contains(target)));}
 function fromURL(){const url=new URL(location.href),id=url.searchParams.get('step');let index=steps.findIndex(s=>s.id===id);if(url.hash&&index<0){let target;try{target=document.getElementById(decodeURIComponent(url.hash.slice(1)));}catch{}const anchorIndex=targetIndex(target);if(anchorIndex>=0)index=anchorIndex;else if(target){const containing=steps.findIndex(s=>s.nodes.some(node=>target.contains(node)));if(containing>=0)index=containing;}else{const alias=url.hash==='#cracking-diene'?'investigate-cracking':'investigate-'+clean(url.hash.slice(1));index=steps.findIndex(s=>s.id===alias);}}
  go(index<0?0:index,{history:false,focus:false});
 }
 window.addEventListener('popstate',fromURL);window.addEventListener('hashchange',()=>{if(!routing)fromURL();});
 // Original reading links and old shared URLs still select the containing page.
 document.addEventListener('click',event=>{
  const a=event.target.closest('a[href]');if(!a||routing||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const url=new URL(a.href,location.href);if(url.origin!==location.origin||url.pathname!==location.pathname||!url.hash)return;
  const target=document.getElementById(decodeURIComponent(url.hash.slice(1))),index=targetIndex(target);
  if(index>=0){event.preventDefault();go(index);}
 });
 // Instrument modules may choose a default model and replace their own hash on
 // startup. Use the requested address, captured before deferred modules ran.
 if(window.learningLabEntryURL)window.history.replaceState(window.history.state,'',window.learningLabEntryURL);
 fromURL();
 window.learningLabJourney={get steps(){return steps.map(({id,label,kind})=>({id,label,kind}));},get current(){return current;},go};
}
