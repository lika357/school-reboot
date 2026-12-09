import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {linearWorksheet,linearEntries} from '../worker/demo-work-bank.js';
import {worksPanel} from '../public/works-ui.js';
import {learnerRoster} from '../public/learner-profile.js';
const db=new DatabaseSync(':memory:');
db.exec(await readFile('drizzle/0000_journals.sql','utf8'));
const env={GIGACHAT_ENABLED:'false',DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}}}}};
const worker=(await import('../dist/server/index.js')).default;
const originalFetch=globalThis.fetch;let calls=0;
globalThis.fetch=async()=>{calls++;throw Error('Network calls forbidden in this test');};
function client(){let cookie='';return async(path,input,status=200)=>{const res=await worker.fetch(new Request('https://school.test/api/'+path,{method:input===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':'offline-bank-test',...(cookie?{Cookie:cookie}:{}),...(input===undefined?{}:{'Content-Type':'application/json'})},body:input===undefined?undefined:JSON.stringify(input)}),env);const data=await res.json();const c=res.headers.get('set-cookie');if(c)cookie=c.split(';')[0];assert.equal(res.status,status,path+': '+JSON.stringify(data));return data;};}
try{
 const teacher=client(),pupil=client();await teacher('login',{login:'teacher',password:'SchoolDemo2026!'});await pupil('login',{login:'polina',password:'SchoolDemo2026!'});
 const t=(await teacher('me')).roles.find(r=>r.class_id===1),p=(await pupil('me')).roles[0],pid=(await pupil('me')).account.id;
 const tw='works?scope='+t.id,pw='works?scope='+p.id, detail=id=>'works/'+id+'?scope='+t.id;
 const create={action:'create-assessment',work_type:'control',student_upload:true,title:'Банк: линейные уравнения',...linearWorksheet};
 const a=(await teacher(tw,create,201)).assessment_id;
 const list=await pupil(pw);assert.equal(list.assessments.find(x=>x.id===a).linear_bank,true);assert.equal(list.assessments.find(x=>x.id===a).criteria,undefined);
 const tList=await teacher(tw), roster=tList.students;
 const html=worksPanel({data:tList,view:'upload',assessmentId:a},t,[{id:1,name:'Алгебра'}],String);
 assert.match(html,/Банк готовых работ/);assert.match(html,/linear_no_errors/);assert.match(html,/Демонстрационный режим/);
 assert.match(learnerRoster([{scope:t,accounts:roster}],String,t.id),/Текущий класс/);
 await pupil(pw,{assessment_id:a,linear_example:'bad-id'},400);
 await pupil(pw,{assessment_id:a,linear_example:'linear_no_errors',photo:'data:image/jpeg;base64,/9j/AAAA'},400);
 const wrong=(await teacher(tw,{...create,title:'Чужие условия',task:'x=7'},201)).assessment_id;
 await pupil(pw,{assessment_id:wrong,linear_example:'linear_one_error'},400);
 const wrongKey=(await teacher(tw,{...create,title:'Чужой ключ',criteria:'Неверный ключ'},201)).assessment_id;
 await pupil(pw,{assessment_id:wrongKey,linear_example:'linear_one_error'},400);
 const upload=await pupil(pw,{assessment_id:a,linear_example:'linear_many_errors'},201);
 await pupil(pw,{assessment_id:a,linear_example:'linear_many_errors'},409);
 assert.equal((await pupil('works/'+upload.id+'?scope='+p.id)).findings.length,0);
 const ids=[upload.id];
 const other=roster.filter(s=>s.id!==pid);
 // Standalone teacher uploads are possible directly, without creating a card.
 for(const [i,entry] of linearEntries.slice(0,2).entries()){
  const id=(await teacher(tw,{student_id:other[i].id,title:'Банк: отдельная работа',task:linearWorksheet.task,linear_example:entry.id},201)).id;ids.push(id);
 }
 await teacher(tw,{student_id:other[0].id,title:'Банк: отдельная работа',task:linearWorksheet.task,linear_example:linearEntries[0].id},409);
 // A configured but exhausted AI quota must not affect the bank.
 env.GIGACHAT_ENABLED='true';env.GIGACHAT_AUTH_KEY='test-placeholder';env.GIGACHAT_DAILY_LIMIT='0';
 for(const [i,id] of ids.entries()){
  const expected=[linearEntries[2],linearEntries[0],linearEntries[1]][i];
  let row=await teacher(detail(id));assert.equal(row.catalog_id,expected.id);assert.equal(row.key_available,true);assert.equal(row.status,'submitted');assert.equal(row.photo,null);
  assert.match(worksPanel({data:tList,work:row,index:0},t,[{id:1,name:'Алгебра'}],String),new RegExp('/assets/linear-demo/'+expected.id+'\\.jpg'));
  await teacher('works/'+id+'/analyze?scope='+t.id,{});
  row=await teacher(detail(id));assert.equal(row.status,'draft');assert.equal(row.model,'catalog');assert.equal(row.suggested_value,expected.value);assert.deepEqual(row.findings,expected.findings);
  for(const finding of row.findings)assert.ok(finding.box.every(v=>v>=0&&v<=1));
  await teacher('works/'+id+'/publish?scope='+t.id,{value:expected.value,findings:row.findings,confirm:true});
  assert.equal((await teacher(detail(id))).value,expected.value);
  await teacher('works/'+id+'/publish?scope='+t.id,{value:5,findings:[],confirm:true},409);
 }
 const final=await pupil('works/'+upload.id+'?scope='+p.id);assert.equal(final.value,2);assert.equal(final.findings.length,3);
 const practice=await pupil('practice?scope='+p.id);assert.ok(practice.assignments.some(a=>a.sourceWork===upload.id&&a.target==='transfer'));
 // A real-photo request stays manual when AI is disabled; no invented marks.
 env.GIGACHAT_ENABLED='false';delete env.GIGACHAT_AUTH_KEY;
 const photo='data:image/jpeg;base64,'+(await readFile('public/assets/linear-demo/linear_no_errors.jpg')).toString('base64');
 const manual=await teacher(tw,{student_id:other[0].id,title:'Другое задание',task:'x=3',photo},201);
 await teacher('works/'+manual.id+'/analyze?scope='+t.id,{confirmPrivacy:true},503);
 assert.equal((await teacher(detail(manual.id))).findings.length,0);assert.equal(calls,0);
 console.log('OK: three exact offline samples, preview, scoped upload, key validation, grade confirmation, duplicate protection, training, zero AI calls.');
} finally {globalThis.fetch=originalFetch;db.close();}
