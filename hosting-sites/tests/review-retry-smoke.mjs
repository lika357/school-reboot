import assert from 'node:assert/strict';
import {workEndpoint} from '../worker/work-review.js';
import {worksPanel} from '../public/works-ui.js';
const row={id:1,class_id:1,subject_id:1,student_id:5,status:'submitted',title:'Проверка',photo:'/9j/AAAA',task:'3x + 5x - 2',findings:[],criteria:'Сверьте итог',work_type:'control',created_at:'2026-12-09T00:00:00Z'};
const scope={role:'teacher',class_id:1,subject_id:1,subject_name:'Алгебра'};
let checks=0,reservations=0,saved=null;
const original=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
  const input=JSON.parse(options.body);checks++;
  assert.match(input.criteria,/Сверьте итог/);
  assert.match(input.criteria,checks===1?/Проверь ВСЕ номера/:/Повторная независимая сверка/);
  return Response.json({ok:true,data:checks===1?[]:[{task:'3',kind:'error',skill:'Подобные слагаемые',comment:'Неверный знак',box:[.1,.2,.3,.2]}]});
};
try{
 await workEndpoint({path:'/api/works/1/analyze',method:'POST',input:{confirmPrivacy:true},scope,user:3,works:[row],students:[{id:5}],save:async item=>{saved=item;},env:{GIGACHAT_AUTH_KEY:'fake',GIGACHAT_RELAY_URL:'https://relay.example.test'},demo:false,check:(ok,_,msg)=>{if(!ok)throw Error(msg);},reserveAI:async()=>{reservations++;}});
 assert.equal(checks,2);assert.equal(reservations,2);assert.equal(saved.findings.length,1);assert.equal(saved.model,'gigachat');
 console.log('OK: empty vision response triggers one independently metered recheck; real returned finding preserved.');
}finally{globalThis.fetch=original;}
