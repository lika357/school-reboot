import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createRelay} from '../tools/giga-relay/server.mjs';
import {gigachatReview,gigachatHomework,gigachatCase,gigachatStatus,gigaRelaySignature} from '../worker/gigachat.js';
assert.equal(await readFile(new URL('../worker/gigachat.js',import.meta.url),'utf8'),await readFile(new URL('../tools/giga-relay/gigachat.js',import.meta.url),'utf8'));
const env={GIGACHAT_AUTH_KEY:'FAKE_KEY_FOR_RELAY_TESTS',GIGACHAT_SCOPE:'GIGACHAT_API_PERS',GIGACHAT_MODEL:'GigaChat-2-Max'};
const original=globalThis.fetch;let called=0;let sent;
const ops={status:async direct=>{assert.equal(direct.GIGACHAT_AUTH_KEY,env.GIGACHAT_AUTH_KEY);assert.ok(!direct.GIGACHAT_RELAY_URL);called++;return {configured:true,reachable:true,modelAvailable:true,model:direct.GIGACHAT_MODEL};},homework:async(p)=>{called++;assert.equal(p.count,1);return {title:'Пример',questions:[{question:'2+2',options:['3','4','5'],correct:1}]};},review:async p=>{called++;assert.ok(!p.student_id&&!p.name);assert.equal(p.photo,'/9j/AAAA');return [{kind:'error',comment:'Проверь знак.'}];},case:async()=>{called++;return {title:'Тема',lines:[]};}};
const server=createRelay(env,{operations:ops});server.listen(0,'127.0.0.1');await once(server,'listening');const local='http://127.0.0.1:'+server.address().port;
const hosted={...env,GIGACHAT_RELAY_URL:'https://test-relay.example'};
globalThis.fetch=(url,options)=>{const u=new URL(url);assert.equal(u.origin,'https://test-relay.example');assert.equal(options.redirect,'manual');assert.ok(!JSON.stringify(options.headers).includes(env.GIGACHAT_AUTH_KEY));assert.ok(!JSON.stringify(options.body).includes(env.GIGACHAT_AUTH_KEY));sent={path:u.pathname,...options};return original(local+u.pathname,options);};
try {
 assert.equal((await gigachatStatus(hosted)).reachable,true);
 assert.equal((await gigachatHomework({topic:'Арифметика',subject:'Математика',group:'5 класс',count:1,difficulty:'basic'},hosted)).questions.length,1);
 assert.equal((await gigachatReview({photo:'/9j/AAAA',student_id:5,name:'SECRET_NAME',task:'Задание'},hosted)).length,1);
 assert.equal((await gigachatCase({topic:'История',group:'7А'},hosted)).title,'Тема');
 assert.equal(called,4);
 const replay=await original(local+sent.path,{method:'POST',headers:sent.headers,body:sent.body});assert.equal(replay.status,401);assert.equal(called,4);
 await assert.rejects(()=>gigachatStatus({...hosted,GIGACHAT_AUTH_KEY:'WRONG_KEY'}),/ключ сервиса не совпадает/);assert.equal(called,4);
 assert.equal((await original(local+'/giga/status',{method:'POST',body:'{}'})).status,401);
 assert.equal((await original(local+'/anything',{method:'POST',body:'{}'})).status,404);
 const ts=String(Date.now()),nonce=crypto.randomUUID(),body='{}',sig=await gigaRelaySignature(env.GIGACHAT_AUTH_KEY,'status',ts,nonce,body);
 assert.equal((await original(local+'/giga/status',{method:'POST',headers:{'X-School-Time':ts,'X-School-Nonce':nonce,'X-School-Signature':sig},body:'{"injected":true}'})).status,401);
 assert.equal(called,4);
 console.log('OK: signed Node bridge, four operations, no credential forwarding, stripping unnecessary student metadata, replay and tampering prevention, rejects unsigned/unknown requests. Simulated GigaChat responses.');
} finally {globalThis.fetch=original;server.closeAllConnections();server.close();}
