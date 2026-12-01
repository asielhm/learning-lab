const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.LEARNING_LAB_BASE_URL||'http://127.0.0.1:8068';
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://script.google.com/**',r=>r.abort());
 await page.goto(base+'/activities/y10/chemistry/acids-and-bases/?step=investigate-indicators');await page.waitForFunction(()=>window.learningLabJourney);assert(await page.locator('#workbench').isVisible());
 for(let i=0;i<10;i++){
  const before=await page.locator('#bench-step-label').innerText();if(before==='APPARATUS READY')break;
  if(await page.locator('[data-bench-source]').count()){const place=await page.locator('[data-bench-target]').count();await page.locator('[data-bench-source]').click();if(place)await page.locator('[data-bench-target]').click();}else await page.locator('[data-bench-tap]').click();
  await page.waitForFunction(before=>document.querySelector('#bench-step-label').textContent!==before,before);
 }
 assert.equal(await page.locator('#bench-step-label').innerText(),'APPARATUS READY');await page.locator('#record-reading').click();const recorded=await page.locator('.notebook tbody').innerText();
 await page.locator('.journey-next').click();assert.match(await page.locator('#journey-title').innerText(),/Explain/);assert(await page.locator('.explain-card').isVisible());assert(await page.locator('#lesson-options button').first().isEnabled());
 await page.locator('#lesson-options button').first().click();const feedback=await page.locator('#question-feedback').innerText();assert(feedback.length>20);await page.locator('.journey-back').click();assert.equal(await page.locator('.notebook tbody').innerText(),recorded);assert.equal(await page.locator('#bench-step-label').innerText(),'APPARATUS READY');
 await page.goto(base+'/activities/y10/physics/kinematics/#catch-up');await page.waitForFunction(()=>window.learningLabJourney);assert.equal(await page.locator('#journey-pages').inputValue(),'investigate-catch-up');assert(await page.locator('#physics-stage').isVisible());
 // Use the instruments on the bench to complete all three setup actions.
 for(let i=0;i<3;i++){
  if(await page.locator('[data-source]').count()){await page.locator('[data-source]').click();await page.locator('[data-place-target]').click();}else await page.locator('[data-act]').click();
  await page.waitForFunction(i=>document.querySelector('#physics-step').textContent.includes(i===2?'OBSERVE':'STEP '+(i+2)),i);
 }
 await page.waitForFunction(()=>!document.querySelector('#physics-record').disabled,{timeout:20000});await page.locator('#physics-record').click();const evidence=await page.locator('#evidence-rows').innerText();
 await page.locator('.journey-next').click();assert(await page.locator('.physics-explain').isVisible());await page.locator('.journey-back').click();assert.equal(await page.locator('#evidence-rows').innerText(),evidence);
 // A specific chemistry extension URL still opens the diene investigation.
 await page.goto(base+'/activities/y10/chemistry/organic-chemistry/#cracking-diene');await page.waitForFunction(()=>window.learningLabJourney);assert.equal(await page.locator('#journey-pages').inputValue(),'investigate-cracking');assert.equal(await page.locator('#lab-pathway').inputValue(),'diene');
 // Book navigation preserves browser history instead of reopening a hidden chapter.
 await page.goto(base+'/activities/y10/chemistry/organic-chemistry/alcohols-carboxylic-acids/?step=chapter-4');await page.waitForFunction(()=>window.learningLabJourney);assert(await page.locator('#idea-4').isVisible());await page.locator('.journey-next').click();assert(await page.locator('#idea-5').isVisible());await page.goBack();assert(await page.locator('#idea-4').isVisible());assert.equal(await page.locator('#journey-pages').inputValue(),'chapter-4');
 assert.deepEqual(errors,[]);console.log('Journey labs: real chemistry setup, reading/feedback preservation, catch-up instrument sequence/playback/evidence, original extension URLs and book history passed.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
