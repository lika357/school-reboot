import {demoWorksheet} from '../worker/demo-work-bank.js';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const uploadFixture={student_id:5,work_type:'control',title:'Раскрытие скобок',task:demoWorksheet.task,photo:'data:image/jpeg;base64,'+(await readFile(new URL('../public/assets/demo-works/work-01.jpg',import.meta.url))).toString('base64')};
const db=new DatabaseSync(':memory:');
db.exec(await readFile(new URL('drizzle/0000_journals.sql',root),'utf8'));
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}}}},GIGACHAT_ENABLED:'true',GIGACHAT_AUTH_KEY:'FAKE_KEY_FOR_TESTS',GIGACHAT_DAILY_LIMIT:'3',GIGACHAT_VISITOR_LIMIT:'2'};
const worker=(await import(new URL('dist/server/index.js',root))).default;
let actual=0;
const original=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
 const path=new URL(url).pathname;
 if(path.endsWith('/oauth')) return Response.json({access_token:'fake-test-token',expires_at:Math.floor(Date.now()/1000)+1800});
 if(path==='/v1/models'){actual++;return Response.json({data:[{id:'GigaChat-2-Max'}]});}
 if(path==='/v1/chat/completions'){actual++;return Response.json({choices:[{message:{content:JSON.stringify({title:'Числа',questions:[{question:'2+2',options:['3','4','5'],correct:1,explanation:'Сложи.'}]})}}]});}
 throw Error('Unexpected mocked endpoint');
};
async function visitor(id){
 let cookie='';
 const req=async (path,input,status=200)=>{
  const response=await worker.fetch(new Request('https://school.test/api/'+path,{method:input===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':id,...(cookie?{Cookie:cookie}:{}),...(input===undefined?{}:{'Content-Type':'application/json'})},body:input===undefined?undefined:JSON.stringify(input)}),env);
  const c=response.headers.get('set-cookie');if(c)cookie=c.split(';')[0];
  const result=await response.json();assert.equal(response.status,status,JSON.stringify(result));return result;
 };
 await req('login',{login:'teacher',password:'SchoolDemo2026!'});
 const scope=(await req('me')).roles.find(r=>r.role==='teacher'&&r.class_id===1).id;
 return {status:(code=200)=>req('ai-status?scope='+scope,{},code),generate:(code=200)=>req('homework-generate?scope='+scope,{topic:'Сложение',count:1,difficulty:'basic',generator:'gigachat'},code),req,scope};
}
try{
 const a=await visitor('a'),b=await visitor('b'),c=await visitor('c');
 assert.equal((await a.status()).reachable,true);
 assert.equal((await a.generate()).questions.length,1);
 await a.status(429);assert.equal(actual,2);
 await b.status();assert.equal(actual,3);
 await c.status(429);assert.equal(actual,3);
 const w=await a.req('works?scope='+a.scope,uploadFixture,201);
 await a.req('works/'+w.id+'/analyze?scope='+a.scope,{});
 assert.equal(actual,3);
 delete env.GIGACHAT_AUTH_KEY;
 assert.equal((await c.status()).configured,false);
 assert.equal(actual,3);
 console.log('OK: cloud AI quotas per visitor and globally, no real calls, existing demo tasks work after quota exhaustion.');
} finally {globalThis.fetch=original;db.close();}
