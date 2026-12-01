const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.LEARNING_LAB_BASE_URL||'http://127.0.0.1:8068',pages=JSON.parse(fs.readFileSync('assets/lesson-journey/pages.json')).pages;
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 // Navigation does not write quiz/game results. Do not contact the live recorder.
 await context.route('https://script.google.com/**',r=>r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let count=0;
 for(const {path,language}of pages){
  await page.goto(base+'/'+path);await page.waitForFunction(()=>window.learningLabJourney);
  const steps=await page.evaluate(()=>learningLabJourney.steps);assert(steps.length>=3,path);assert.equal(new Set(steps.map(s=>s.id)).size,steps.length,path);
  assert.equal(await page.locator('.journey-back').isDisabled(),true,path);
  assert.equal(await page.locator('.journey-next').isVisible(),true);
  for(let index=0;index<steps.length;index++){
   await page.locator('#journey-pages').selectOption(steps[index].id);
   assert.equal(await page.locator('#journey-title').innerText(),steps[index].label,path);
   assert.equal(new URL(page.url()).searchParams.get('step'),steps[index].id,path);
   // Check the selected page contains real visible lesson content, not only chrome.
   const size=await page.locator('main').evaluate(m=>[...m.children].filter(n=>!n.matches('.journey-header,.journey-footer,.journey-print,nav,footer,script,style,noscript')&&n.getClientRects().length).map(n=>n.innerText).join('').trim().length);
   assert(size>15,`${path}: empty ${steps[index].id}`);count++;
  }
  if(steps.some(s=>s.kind==='review'))assert.equal(steps.at(-1).kind,'review',path);
  if(language==='es')assert.equal(await page.locator('.journey-back').innerText(),'← Anterior');
  // Reload preserves the exact page and browser Back/Forward follow navigation.
  const study=steps.find(s=>s.kind==='study')||steps[1];await page.locator('#journey-pages').selectOption(study.id);await page.reload();await page.waitForFunction(()=>window.learningLabJourney);assert.equal(await page.locator('#journey-pages').inputValue(),study.id);
  await page.locator('#journey-pages').selectOption(steps[0].id);await page.locator('.journey-next').click();assert.equal(await page.locator('#journey-pages').inputValue(),steps[1].id);await page.goBack();assert.equal(await page.locator('#journey-pages').inputValue(),steps[0].id);await page.goForward();assert.equal(await page.locator('#journey-pages').inputValue(),steps[1].id);
  if((pages.findIndex(p=>p.path===path)+1)%10===0)console.log(`Checked ${pages.findIndex(p=>p.path===path)+1} teaching pages / ${count} screens.`);
 }
 // Measurements survive leaving and returning to an instrument page.
 await page.goto(base+'/activities/y9/science/gas-laws/examples/tyre.html');await page.waitForFunction(()=>window.learningLabJourney);let steps=await page.evaluate(()=>learningLabJourney.steps);const instrument=steps.find(s=>s.kind==='investigate');await page.locator('#journey-pages').selectOption(instrument.id);
 await page.locator('#variable').fill('40');await page.locator('#variable').dispatchEvent('input');await page.locator('#recordMeasurement').click();const recorded=await page.locator('#measurementRows').innerText();assert.match(recorded,/40/);await page.locator('.journey-back').click();await page.locator('.journey-next').click();assert.equal(await page.locator('#measurementRows').innerText(),recorded);assert.equal(await page.locator('#variable').inputValue(),'40');assert(await page.locator('.evidence').isVisible());
 // Topic selectors and old anchor URLs open the matching page.
 await page.goto(base+'/activities/y9/science/gas-laws/#read-topic-2');await page.waitForFunction(()=>window.learningLabJourney);assert.match(await page.locator('#journey-title').innerText(),/Charles/);
 await page.locator('#journey-pages').selectOption('investigate-boyle');await page.locator('[data-law=charles]').click();assert.equal(await page.locator('#journey-pages').inputValue(),'investigate-charles');assert(await page.locator('#experiment').isVisible());assert(await page.locator('.lab-notebook').isVisible());
 await page.goto(base+'/activities/y10/chemistry/acids-and-bases/?step=investigate-titration');await page.waitForFunction(()=>window.learningLabJourney);assert.equal(await page.locator('#journey-pages').inputValue(),'investigate-titration');assert(await page.locator('.titration-3d-link').isVisible());await page.locator('.journey-back').click();assert(!page.url().includes('titration-3d.html'));
 // Computer layouts, focus after changing pages, and printable/no-JS fallback.
 for(const route of ['y7/maths/algebra-i/','y10/physics/waves/','oaq/nivel-inicial/serie-1/','y9/science/gas-laws/']){
  await page.goto(base+'/activities/'+route);await page.waitForFunction(()=>window.learningLabJourney);
  for(const width of [1366,1440,1920]){await page.setViewportSize({width,height:900});const ids=await page.evaluate(()=>[learningLabJourney.steps[0].id,...learningLabJourney.steps.filter(s=>s.kind==='investigate').slice(0,1).map(s=>s.id)]);for(const id of ids){await page.locator('#journey-pages').selectOption(id);await page.waitForFunction(()=>document.activeElement.id==='journey-title');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${route} overflow ${width}`);}}
 }
 await page.goto(base+'/activities/y7/maths/algebra-i/?view=all');assert.equal(await page.locator('.journey-header').count(),0);assert(await page.locator('.learn-first').isVisible());
 const nojs=await browser.newContext({javaScriptEnabled:false}),notes=await nojs.newPage();await notes.goto(base+'/activities/y7/maths/algebra-i/');assert(await notes.locator('#read-topic-1').isVisible());await nojs.close();
 assert.deepEqual(errors,[]);console.log(`Learning journeys: ${pages.length} pages / ${count} screens; all steps reachable, deep links/reload/history, Spanish, apparatus evidence preserved, native selectors, titration return, keyboard focus, desktop layouts and readable fallback passed.`);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
