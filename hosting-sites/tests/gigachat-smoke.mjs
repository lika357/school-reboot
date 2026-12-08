import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const root=new URL('../',import.meta.url),where=existsSync(new URL('hosting-sites/worker/gigachat.js',root))?'hosting-sites/worker/gigachat.js':'worker/gigachat.js';
const {gigachatReview,gigachatHomework,gigachatCase,gigachatStatus}=await import(new URL(where,root));
const original=globalThis.fetch;
const calls=[];let fail=false,failAnswerUpload=false;
const fake={GIGACHAT_AUTH_KEY:'FAKE_TEST_KEY_NOT_REAL',GIGACHAT_SCOPE:'GIGACHAT_API_PERS',GIGACHAT_MODEL:'GigaChat-2-Max'};
const result=body=>Response.json(body);
globalThis.fetch=async (url,options)=>{
 const request=new URL(url); calls.push({url,options});assert.equal(options.redirect,'manual');
 if(request.pathname.endsWith('/oauth')){
   assert.equal(options.headers.Authorization,'Basic '+fake.GIGACHAT_AUTH_KEY);
   assert.ok(options.headers.RqUID);assert.ok(options.body.get('scope'));
   return result({access_token:'mock-token',expires_at:Math.floor(Date.now()/1000)+1800});
 }
 assert.equal(request.hostname,'api.giga.chat');
 assert.equal(options.headers.Authorization,'Bearer mock-token');
 if(request.pathname==='/v1/models')return result({data:[{id:fake.GIGACHAT_MODEL}]});
 if(request.pathname==='/v1/files'){
   assert.equal(options.body.get('purpose'),'general');assert.ok(options.body.get('file') instanceof Blob);
   const name=options.body.get('file').name;
   if(failAnswerUpload && name==='notebook.jpg')return Response.json({}, {status:503});
   return result({id:name==='task-sheet.jpg'?'mock-task-id':'mock-id'});
 }
 if(['/v1/files/mock-id/delete','/v1/files/mock-task-id/delete'].includes(request.pathname))return result({deleted:true});
 if(request.pathname==='/v1/chat/completions'){
   if(fail)return Response.json({}, {status:503});
   const body=JSON.parse(options.body);assert.equal(body.model,fake.GIGACHAT_MODEL);
   const payload=body.messages[1];
   if(payload.attachments){
     if(body.messages.length===3){
       assert.deepEqual(payload.attachments,['mock-task-id']);
       assert.match(payload.content,/УСЛОВИЙ/);
       assert.deepEqual(body.messages[2].attachments,['mock-id']);
       assert.match(body.messages[2].content,/РЕШЕНИЯ/);
     }else assert.deepEqual(payload.attachments,['mock-id']);
     assert.ok(!JSON.stringify(body).includes('TEST STUDENT'));
     return result({choices:[{message:{content:JSON.stringify({findings:[{kind:'error',comment:'Проверь знак.'}]})}}]});
   }
   if(body.messages[0].content.includes('школьного урока'))return result({choices:[{message:{content:JSON.stringify({title:'Учебный пример',questions:[{question:'2+2',options:['3','4','5'],correct:1}]})}}]});
   return result({choices:[{message:{content:JSON.stringify({title:'История',lines:[],sources:[]})}}]});
 }
 throw Error('Unexpected mocked URL '+request.pathname);
};
try{
 assert.deepEqual(await gigachatStatus({}),{configured:false,reachable:false,modelAvailable:false});
 assert.equal((await gigachatStatus(fake)).modelAvailable,true);
 assert.equal((await gigachatHomework({topic:'Алгебра'},fake)).questions.length,1);
 assert.equal((await gigachatCase({topic:'История'},fake)).title,'История');
 const row={name:'TEST STUDENT',photo:'/9j/AAAA',task:'Реши пример'};
 assert.equal((await gigachatReview(row,fake)).length,1);
 fail=true;await assert.rejects(()=>gigachatReview(row,fake),e=>e.gigachatHint.includes('HTTP 503'));
 assert.equal(calls.filter(c=>c.url.includes('/oauth')).length,1,'OAuth seconds expiry must cache token');
 assert.equal(calls.filter(c=>c.url.endsWith('/delete')).length,2,'Cleanup on successful and failed AI calls');
 fail=false;
 const twoPhotos={...row,task:'',task_photo:'/9j/BBBB'};
 assert.equal((await gigachatReview(twoPhotos,fake)).length,1);
 fail=true;await assert.rejects(()=>gigachatReview(twoPhotos,fake),e=>e.gigachatHint.includes('HTTP 503'));
 fail=false;failAnswerUpload=true;
 await assert.rejects(()=>gigachatReview(twoPhotos,fake),e=>e.gigachatHint.includes('HTTP 503'));
 failAnswerUpload=false;
 assert.equal(calls.filter(c=>c.url.endsWith('/delete')).length,7,'Both attachments are deleted, including partial upload failure');
 await gigachatStatus({...fake,GIGACHAT_SCOPE:'GIGACHAT_API_CORP'});
 assert.equal(calls.filter(c=>c.url.includes('/oauth')).length,2,'Different scope renews token');
 console.log('OK: mocked OAuth, expiry, model check, homework, case, photo upload, cleanup, credential isolation. No live GigaChat request.');
}finally{globalThis.fetch=original;}
