/* Exercise the Apps Script source without Google credentials or real student data. */
const fs=require('node:fs'), vm=require('node:vm'), crypto=require('node:crypto'), assert=require('node:assert/strict');
const path=require('node:path'), root=path.resolve(__dirname,'..');
const sheets=new Map(), properties=new Map(), cache=new Map(), logs=[];
let clock=0, failSummary=false, locked=false;
let activeEmail='owner@example.test', effectiveEmail='owner@example.test';
class Sheet {
 constructor(name){this.name=name;this.rows=[];}
 getLastRow(){return this.rows.length;}
 appendRow(row){this.rows.push([...row]);}
 setFrozenRows(){}
 getRange(row,column,height,width){return {
  setNumberFormat(){return this;},
  createTextFinder:value=>({matchEntireCell(){return this;},matchCase(){return this;},findAll:()=>Array.from({length:height},(_,i)=>({getRow:()=>row+i,value:this.rows[row-1+i]?.[column-1]})).filter(item=>item.value===value),findNext(){return this.findAll()[0]||null;}}),
  getValues:()=>Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>this.rows[row-1+i]?.[column-1+j]??'')),
  setValues:values=>{if(this.name==='Sessions'&&failSummary){failSummary=false;throw new Error('Simulated write failure');}values.forEach((value,i)=>{this.rows[row-1+i]||=[];value.forEach((cell,j)=>this.rows[row-1+i][column-1+j]=cell);});}
 };}
}
const book={getSheetByName:name=>sheets.get(name),insertSheet:name=>{const sheet=new Sheet(name);sheets.set(name,sheet);return sheet;}};
const context=vm.createContext({console:{log:s=>logs.push(s),warn:()=>{}},
 Session:{getActiveUser:()=>({getEmail:()=>activeEmail}),getEffectiveUser:()=>({getEmail:()=>effectiveEmail})},
 SpreadsheetApp:{openById:id=>{assert.equal(id,'11CFaphegZc5bYNnSunvzwZp84LlR45qDMgpMqBs6Cm4');return book;},flush:()=>{}},
 Utilities:{getUuid:crypto.randomUUID,DigestAlgorithm:{SHA_256:'SHA_256'},Charset:{UTF_8:'UTF_8'},computeDigest:(_,value)=>[...crypto.createHash('sha256').update(value).digest()]},
 PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties.get(key)||null,setProperties:values=>Object.entries(values).forEach(([key,value])=>properties.set(key,value))})},
 CacheService:{getScriptCache:()=>({get:key=>{const entry=cache.get(key);return entry&&entry.expiry>clock?entry.value:null;},put:(key,value,seconds)=>cache.set(key,{value,expiry:clock+seconds}),remove:key=>cache.delete(key)})},
 LockService:{getScriptLock:()=>({waitLock:()=>{assert(!locked);locked=true;},releaseLock:()=>{locked=false;}})},
 HtmlService:{XFrameOptionsMode:{ALLOWALL:'ALLOWALL'},createHtmlOutput:html=>({html,setXFrameOptionsMode(){return this;}}),createHtmlOutputFromFile:name=>({name,setTitle(){return this;},setFaviconUrl(value){this.favicon=value;return this;}})}
});
for(const file of ['QuestionBank.gs','Code.gs'])vm.runInContext(fs.readFileSync(path.join(root,'google-apps-script',file),'utf8'),context,{filename:file});
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/records/banks.json'),'utf8'));
assert.equal(manifest.banks.length,26);assert.equal(manifest.questionCount,1690);
assert.equal(JSON.stringify(context.RECORDING_MANIFEST_),JSON.stringify(manifest));
for(const metadata of manifest.banks){
 const filename=metadata.topic==='circulatory-system'?'circulatory':metadata.topic==='breathing-system'?'breathing':metadata.topic;
 const bank=JSON.parse(fs.readFileSync(path.join(root,'assets/revision/questions',filename+'.json'),'utf8'));
 const generated=context.QUESTION_BANKS_[bank.topicId];assert.equal(Object.keys(generated.questions).length,bank.questions.length);
 const canonical={course:metadata.course,questions:Object.fromEntries(bank.questions.map(q=>[q.id,Object.fromEntries(['prompt','category','difficulty','options','answer'].map(key=>[key,q[key]]))]))};
 function stable(value){return Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])])):value;}
 assert.equal(metadata.signature,crypto.createHash('sha256').update(JSON.stringify(stable(canonical))).digest('hex'));
 for(const q of bank.questions)assert.equal(JSON.stringify(generated.questions[q.id]),JSON.stringify(canonical.questions[q.id]),'Regenerate QuestionBank.gs when a source question changes');
}
book.insertSheet('Existing class notes').appendRow(['Keep this']);
activeEmail='';assert.throws(()=>context.setupLearningLab(),/owns this deployment/);
assert.equal(sheets.has('Answers'),false,'Anonymous setup cannot change the sheet');
assert.throws(()=>context.resetTeacherPassword(),/owns this deployment/);assert.equal(properties.size,0);
activeEmail='student@example.test';assert.throws(()=>context.setupLearningLab(),/owns this deployment/);
assert.throws(()=>context.resetTeacherPassword(),/owns this deployment/);
activeEmail='owner@example.test';context.setupLearningLab();
for(const [name,headers] of [['Historical answers',context.ANSWER_HEADERS_],['Historical sessions',context.SESSION_HEADERS_]]){
 const old=book.insertSheet(name);old.appendRow(headers.slice(0,-1));old.appendRow(['historical-result',...Array(headers.length-2).fill('preserve')]);
 const saved=JSON.stringify(old.rows[1]);context.ensureSheet_(book,name,headers);
 assert.equal(JSON.stringify(old.rows[0]),JSON.stringify(headers));assert.equal(JSON.stringify(old.rows[1]),saved,'Appending Teacher must preserve every original cell');
 context.ensureSheet_(book,name,headers);assert.equal(old.rows.length,2,'Migration is idempotent');
}
assert.deepEqual(sheets.get('Existing class notes').rows,[['Keep this']]);
assert.equal(sheets.get('Answers').rows.length,1);assert.equal(sheets.get('Sessions').rows.length,1);
const password=logs[0].split(': ').at(-1);assert.equal(password.length,40);
const firstHash=properties.get('TEACHER_PASSWORD_HASH');context.setupLearningLab();assert.equal(properties.get('TEACHER_PASSWORD_HASH'),firstHash);
activeEmail='';assert.throws(()=>context.resetTeacherPassword(),/owns this deployment/);assert.equal(properties.get('TEACHER_PASSWORD_HASH'),firstHash);
activeEmail='owner@example.test';
assert.throws(()=>context.getTeacherResults('anything',{}),/Sign in/);
assert.throws(()=>context.loginTeacher('not-the-password'),/failed/);
const {token}=context.loginTeacher(password);assert.equal(token.length,64);
let result=context.getTeacherResults(token,{});assert.equal(result.total,0);assert.equal(result.accuracy,null);
const bank=context.QUESTION_BANKS_['gas-laws'];
const questions=Object.entries(bank.questions);
function payload(id=crypto.randomUUID(),number=1,correct=true,name='Test Student',topic='gas-laws'){
 const [questionId,q]=Object.entries(context.QUESTION_BANKS_[topic].questions)[number-1];
 return {version:2,eventId:id+'-'+number,sessionId:id,studentName:name,classroom:'9T',teacherName:'Ms Rivera',course:context.QUESTION_BANKS_[topic].course,topic,mode:'test',retry:false,startedAt:'2026-10-26T00:00:00.000Z',questionNumber:number,totalQuestions:2,questionId,selectedAnswer:q.options[correct?q.answer:(q.answer+1)%4],correct:!correct,score:100};
}
const first=payload();context.saveAnswer_(first);context.saveAnswer_(first);
assert.equal(sheets.get('Answers').rows.length,2,'Duplicate answer is acknowledged without a duplicate row');
assert.equal(context.getTeacherResults(token,{view:'answers'}).total,1);
assert.equal(context.getTeacherResults(token,{}).total,0,'Incomplete quizzes have no completed summary');
const second=payload(first.sessionId,2,false);context.saveAnswer_(second);
result=context.getTeacherResults(token,{});assert.equal(result.total,1);assert.equal(result.accuracy,50);assert.equal(result.rows[0][10],1,'Correctness comes from the server bank, not posted flags');
context.saveAnswer_(second);assert.equal(sheets.get('Sessions').rows.length,2);
// Google can return numbers/booleans as strings from text-formatted cells.
for(const row of sheets.get('Answers').rows.slice(1))for(let i=0;i<row.length;i++)row[i]=typeof row[i]==='boolean'?String(row[i]).toUpperCase():String(row[i]);
context.saveAnswer_(second);assert.equal(sheets.get('Answers').rows.length,3,'A repeated delivery survives text-formatted Google values');
assert.equal(context.getTeacherResults(token,{}).accuracy,50);
assert.throws(()=>context.saveAnswer_({...first,selectedAnswer:'invented option'}),/Unknown/);
assert.throws(()=>context.saveAnswer_({...first,studentName:'Changed identity'}),/identity changed/);
assert.throws(()=>context.saveAnswer_({...first,classroom:'   '}),/Required field/);
assert.throws(()=>context.saveAnswer_({...first,teacherName:'   '}),/Required field/);
assert.throws(()=>context.saveAnswer_({...first,teacherName:'Different teacher'}),/identity changed/);
assert.throws(()=>context.saveAnswer_({...first,version:3}),/Invalid session/);
assert.throws(()=>context.saveAnswer_({...first,eventId:'bad'}),/Invalid event/);
assert.throws(()=>context.saveAnswer_({...first,totalQuestions:99}),/Invalid course/);
assert.throws(()=>context.saveAnswer_({...first,course:'Year 7 Maths'}),/Invalid course/);
assert.throws(()=>context.saveAnswer_({...second,questionId:first.questionId,selectedAnswer:first.selectedAnswer}),/already submitted/);
const repair=payload();context.saveAnswer_(repair);failSummary=true;
assert.throws(()=>context.saveAnswer_(payload(repair.sessionId,2)),/Simulated write/);
const before=sheets.get('Answers').rows.length;context.saveAnswer_(payload(repair.sessionId,2));
assert.equal(sheets.get('Answers').rows.length,before);assert.equal(context.getTeacherResults(token,{}).total,2,'Retry repairs missing summary');
const formula=payload(undefined,1,true,'=IMPORTXML("bad")');context.saveAnswer_(formula);context.saveAnswer_(payload(formula.sessionId,2,true,formula.studentName));
assert(sheets.get('Answers').rows.some(row=>row[3]==='\u200b'+formula.studentName));
for(const topic of ['algebra','circulatory-system','breathing-system']){
 const one=payload(undefined,1,true,'Topic Test',topic);context.saveAnswer_(one);context.saveAnswer_(payload(one.sessionId,2,true,'Topic Test',topic));
 assert.equal(context.getTeacherResults(token,{topic}).total,1);
}
for(let i=0;i<51;i++){const one=payload(undefined,1,true,'Pagination Test');context.saveAnswer_(one);context.saveAnswer_(payload(one.sessionId,2,true,'Pagination Test'));}
// Test pagination using all records; test name filter separately.
result=context.getTeacherResults(token,{offset:50});assert.equal(result.total,57);assert.equal(result.rows.length,7);
assert.equal(context.getTeacherResults(token,{course:'Year 7 Maths'}).total,1);
assert.equal(context.getTeacherResults(token,{search:'Topic Test'}).total,3);
assert.equal(context.getTeacherResults(token,{teacher:'ms rivera'}).total,57);
assert.equal(context.getTeacherResults(token,{teacher:'Other teacher'}).total,0);
assert.equal(context.getTeacherResults(token,{view:'answers',teacher:'MS RIVERA'}).total,114);
assert.equal(sheets.get('Answers').rows[1][19],'Ms Rivera');assert.equal(sheets.get('Sessions').rows[1][12],'Ms Rivera');
// A queued pre-upgrade answer must still be accepted without inventing a teacher.
const legacy={...payload(),version:1,classroom:''};delete legacy.teacherName;
context.saveAnswer_(legacy);context.saveAnswer_({...legacy,...payload(legacy.sessionId,2),version:1,classroom:'',teacherName:undefined});
assert.equal(context.getTeacherResults(token,{}).total,58);
// Recover a completed historical test that has answer rows but no Sessions row.
const summary=sheets.get('Sessions');summary.rows=summary.rows.filter((row,index)=>index===0||row[0]!==first.sessionId);
assert.equal(summary.rows.length,58);assert.equal(context.getTeacherResults(token,{}).total,58);
assert.equal(summary.rows.filter(row=>row[0]===first.sessionId).length,1,'Opening the dashboard repairs the missing summary once');
assert.equal(context.getTeacherResults(token,{view:'sessions'}).accuracy>0,true);
// New practice/retry posts are ignored and never append rows, even from older clients.
const answerCount=sheets.get('Answers').rows.length,sessionCount=summary.rows.length;
assert.equal(context.saveAnswer_({...payload(),mode:'practice'}),false);
assert.equal(context.saveAnswer_({...payload(),retry:true}),false);
assert.equal(sheets.get('Answers').rows.length,answerCount);assert.equal(summary.rows.length,sessionCount);
// Preserve existing practice history but exclude it from every dashboard view.
const historicalPractice=[...sheets.get('Answers').rows[1]];historicalPractice[0]='old-practice';historicalPractice[2]='old-practice-session';historicalPractice[7]='practice';sheets.get('Answers').appendRow(historicalPractice);
const oldPracticeSummary=[...summary.rows[1]];oldPracticeSummary[0]='old-practice-session';oldPracticeSummary[6]='practice';summary.appendRow(oldPracticeSummary);
assert.equal(context.getTeacherResults(token,{}).total,58);assert.equal(context.getTeacherResults(token,{view:'answers'}).total,116);
historicalPractice[19]='Practice-only teacher';oldPracticeSummary[12]='Practice-only teacher';
sheets.get('Answers').rows.at(-1)[19]='Practice-only teacher';summary.rows.at(-1)[12]='Practice-only teacher';
context.saveAnswer_({...payload(),teacherName:'Ms Rivera-Smith'});
context.saveAnswer_({...payload(),teacherName:'ms rivera'});
assert.deepEqual(Array.from(context.getTeacherResults(token,{}).teachers),['Ms Rivera','Ms Rivera-Smith'],'Teacher options include partial tests and deduplicate case variants');
assert.deepEqual(Array.from(context.getTeacherResults(token,{search:'No matching pupil',offset:50}).teachers),['Ms Rivera','Ms Rivera-Smith'],'Teacher options are independent of pagination and other filters');
assert.equal(context.getTeacherResults(token,{view:'answers',teacher:'Ms Rivera-Smith'}).total,1);
assert.equal(context.getTeacherResults(token,{view:'answers',teacher:'Ms Rivera'}).total,115,'Selecting Rivera does not match Rivera-Smith');
assert.equal(context.getTeacherResults(token,{view:'answers',teacher:['Ms Rivera','Ms Rivera-Smith']}).total,116,'Teacher checkboxes combine with OR');
assert.equal(context.getTeacherResults(token,{teacher:[]}).total,0,'Cleared teacher selection is not All');
assert.equal(context.getTeacherResults(token,{course:[]}).total,0);
assert.equal(context.getTeacherResults(token,{topic:[]}).total,0);
assert.equal(context.getTeacherResults(token,{course:['Year 7 Maths','Year 9 Science']}).total,58);
const algebraCount=context.getTeacherResults(token,{topic:'algebra'}).total,gasCount=context.getTeacherResults(token,{topic:'gas-laws'}).total;
assert.equal(context.getTeacherResults(token,{topic:['algebra','gas-laws']}).total,algebraCount+gasCount,'Topics combine with OR');
assert.equal(context.getTeacherResults(token,{course:['Year 7 Maths'],topic:['gas-laws']}).total,0,'Different filter groups combine with AND');
assert.equal(context.getTeacherResults(token,{teacher:['MS RIVERA-SMITH'],course:['Year 9 Science'],topic:['gas-laws'],view:'answers'}).total,1);
assert.equal(context.getTeacherResults(token,{teacher:null,course:null,topic:null}).total,58,'All preserves historical records without a teacher name');
assert.throws(()=>context.getTeacherResults(token,{teacher:[42]}),/Invalid field/);
assert.throws(()=>context.getTeacherResults(token,{course:{value:'Year 9 Science'}}),/Invalid field/);
const nonce=crypto.randomUUID();
const receipt=context.doPost({parameter:{nonce,payload:JSON.stringify(first)}}).html;
assert(receipt.includes('"ok":true'));assert(!receipt.includes(first.studentName));assert(receipt.includes('https://asielhm.github.io'));
assert(context.doPost({parameter:{nonce,payload:'invalid'}}).html.includes('"ok":false'));
assert(context.doPost({parameter:{nonce,payload:JSON.stringify({...payload(),mode:'practice'})}}).html.includes('"ignored":true'));
// Every new bank saves and scores under its own course, topic and class.
const originalTopics=['algebra','circulatory-system','breathing-system','gas-laws'];
for(const metadata of manifest.banks.filter(b=>!originalTopics.includes(b.topic))){
 const classroom=metadata.course==='Year 7 Maths'?'7N':metadata.course==='Year 10 Chemistry'?'10C':'10P';
 const one={...payload(undefined,1,true,'New Course Student',metadata.topic),classroom,bankSignature:metadata.signature};
 const before=sheets.get('Answers').rows.length;assert.throws(()=>context.saveAnswer_({...one,bankSignature:'0'.repeat(64)}),/version changed/);assert.equal(sheets.get('Answers').rows.length,before);
 context.saveAnswer_(one);context.saveAnswer_({...payload(one.sessionId,2,true,one.studentName,metadata.topic),classroom,bankSignature:metadata.signature});
 const found=context.getTeacherResults(token,{course:metadata.course,topic:metadata.topic,classroom});assert.equal(found.total,1);assert.equal(found.accuracy,100);assert.equal(found.topicSummary[0].answers,2);assert.equal(found.topicSummary[0].tests,1);
 assert.equal(context.getTeacherResults(token,{topic:metadata.topic,classroom:[]}).total,0);
}
const oneWrong={...payload(undefined,1,false,'Single Question Test','y10-physics-kinematics'),classroom:'10P',totalQuestions:1};context.saveAnswer_(oneWrong);
const physicsSummary=context.getTeacherResults(token,{topic:'y10-physics-kinematics',classroom:['10P']});assert.equal(physicsSummary.total,2);assert.equal(physicsSummary.accuracy,67);assert.equal(physicsSummary.topicSummary[0].accuracy,67,'Aggregate accuracy is weighted by answer count');
result=context.getTeacherResults(token,{});assert.equal(result.bankCount,26);assert.equal(result.questionCount,1690);assert.equal(result.courses.length,4);assert.equal(result.topics.length,26);assert(result.classes.includes('7N')&&result.classes.includes('10C')&&result.classes.includes('10P'));
assert.equal(result.topicSummary.reduce((sum,group)=>sum+group.tests,0),result.total,'Overview includes the whole filtered selection, not just 50 rows');
assert(result.topics.some(topic=>topic.value==='y10-physics-kinematics'&&topic.label==='Motion and projectiles'));
const publicNonce=crypto.randomUUID(),publicCapabilities=context.doGet({parameter:{action:'capabilities',nonce:publicNonce}}).html;
assert(publicCapabilities.includes('learning-lab-recording-capabilities'));assert(publicCapabilities.includes(publicNonce));assert(publicCapabilities.includes('all-courses-1'));assert(!publicCapabilities.includes('New Course Student'));assert(!publicCapabilities.includes(token));assert(!publicCapabilities.includes(password));assert.throws(()=>context.doGet({parameter:{action:'capabilities',nonce:'bad'}}),/Invalid capability/);
// Separate introductory organic banks retain separate, server-scored dashboard marks.
for(const topic of ['y10-alcohols-acids','y10-esters']){
 const one={...payload(undefined,1,true,'Intro Student',topic),classroom:'10Intro',bankSignature:context.QUESTION_BANKS_[topic].signature};
 assert.throws(()=>context.saveAnswer_({...one,bankSignature:'0'.repeat(64)}),/Update|bank|match/i);
 assert.throws(()=>context.saveAnswer_({...one,classroom:' '}),/Required/);
 assert.equal(context.saveAnswer_({...one,mode:'practice'}),false);
 context.saveAnswer_(one);context.saveAnswer_(one);
 context.saveAnswer_({...payload(one.sessionId,2,false,'Intro Student',topic),classroom:'10Intro',bankSignature:one.bankSignature});
 const mark=context.getTeacherResults(token,{topic,classroom:'10Intro'});assert.equal(mark.total,1);assert.equal(mark.accuracy,50);assert.equal(mark.topicSummary[0].topic,topic);
 assert.equal(context.getTeacherResults(token,{view:'answers',topic,classroom:'10Intro'}).total,2);
}
// Game recording has its own authenticated views and never changes test results.
const testCount=context.getTeacherResults(token,{}).total;
const gameManifest=JSON.parse(fs.readFileSync(path.join(root,'assets/records/games.json')));
assert.equal(gameManifest.games.length,46);assert.equal(context.GAME_MANIFEST_.games.length,46);
function gamePayload(gameId,ids,number=1,answer=null){const game=context.GAME_CATALOG_[gameId],id=crypto.randomUUID();return {kind:'game',version:1,mode:'game',retry:false,eventId:id+'-'+number,sessionId:id,gameId,signature:game.signature,studentName:'Game Student',classroom:'9G',teacherName:'Ms Rivera',startedAt:'2026-10-30T12:00:00Z',questionIds:ids,questionNumber:number,questionId:ids[number-1],attempts:1,assisted:false,revealed:false,firstAnswer:answer,answer};}
const pic=context.GAME_CATALOG_['gas-picture'],picIds=Object.keys(pic.rounds).slice(0,2),picQ=pic.rounds[picIds[0]];
const gp=gamePayload('gas-picture',picIds,1,{law:picQ.law,quantities:picQ.quantities});
assert.throws(()=>context.saveGameAnswer_({...gp,signature:'0'.repeat(64)}),/catalogue/);
assert.throws(()=>context.saveGameAnswer_({...gp,classroom:' '}),/Required/);
assert.throws(()=>context.saveGameAnswer_({...gp,answer:{law:'wrong',quantities:['P','V']}}),/solution/);
assert.equal(context.saveGameAnswer_({...gp,mode:'practice'}),false);
assert.equal(context.saveGameAnswer_({...gp,retry:true}),false);
context.saveGameAnswer_(gp);context.saveGameAnswer_(gp);
assert.equal(context.getTeacherResults(token,{view:'games'}).total,0);
assert.equal(context.getTeacherResults(token,{view:'gameAnswers'}).total,1);
const secondPic=pic.rounds[picIds[1]],gp2={...gp,eventId:gp.sessionId+'-2',questionNumber:2,questionId:picIds[1],assisted:true,answer:{law:secondPic.law,quantities:secondPic.quantities}};
context.saveGameAnswer_(gp2);
let gameResult=context.getTeacherResults(token,{view:'games',classroom:['9G'],course:['Year 9 Science']});assert.equal(gameResult.total,1);assert.equal(gameResult.accuracy,67);assert.equal(gameResult.rows[0][11],4);assert.equal(gameResult.rows[0][12],6);
assert.equal(context.getTeacherResults(token,{view:'games',classroom:[]}).total,0);
assert.throws(()=>context.getTeacherResults('not-a-token',{view:'games'}),/Sign in/);
assert.throws(()=>context.saveGameAnswer_({...gp,teacherName:'Changed'}),/identity/);
assert.throws(()=>context.saveGameAnswer_({...gp,attempts:3}),/already submitted/);
for(const row of sheets.get('GameAnswers').rows.slice(1))for(let i=0;i<row.length;i++)row[i]=String(row[i]);context.saveGameAnswer_(gp);assert.equal(context.getTeacherResults(token,{view:'gameAnswers'}).total,2);
const word=context.GAME_CATALOG_['gas-word'],wid=Object.keys(word.rounds)[0],wp=gamePayload('gas-word',[wid],1,word.rounds[wid].accepted[0].toUpperCase());context.saveGameAnswer_(wp);assert.throws(()=>context.saveGameAnswer_({...wp,answer:'wrong'}),/solution/);
const dispatch=context.GAME_CATALOG_['blood-dispatch'],did=Object.keys(dispatch.rounds)[0],dq=dispatch.rounds[did];context.saveGameAnswer_(gamePayload('blood-dispatch',[did],1,{carrier:dq.carrier,target:dq.target,explanation:dq.answer}));
const reveal={...gamePayload('gas-word',[wid]),revealed:true,attempts:0};context.saveGameAnswer_(reveal);assert.equal(context.getTeacherResults(token,{view:'games',search:'Game Student'}).total,4);
assert(context.getTeacherResults(token,{view:'gameAnswers'}).rows.some(r=>r[19]===true&&r[20]===0));
// Repair a completed game after its summary was lost, without duplicating any rows.
sheets.get('GameSessions').rows.pop();context.setupLearningLab();assert.equal(context.getTeacherResults(token,{view:'games'}).total,4);
const organicGame=context.GAME_CATALOG_['organic-molecule-mission'];
const moleculeId=Object.keys(organicGame.rounds).find(id=>organicGame.rounds[id].kind==='molecule'),moleculeRound=organicGame.rounds[moleculeId];
const organicPayload=gamePayload('organic-molecule-mission',[moleculeId],1,{family:moleculeRound.family,group:moleculeRound.group,reason:moleculeRound.answer});
assert.throws(()=>context.saveGameAnswer_({...organicPayload,answer:{...organicPayload.answer,family:'wrong'}}),/solution/);
assert.throws(()=>context.saveGameAnswer_({...organicPayload,answer:{...organicPayload.answer,reason:99}}),/solution/);
context.saveGameAnswer_(organicPayload);
const namingId=Object.keys(organicGame.rounds).find(id=>organicGame.rounds[id].kind==='naming'),namingRound=organicGame.rounds[namingId];
context.saveGameAnswer_(gamePayload('organic-molecule-mission',[namingId],1,{choice:namingRound.answer}));
assert(context.getTeacherResults(token,{view:'gameAnswers',topic:'y10-alcohols-acids'}).rows.every(row=>row[22]==='Server-checked solution'));
// Runehaven records one four-checkpoint session per level, not one unfinished 24-round game.
const rpg=context.GAME_CATALOG_['like-terms-rpg'],rpgIds=Object.keys(rpg.rounds);
for(let level=0;level<6;level++){
 const ids=rpgIds.slice(level*4,level*4+4),session=crypto.randomUUID();
 for(const [i,id]of ids.entries()){
  const variant=rpg.rounds[id].variants[0],answer={variant:0,...(variant.type==='choice'?{choice:variant.answer}:variant.type==='sort'?{placements:Object.fromEntries(variant.cards.map(c=>[c.id,c.key]))}:{expression:variant.solution})};
  const item={...gamePayload('like-terms-rpg',ids,i+1,answer),sessionId:session,eventId:session+'-'+(i+1),classroom:'7R',assisted:i===1};
  if(i===0)assert.throws(()=>context.saveGameAnswer_({...item,answer:{variant:99}}),/solution/);
  context.saveGameAnswer_(item);context.saveGameAnswer_(item);
  assert.equal(context.getTeacherResults(token,{view:'games',classroom:'7R'}).total,level+(i===3?1:0));
 }
}
const rpgResults=context.getTeacherResults(token,{view:'games',classroom:'7R'});assert.equal(rpgResults.total,6);assert.equal(rpgResults.accuracy,83);assert(rpgResults.rows.every(row=>row[8].includes('Level ')&&row[10]===4));
assert.equal(context.getTeacherResults(token,{view:'gameAnswers',classroom:'7R'}).total,24);
// The electricity adventure crosses two topic catalogues with one unchanged student identity.
let districts=0;
for(const gameId of ['electricity-quest-static','electricity-quest-circuits']){
 const game=context.GAME_CATALOG_[gameId],allIds=Object.keys(game.rounds);
 for(let offset=0;offset<allIds.length;offset+=4){
  const ids=allIds.slice(offset,offset+4),session=crypto.randomUUID();
  for(const[i,id]of ids.entries()){
   const v=game.rounds[id].variants[0];let values={};
   if(v.kind==='charge')values={transfers:-v.targetNet};if(v.kind==='earth')values={wire:true,grounded:true,settled:true,net:0};if(v.kind==='loop')values={slots:{source:'cell',control:'switch',load:'lamp'},closed:true};if(v.kind==='meter')values={placement:v.meter==='ammeter'?'series':'parallel'};if(v.kind==='calculation')values={value:v.expectedValue,unit:v.unit};if(v.kind==='ohm')values={voltage:v.resistance*v.targetCurrent};if(v.kind==='wire')values=v.targetRatio===.25?{length:1,diameter:2}:{length:v.targetRatio,diameter:1};if(v.kind==='network')values={connection:v.targetConnection,a:v.targetA,b:v.targetB};
   const answer={variant:0,...(v.type==='choice'?{choice:v.answer}:v.type==='sort'?{placements:Object.fromEntries(v.cards.map(c=>[c.id,c.key]))}:{values,reason:v.correctReason})};
   const payload={...gamePayload(gameId,ids,i+1,answer),sessionId:session,eventId:session+'-'+(i+1),classroom:'9V'};
   assert.throws(()=>context.saveGameAnswer_({...payload,answer:{variant:99}}),/solution/);
   context.saveGameAnswer_(payload);context.saveGameAnswer_(payload);
  }
  districts++;
 }
}
assert.equal(districts,6);assert.equal(context.getTeacherResults(token,{view:'games',classroom:'9V'}).total,6);assert.equal(context.getTeacherResults(token,{view:'gameAnswers',classroom:'9V',topic:'y9-electricity-static'}).total,8);assert.equal(context.getTeacherResults(token,{view:'gameAnswers',classroom:'9V',topic:'y9-electricity-circuits'}).total,16);
for(const metadata of gameManifest.games){const game=context.GAME_CATALOG_[metadata.id],round=Object.keys(game.rounds)[0];context.saveGameAnswer_({...gamePayload(metadata.id,[round]),revealed:true,attempts:0});const filtered=context.getTeacherResults(token,{view:'games',course:metadata.course,topic:metadata.topic});assert(filtered.rows.some(r=>r[7]===metadata.id));}
assert.throws(()=>context.saveGameAnswer_({...gp,questionIds:['__proto__'],questionId:'__proto__'}),/rounds/);
assert.throws(()=>context.saveGameAnswer_({...gp,questionNumber:0,eventId:gp.sessionId+'-0'}),/rounds/);
assert.equal(context.getTeacherResults(token,{}).total,testCount,'Games never inflate revision accuracy');
assert(context.doGet({parameter:{action:'capabilities',nonce:crypto.randomUUID()}}).html.includes('gameManifest'));
console.log('Game server: 46 catalogued games, Y9 solution validation, derived stars, required identity, separate views, duplicates, hints/reveals, practice/retry exclusion, text-formatted rows, filters, protected reads and summary repair passed.');

context.logoutTeacher(token);assert.throws(()=>context.getTeacherResults(token,{}),/expired/);
const nextToken=context.loginTeacher(password).token;context.resetTeacherPassword();assert.throws(()=>context.getTeacherResults(nextToken,{}),/expired/);
for(let i=0;i<20;i++)assert.throws(()=>context.loginTeacher('wrong'),/failed/);
assert.throws(()=>context.loginTeacher('wrong'),/Too many/);clock+=301;
assert.throws(()=>context.loginTeacher('wrong'),/failed/);
const source=fs.readFileSync(path.join(root,'google-apps-script/Code.gs'),'utf8');
const publicFunctions=[...source.matchAll(/^function (\w+)\(/gm)].map(match=>match[1]).filter(name=>!name.endsWith('_')).sort();
assert.deepEqual(publicFunctions,['doGet','doPost','getTeacherResults','loginTeacher','logoutTeacher','resetTeacherPassword','setupLearningLab']);
assert.equal(context.doGet().name,'Dashboard');
assert.equal(context.doGet().favicon,'https://asielhm.github.io/learning-lab/assets/brand/learning-lab-logo.png');
console.log('Google records server: all 26 banks / 1,690 questions, class filters, dynamic course/topic choices, full-selection weighted summaries, public readiness metadata, bank signatures, protected reads, password rotation/logout/rate limit, authoritative scoring, partial quizzes, idempotent writes, summary repair, formula escaping and filtered pagination passed.');
