const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.LEARNING_LAB_BASE_URL||'http://127.0.0.1:8068',root='/activities/y10/chemistry/organic-chemistry/',endpoint=JSON.parse(fs.readFileSync('assets/records/config.json')).deploymentUrl,manifest=JSON.parse(fs.readFileSync('assets/records/banks.json')),gameManifest=JSON.parse(fs.readFileSync('assets/records/games.json'));
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
for(const stale of [false,true]){
 const context=await browser.newContext({viewport:{width:1440,height:900}}),posts=[],errors=[];
 const available=structuredClone(manifest);if(stale)available.banks=available.banks.filter(b=>b.topic!=='y10-esters').map(b=>b.topic==='y10-alcohols-acids'?{...b,signature:'0'.repeat(64)}:b);
 await context.route(endpoint+'?*',route=>route.fulfill({contentType:'text/html',body:`<script>window.top.postMessage(${JSON.stringify({type:'learning-lab-recording-capabilities',nonce:new URL(route.request().url()).searchParams.get('nonce'),manifest:available,gameManifest})},${JSON.stringify(new URL(base).origin)})</script>`}));
 await context.route(endpoint,route=>{const form=new URLSearchParams(route.request().postData()),payload=JSON.parse(form.get('payload'));posts.push(payload);return route.fulfill({contentType:'text/html',body:`<script>window.top.postMessage(${JSON.stringify({type:'learning-lab-record-receipt',nonce:form.get('nonce'),eventId:payload.eventId,ok:true})},${JSON.stringify(new URL(base).origin)})</script>`});});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 for(const [folder,topic]of [['alcohols-carboxylic-acids','y10-alcohols-acids'],['esters-polyesters','y10-esters']]){
  const bank=JSON.parse(fs.readFileSync(`assets/revision/questions/${topic}.json`));assert.equal(bank.questions.length,60);assert.equal(bank.categories.length,6);
  for(const question of bank.questions)assert.doesNotMatch(question.prompt,/reaction|fermentation|oxidation|esterification|hydration|production/i);
  await page.goto(base+root+folder+'/revision.html');await page.locator('#start-session').waitFor();assert.equal(await page.locator('#revision-app').getAttribute('data-topic'),topic);
  // Local practice never records, even against a current server.
  const before=posts.length;await page.locator('#start-session').click();await page.locator('[name=answer]').first().check();await page.locator('#check-answer').click();assert.equal(posts.length,before);
  await page.reload();await page.locator('#start-session').waitFor();await page.locator('[name=mode][value=test]').check();
  if(!stale){for(const [name,value]of [['studentName','Intro Student'],['classroom','10Intro'],['teacherName','Ms Rivera']]){const input=page.locator(`[name=${name}]`);await input.waitFor();assert(await input.getAttribute('required')!==null);await input.fill(value);}}
  await page.locator('#start-session').click();
  for(let i=0;i<10;i++){
   const prompt=await page.locator('#revision-question-title').innerText(),q=bank.questions.find(q=>q.prompt===prompt);assert(q,prompt);
   await page.getByRole('radio',{name:q.options[q.answer],exact:true}).check();await page.locator('#check-answer').click();
  }
  await page.locator('#revision-results-title').waitFor();assert.match(await page.locator('.revision-score').innerText(),/100/);
  await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('learning-lab-pending-answers-v1')||'[]').length===0);
  const records=posts.slice(before);assert.equal(records.length,stale?0:10);
  for(const record of records){assert.equal(record.topic,topic);assert.equal(record.mode,'test');assert.equal(record.course,'Year 10 Chemistry');assert.equal(record.bankSignature,manifest.banks.find(b=>b.topic===topic).signature);}
  assert.equal(new Set(records.map(r=>r.questionId)).size,records.length);
  for(const width of [1366,1440,1920]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 }
 assert.deepEqual(errors,[]);await context.close();
}
console.log('Organic intro browser: both 60-question banks, complete 100% tests, required identity, separate topics/signatures, practice exclusion, stale-server local fallback and desktop layouts passed.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
