import assert from 'node:assert/strict';
import {reviewGrade,reviewEvidence,workPublic,workEndpoint} from '../worker/work-review.js';
const work={task:'1. 2+2\n2. 4+4\n3. 3x+5x-2\n4. 3x+4=19',criteria:'',class_id:1,subject_id:1,student_id:5,id:1,status:'submitted',title:'Проверка',photo:'/9j/AAAA',findings:[],created_at:'2026-12-09T00:00:00Z'};
const findings=[{task:'3',kind:'error',comment:'Неверный знак',skill:'Подобные слагаемые',box:[.1,.2,.3,.2]}];
assert.equal(reviewGrade(work,findings).value,4);
assert.equal(reviewGrade(work,[...findings,...findings]).wrong,1);
assert.equal(reviewGrade(work,[]).value,null);
assert.equal(reviewGrade(work,[{task:'9',kind:'error'}]).value,null);
assert.equal(reviewGrade(work,[...findings,{task:'4',kind:'manual'}]).value,null);
assert.equal(reviewGrade({...work,criteria:'Отметка: 5 − число ошибок'},findings).value,4);
const checks=[{task:'1',actual:'4',expected:'4',status:'correct'},{task:'2',actual:'8',expected:'8',status:'correct'},{task:'3',actual:'8x+2',expected:'8x-2',status:'error'},{task:'4',actual:'5',expected:'5',status:'correct'}];
const raw={checks,findings,suggested_value:4,grade_reason:'3 из 4 верны'};
assert.equal(reviewEvidence(raw,work).advice.value,4);
assert.equal(reviewEvidence(raw,work).checks.length,4);
assert.equal(reviewEvidence({...raw,checks:checks.slice(0,3)},work).advice.value,null);
assert.equal(reviewEvidence({...raw,checks:checks.map(c=>({...c,status:'correct'}))},work).advice.value,null);
assert.equal(reviewEvidence({...raw,checks:checks.map(c=>({...c,actual:c.expected,status:'correct'})),findings:[],suggested_value:5},work).advice.value,5);
assert.equal(reviewEvidence({...raw,findings:[]},work).findings[0].task,'3');
assert.equal(reviewEvidence(findings,work).advice,null);
assert.equal(reviewEvidence({...raw,checks:[]},work).advice.value,null);
assert.equal(reviewEvidence({...raw,checks:checks.map(c=>c.task==='1'?{...c,actual:'9'}:c)},work).advice.value,null);
assert.equal(reviewEvidence({...raw,suggested_value:5},{...work,criteria:'5 − число ошибок'}).advice.value,4);
let saved;
const original=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
 const body=JSON.parse(options.body);assert.equal(body.reviewVersion,2);
 return Response.json({ok:true,data:raw});
};
try{
 const scope={role:'teacher',class_id:1,subject_id:1,subject_name:'Алгебра'};
 await workEndpoint({path:'/api/works/1/analyze',method:'POST',input:{confirmPrivacy:true},scope,user:3,works:[work],students:[{id:5}],save:async item=>{saved=item;},env:{GIGACHAT_AUTH_KEY:'fake',GIGACHAT_RELAY_URL:'https://relay.example.test'},demo:false,check:(ok,_,msg)=>{if(!ok)throw Error(msg);}});
 assert.equal(saved.suggested_value,4);assert.equal(saved.status,'draft');assert.equal(saved.value,undefined);
 assert.ok(!workPublic(saved,{role:'student'}).grade_advice);
 assert.ok(!workPublic({...saved,status:'published',value:3},{role:'student'}).review_checks);
 assert.equal(workPublic({...saved,status:'published',value:3},{role:'student'}).value,3);
 console.log('OK: grade proposal, complete evidence, missing answers, inconsistent evidence, legacy bridge compatibility, student privacy and teacher override.');
}finally{globalThis.fetch=original;}
