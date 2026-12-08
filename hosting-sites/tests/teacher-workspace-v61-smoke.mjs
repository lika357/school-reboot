import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {practicePanel} from '../public/practice-ui.js';
import {worksPanel} from '../public/works-ui.js';
const db=new DatabaseSync(':memory:');
db.exec(await readFile('drizzle/0000_journals.sql','utf8'));
const code='fake-test-owner-code-with-32-chars';
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}}}},GIGACHAT_ENABLED:'true',GIGACHAT_AUTH_KEY:'FAKE_KEY_FOR_TESTS',GIGACHAT_DAILY_LIMIT:'4',GIGACHAT_VISITOR_LIMIT:'2',GIGACHAT_PUBLIC_LIMIT:'1',GIGACHAT_OWNER_LIMIT:'3',GIGACHAT_OWNER_CODE_HASH:createHash('sha256').update(code).digest('hex')};
const worker=(await import('../dist/server/index.js')).default;
const mock=globalThis.fetch;let actual=0;
globalThis.fetch=async (url,options)=>{
 const path=new URL(url).pathname;
 if(path.endsWith('/oauth')) return Response.json({access_token:'fake-test-token',expires_at:Math.floor(Date.now()/1000)+1800});
 if(path==='/v1/models'){actual++;return Response.json({data:[{id:'GigaChat-2-Max'}]});}
 throw Error('Unexpected mocked endpoint');
};
function client(id){let cookie='';return async(path,input,status=200,secret='')=>{
 const r=await worker.fetch(new Request('https://school.test/api/'+path,{method:input===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':id,...(cookie?{Cookie:cookie}:{}),...(input===undefined?{}:{'Content-Type':'application/json'}),...(secret?{'X-School-AI-Code':secret}:{})},body:input===undefined?undefined:JSON.stringify(input)}),env);
 const data=await r.json();const c=r.headers.get('set-cookie');if(c)cookie=c.split(';')[0];assert.equal(r.status,status,path+': '+JSON.stringify(data));return data;
};}
try{
 const teacher=client('same'),student=client('same'),other=client('other');
 for(const [c,login] of [[teacher,'teacher'],[student,'polina'],[other,'teacher']])await c('login',{login,password:'SchoolDemo2026!'});
 const roles=(await teacher('me')).roles,t=roles.find(r=>r.role==='teacher'&&r.class_id===1),s=(await student('me')).roles[0],o=(await other('me')).roles.find(r=>r.role==='teacher'&&r.class_id===1);
 const ws='works?scope='+t.id,sw='works?scope='+s.id,tp='practice?scope='+t.id;
 assert.equal((await teacher('ai-access?scope='+t.id,{},200,code)).owner,true);
 await teacher('ai-access?scope='+t.id,{},403,'invalid-code');
 await student('ai-access?scope='+s.id,{},403,code);
 await teacher('ai-status?scope='+t.id,{});
 await other('ai-status?scope='+o.id,{},429);
 assert.equal(actual,1);
 for(let i=3;i>0;i--){assert.equal((await teacher('ai-access?scope='+t.id,{},200,code)).remaining,i);await teacher('ai-status?scope='+t.id,{},200,code);}
 await teacher('ai-status?scope='+t.id,{},429,code);assert.equal(actual,4);
 const a=await teacher(ws,{action:'create-assessment',work_type:'homework',title:'Тренировка дробей',task:'Умножь дроби'},201);
 const id=a.assessment_id;
 await teacher(ws,{action:'close-assessment',assessment_id:id});
 assert.ok((await teacher(ws)).assessments.find(a=>a.id===id).closed_at);
 assert.ok(!(await student(sw)).assessments.some(a=>a.id===id));
 await student(sw,{assessment_id:id,photo:'data:image/jpeg;base64,/9j/AAAA'},409);
 await teacher(ws,{action:'reopen-assessment',assessment_id:id});
 assert.ok((await student(sw)).assessments.some(a=>a.id===id));
 assert.ok(worksPanel({data:await teacher(ws),work:null,view:'cards'},t,[{id:1,name:'Алгебра'}],String,roles).includes('Архив'));
 const data=await teacher(tp);
 const create=practicePanel('tests',data,[],String,{testView:'create'});
 assert.match(create,/value="gigachat"/);assert.match(create,/<option selected>10<\/option>/);
 assert.doesNotMatch(practicePanel('diagnosis',data,[],String),/Тема теста/);
 console.log('OK: private owner quota reserved from public use, wrong code and student access denied, hard total cap, archive/reopen, independent test and review tabs.');
}finally{globalThis.fetch=mock;db.close();}
