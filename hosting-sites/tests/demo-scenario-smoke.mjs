import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {demoWorkEntries,demoWorksheet} from '../worker/demo-work-bank.js';
import {worksPanel} from '../public/works-ui.js';
import {practicePanel} from '../public/practice-ui.js';
const db=new DatabaseSync(':memory:');
db.exec(await readFile('drizzle/0000_journals.sql','utf8'));
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}}}},GIGACHAT_AUTH_KEY:'FAKE_STORED_SECRET'};
const worker=(await import('../dist/server/index.js')).default;
const savedFetch=globalThis.fetch;
globalThis.fetch=()=>{throw Error('Live AI must not run in bank mode');};
const client=(user)=>{let cookie='';return async(path,input,status=200)=>{
 const r=await worker.fetch(new Request('https://school.test/api/'+path,{method:input===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':user,...(cookie?{Cookie:cookie}:{}),...(input===undefined?{}:{'Content-Type':'application/json'})},body:input===undefined?undefined:JSON.stringify(input)}),env);
 const data=await r.json();const c=r.headers.get('set-cookie');if(c)cookie=c.split(';')[0];assert.equal(r.status,status,path+': '+JSON.stringify(data));return data;
};};
const teacher=client('same-demo'),pupil=client('same-demo'),isolated=client('isolated');
const login=(c,role)=>c('login',{login:role,password:'SchoolDemo2026!'});
try{
 await login(teacher,'teacher');await login(pupil,'polina');
 const roles=(await teacher('me')).roles;
 const t=roles.find(r=>r.class_id===1),s=(await pupil('me')).roles[0];
 const workPath='works?scope='+t.id,pupilWorks='works?scope='+s.id,stats='practice?scope='+t.id,pupilPractice='practice?scope='+s.id;
 assert.equal((await teacher('config')).gigaConfigured,false);
 const list=await teacher(workPath);
 assert.equal(list.students.length,10);assert.equal(list.catalog,undefined);
 assert.equal(list.works.filter(w=>w.status==='published').length,8);
 assert.equal(list.works.filter(w=>w.status==='submitted').length,1);
 assert.equal(list.mode,'local');
 for(const item of demoWorkEntries){
   const f=await worker.fetch(new Request('https://school.test/assets/demo-works/'+item.id+'.jpg'),env);
   assert.equal(f.status,200);assert.equal(f.headers.get('content-type'),'image/jpeg');
   const bytes=Buffer.from(await f.arrayBuffer());assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff');
   const source=demoWorkEntries.find(x=>x.id===item.id);
   assert.equal(source.value,5-source.findings.length);
   for(const f of source.findings)assert.ok(f.box[0]+f.box[2]<1&&f.box[1]+f.box[3]<1);
 }
 const markup=worksPanel({data:list,work:null,view:"upload"},t,[{id:1,name:'Алгебра'}],String,roles);
 assert.equal((markup.match(/data-catalog-id=/g)||[]).length,0);
 assert.equal((markup.match(/name="photo_file"/g)||[]).length,1);
 assert.doesNotMatch(markup,/Открыть демо-работу|Выбрать из учебного каталога/);
 const initial=await teacher(stats);assert.equal(initial.reviewedWorks,8);
 assert.equal(initial.errorTopics.reduce((n,x)=>n+x.count,0),11);
 assert.equal(initial.errorTopics.reduce((n,x)=>n+x.fixed,0),2);
 assert.equal(initial.students.length,10);assert.equal(initial.homeworks.filter(h=>h.status==='published').length,1);
 assert.doesNotMatch(practicePanel('diagnosis',initial,[],String),/Тема теста/);
 assert.match(practicePanel('tests',initial,[],String),/Тема теста/);
 assert.equal((await pupil(pupilPractice)).labQuests.filter(q=>!q.demo&&!q.done).length,2);
 const seededPolina=(await pupil(pupilWorks)).works.find(w=>w.catalog_id==='work-01');
 const seededReview=await pupil('works/'+seededPolina.id+'?scope='+s.id);
 assert.equal(seededReview.findings.length,2);
 const task=(await pupil(pupilPractice)).assignments.find(a=>a.sourceWork===seededPolina.id&&a.target==='minus');
 assert.ok(task);
 const pBefore=await pupil(pupilPractice);await pupil(pupilPractice,{action:'lab-answer',mode:'practice',quest:'a-'+task.id,answer:1});
 assert.equal((await pupil(pupilPractice)).balance,pBefore.balance+15);
 assert.equal((await teacher(stats)).errorTopics.reduce((n,x)=>n+x.fixed,0),3);
 // One awaiting review can be checked in front of judges.
 const pending=list.works.find(w=>w.status==='submitted');
 const pendingDetail=await teacher('works/'+pending.id+'?scope='+t.id);
 assert.equal(pendingDetail.catalog_id,'work-09');assert.equal(pendingDetail.findings.length,0);
 await teacher('works/'+pending.id+'/analyze?scope='+t.id,{},503);
 // A real GigaChat-enabled server must send the referenced JPEG even if D1 stores no bytes.
 env.GIGACHAT_ENABLED='true';
 let sentSeedPhoto=false;
 globalThis.fetch=async (url,options)=>{
   const path=new URL(url).pathname;
   if(path.endsWith('/oauth'))return Response.json({access_token:'fake',expires_at:Math.floor(Date.now()/1000)+1800});
   if(path==='/v1/files'){
     assert.equal(Buffer.from(await options.body.get('file').arrayBuffer()).toString('base64'),(await readFile('public/assets/demo-works/work-09.jpg')).toString('base64'));
     sentSeedPhoto=true;return Response.json({id:'simulated-jpeg'});
   }
   if(path==='/v1/chat/completions')return Response.json({choices:[{message:{content:JSON.stringify({findings:[{task:'1',kind:'error',skill:'Минус перед скобками',comment:'Исправь знак',box:null}]})}}]});
   if(path==='/v1/files/simulated-jpeg/delete')return Response.json({deleted:true});
   throw Error('Unexpected mocked path');
 };
 await teacher('works/'+pending.id+'/analyze?scope='+t.id,{},400);
 await teacher('works/'+pending.id+'/analyze?scope='+t.id,{confirmPrivacy:true});
 assert.ok(sentSeedPhoto);assert.equal((await teacher('works/'+pending.id+'?scope='+t.id)).model,'gigachat');
 delete env.GIGACHAT_ENABLED;
 globalThis.fetch=()=>{throw Error('Live AI must not run in bank mode');};
 const manual=demoWorkEntries.find(e=>e.id==='work-09');
 await teacher('works/'+pending.id+'/publish?scope='+t.id,{confirm:true,value:manual.value,findings:manual.findings});
 assert.equal((await teacher(stats)).reviewedWorks,9);
 assert.equal((await teacher(stats)).errorTopics.reduce((n,x)=>n+x.count,0),13);
 // Catalog submission from the student's homework card goes to the teacher.
 const hw=(await pupil(pupilWorks)).assessments.find(a=>a.demo_catalog);
 assert.equal(hw.work_type,'homework');assert.equal(hw.criteria,undefined);
 const approvedJpeg='data:image/jpeg;base64,'+(await readFile('public/assets/demo-works/work-01.jpg')).toString('base64');
 const uploaded=await pupil(pupilWorks,{assessment_id:hw.id,photo:approvedJpeg},201);
 const draftView=await pupil('works/'+uploaded.id+'?scope='+s.id);
 assert.equal(draftView.status,'draft');assert.equal(draftView.findings.length,0);assert.equal(draftView.suggested_value,undefined);
 const checked=await teacher('works/'+uploaded.id+'?scope='+t.id);
 assert.deepEqual(checked.findings,demoWorkEntries[0].findings);assert.equal(checked.key_available,true);assert.equal(checked.suggested_value,3);
 await teacher('works/'+uploaded.id+'/publish?scope='+t.id,{confirm:true,value:3,findings:checked.findings});
 assert.equal((await pupil('works/'+uploaded.id+'?scope='+s.id)).value,3);
 assert.ok((await pupil(pupilPractice)).assignments.some(a=>a.sourceWork===uploaded.id&&a.target==='minus'));
 assert.equal((await teacher(stats)).reviewedWorks,10);
 // A freshly attached original file is matched by its bytes, not its name.
 const jpeg='data:image/jpeg;base64,'+(await readFile('public/assets/demo-works/work-05.jpg')).toString('base64');
 const upload2=await teacher(workPath,{student_id:5,work_type:'control',title:demoWorksheet.title,task:demoWorksheet.task,photo:jpeg},201);
 const recognized=await teacher('works/'+upload2.id+'?scope='+t.id);
 assert.equal(recognized.catalog_id,null);assert.equal(recognized.status,'submitted');assert.equal(recognized.key_available,false);assert.equal(recognized.findings.length,0);
 const unrelated=await teacher(workPath,{student_id:5,work_type:'control',title:'Другая работа',task:'1+1',photo:approvedJpeg},201);
 assert.equal((await teacher('works/'+unrelated.id+'?scope='+t.id)).catalog_id,null);
 const invalidAssessment=await teacher(workPath,{action:'create-assessment',work_type:'homework',title:'Иные условия',task:'1+1'},201);
 await pupil(pupilWorks,{assessment_id:invalidAssessment.assessment_id,catalog_id:'work-10'},400);
 await teacher(workPath,{student_id:5,catalog_id:'work-99'},400);
 await teacher(workPath,{student_id:5,example:true},400);
 await pupil(pupilWorks,{assessment_id:hw.id,photo:approvedJpeg},409);
 assert.equal((await teacher('works/'+uploaded.id+'?scope='+t.id)).status,'published');
 for(const skill of initial.skills){
   const generated=await teacher('homework-generate?scope='+t.id,{topic:skill.title,skill:skill.id,count:5,difficulty:'medium',generator:'bank'});
   assert.equal(generated.questions.length,5);assert.equal(generated.title,skill.title);
 }
 await teacher('homework-generate?scope='+t.id,{topic:'Тест',skill:'minus',count:3,difficulty:'basic',generator:'gigachat'},503);
 // Teachers see current data only in their class, a fresh visitor gets the same fictional baseline.
 const otherClass=roles.find(r=>r.class_id===2);
 assert.equal((await teacher('practice?scope='+otherClass.id)).reviewedWorks,0);
 await login(isolated,'teacher');
 const iso=(await isolated('me')).roles.find(r=>r.class_id===1);
 assert.equal((await isolated('practice?scope='+iso.id)).reviewedWorks,8);
 assert.equal((await teacher(stats)).reviewedWorks,10); // no duplicate seed on repeated reads.
 console.log('OK: legacy JPEG records, one byte-matched upload, no catalog UI, 10 seeded pupils, 8 reviewed works, exact image matching, student upload, teacher confirmation, grade/mission/analytics sync, topic bank, live AI disabled, isolated persistent seed.');
}finally{globalThis.fetch=savedFetch;db.close();}
