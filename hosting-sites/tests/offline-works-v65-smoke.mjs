import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {linearWorksheet,linearWorkEntries} from '../worker/demo-work-bank.js';
import {worksPanel} from '../public/works-ui.js';
import {learnerRoster} from '../public/learner-profile.js';
const db=new DatabaseSync(':memory:');db.exec(await readFile('drizzle/0000_journals.sql','utf8'));
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}}}}};
const worker=(await import('../dist/server/index.js')).default;
const saved=globalThis.fetch;globalThis.fetch=()=>{throw Error('Offline bank must never call AI');};
const client=()=>{let cookie='';return async(path,input,status=200)=>{const r=await worker.fetch(new Request('https://school.test/api/'+path,{method:input===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':'offline-works',...(cookie?{Cookie:cookie}:{}),...(input===undefined?{}:{'Content-Type':'application/json'})},body:input===undefined?undefined:JSON.stringify(input)}),env);const data=await r.json();if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];assert.equal(r.status,status,path+': '+JSON.stringify(data));return data;};};
try{
 const t=client(),p=client(),s=client();for(const [c,login] of [[t,'teacher'],[p,'polina'],[s,'student']])await c('login',{login,password:'SchoolDemo2026!'});
 const roles=(await t('me')).roles,teacher=roles.find(r=>r.class_id===1),teacher2=roles.find(r=>r.class_id===2),pupil=(await p('me')).roles[0],pupil2=(await s('me')).roles[0],pupilId=(await p('me')).account.id;
 const tw='works?scope='+teacher.id,pw='works?scope='+pupil.id;
 const groups=await Promise.all([teacher,teacher2].map(r=>t('overview?scope='+r.id)));
 const roster=learnerRoster(groups,String,teacher.id);assert.equal((roster.match(/class-roster"/g)||[]).length,2);assert.match(roster,/data-pupil-profile/);assert.match(roster,/data-profile-scope/);
 const markup=worksPanel({data:await t(tw),work:null,view:'upload'},teacher,groups[0].subjects,String,roles);assert.match(markup,/Банк готовых работ/);assert.match(markup,/data-linear-preview/);assert.match(markup,/name="linear_example"\s*>/);
 assert.equal((await t('config')).gigaConfigured,false);
 const photo=async id=>'data:image/jpeg;base64,'+(await readFile('public/assets/linear-demo/'+id+'.jpg')).toString('base64');
 const create=await t(tw,{action:'create-assessment',work_type:'homework',title:'Демо v65',task:linearWorksheet.task,criteria:linearWorksheet.criteria,destination_scopes:[teacher.id,teacher2.id]},201);
 const id=create.created[0];assert.ok(id);
 const card=(await p(pw)).assessments.find(a=>a.id===id);assert.ok(card);
 const studentMarkup=worksPanel({data:await p(pw),assessmentId:id,work:null},pupil,groups[0].subjects,String);assert.match(studentMarkup,/name="linear_example"\s*>/);
 for(const [i,e] of linearWorkEntries.entries()){
  const who=i===0?p:i===1?s:t;const scope=i===0?pupil.id:i===1?pupil2.id:teacher.id;
  const input={photo:await photo(e.id),...(i<2?{assessment_id:id}:{student_id:pupilId,work_type:'control',title:linearWorksheet.title,task:linearWorksheet.task})};
  const uploaded=await who('works?scope='+scope,input,201);assert.equal(uploaded.status,'draft');
  const detail=await t('works/'+uploaded.id+'?scope='+teacher.id);assert.equal(detail.catalog_id,e.id);assert.equal(detail.model,'catalog');assert.equal(detail.key_available,true);assert.equal(detail.suggested_value,e.value);assert.deepEqual(detail.findings,e.findings);
  const review=worksPanel({data:await t(tw),work:detail,index:0},teacher,groups[0].subjects,String,roles);assert.match(review,new RegExp('/assets/linear-demo/'+e.id+'\\.jpg'));assert.match(review,/Сверить по ключу/);assert.doesNotMatch(review,/data-review-mode="gigachat"/);
  await t('works/'+uploaded.id+'/analyze?scope='+teacher.id,{});
  if(i===0){await p(pw,input,409);assert.equal((await p('works/'+uploaded.id+'?scope='+pupil.id)).findings.length,0);}
  if(i===1){await t('works/'+uploaded.id+'/return?scope='+teacher.id,{reason:'Исправить скобки'});const corrected=await s('works?scope='+pupil2.id,{assessment_id:id,photo:await photo('linear_no_errors')},201);assert.equal(corrected.id,uploaded.id);const ver=await t('works/'+uploaded.id+'?scope='+teacher.id);assert.equal(ver.versions[0].catalog_id,e.id);assert.equal(ver.suggested_value,5);}
  else await t('works/'+uploaded.id+'/publish?scope='+teacher.id,{confirm:true,value:e.value,findings:e.findings});
 }
 const different=await t(tw,{student_id:pupilId,work_type:'control',title:'Не тот вариант',task:'x=7',photo:await photo('linear_many_errors')},201);assert.equal(different.status,'submitted');assert.equal((await t('works/'+different.id+'?scope='+teacher.id)).key_available,false);
 // No real call; verify optional live button and privacy guard on a known sample.
 const sample=await t(tw,{student_id:pupilId,work_type:'control',title:linearWorksheet.title,task:linearWorksheet.task,photo:await photo('linear_one_error')},201);
 env.GIGACHAT_ENABLED='true';env.GIGACHAT_AUTH_KEY='MOCK_ONLY';
 const detail=await t('works/'+sample.id+'?scope='+teacher.id);assert.match(worksPanel({data:await t(tw),work:detail,index:0},teacher,groups[0].subjects,String,roles),/data-review-mode="gigachat"/);
 await t('works/'+sample.id+'/analyze?scope='+teacher.id,{mode:'gigachat'},400);
 await t('works/'+sample.id+'/analyze?scope='+teacher.id,{mode:'catalog'});assert.equal((await t('works/'+sample.id+'?scope='+teacher.id)).model,'catalog');
 console.log('OK: v65 combined roster, all three exact JPEGs, grades 5/4/2, teacher and student uploads, offline key, privacy, return/resubmit, no AI calls, unrelated task stays manual.');
}finally{globalThis.fetch=saved;db.close();}
