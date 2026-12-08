import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
const db=new DatabaseSync(':memory:');
db.exec(await readFile('drizzle/0000_journals.sql','utf8'));
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}}}}};
const worker=(await import('../dist/server/index.js')).default;
const base='https://school.test/api/';
const createClient=user=>{let cookie='';return async (path,input,status=200)=>{
 const response=await worker.fetch(new Request(base+path,{method:input===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':user,...(cookie?{Cookie:cookie}:{}),...(input===undefined?{}:{'Content-Type':'application/json'})},body:input===undefined?undefined:JSON.stringify(input)}),env);
 const data=await response.json();const c=response.headers.get('set-cookie');if(c)cookie=c.split(';')[0];
 assert.equal(response.status,status,path+': '+JSON.stringify(data));return data;
};};
const teacher=createClient('visitor-local-ai'),student=createClient('visitor-local-ai');
await teacher('login',{login:'teacher',password:'SchoolDemo2026!'});
const scope=(await teacher('me')).roles.find(r=>r.role==='teacher'&&r.class_id===1).id;
await student('login',{login:'polina',password:'SchoolDemo2026!'});
const studentScope=(await student('me')).roles[0].id;
const {id}=await teacher('works?scope='+scope,{student_id:5,title:'Тест локального разбора',task:'Раскрой скобки',photo:'data:image/jpeg;base64,/9j/AAAA'},201);

await student('works/'+id+'/local-draft?scope='+studentScope,{findings:[]},403);
await teacher('works/'+id+'/local-draft?scope='+scope,{findings:[]},403);
for(const file of ['local-ai.js','local-ai-core.js','local-ai-worker.js']){
 const response=await worker.fetch(new Request('https://school.test/'+file),env);
 assert.equal(response.status,404);
}
const app=await (await worker.fetch(new Request('https://school.test/app.js'),env)).text();
assert.ok(!app.includes('runLocalAI')&&!app.includes('Qwen'));
console.log('OK: retired Qwen assets and endpoint; no browser model download or UI entry.');
