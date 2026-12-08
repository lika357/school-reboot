import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {aiPrompt,normalizeAI,parseAI,mathTopic,reviewRecognizedPhoto} from '../public/local-ai-core.js';
const input={topic:'Линейные уравнения',count:1,subject:'Алгебра'};
assert.match(aiPrompt('homework',input),/Линейные уравнения/);
assert.throws(()=>aiPrompt('homework',{...input,count:10}));
assert.throws(()=>parseAI('not json'));
assert.throws(()=>normalizeAI('homework',{questions:[]},input));
assert.throws(()=>normalizeAI('homework',{questions:[{question:'q',options:['a','a','b'],correct:1}]},input));
const draft=normalizeAI('homework','```json\n{"questions":[{"question":"x+2=5","options":["3","5","7"],"correct":0,"explanation":"5-2=3"}]}\n```',input);
assert.equal(draft.questions[0].correct,0);
// Real model supplies coefficients; arithmetic is computed, not trusted to the model.
const arithmetic={topic:'Вычитание однозначных чисел',subject:'Алгебра',count:3,difficulty:'basic'};
assert.equal(mathTopic(arithmetic),'sub');
assert.equal(mathTopic({...arithmetic,subject:'История'}),null);
assert.equal(mathTopic({...arithmetic,topic:'Сложение дробей'}),null);
assert.equal(mathTopic({...arithmetic,topic:'Нелинейные уравнения'}),null);
assert.match(aiPrompt('homework',arithmetic),/"a"/);
const params={questions:[{a:5,b:3,c:1},{a:9,b:4,c:2},{a:8,b:7,c:1}]};
const verifiedMath=normalizeAI('homework',params,arithmetic);
assert.deepEqual(verifiedMath.questions.map(q=>q.options[q.correct]),['2','5','1']);
assert.throws(()=>normalizeAI('homework',{questions:[{a:20,b:3},{a:9,b:4},{a:8,b:7}]},arithmetic));
assert.throws(()=>normalizeAI('homework',{questions:[{a:5,b:3},{a:5,b:3},{a:8,b:7}]},arithmetic));
const correctedIndex=normalizeAI('homework',{questions:[{question:'Вычисли: 5 − 3 = ?',options:['1','2','3'],correct:2,explanation:'ошибка'}]},{...arithmetic,count:1});
assert.equal(correctedIndex.questions[0].correct,1);
assert.throws(()=>normalizeAI('homework',{questions:[{question:'Вычисли: 5 − 3 = ?',options:['2','2.0','3'],correct:1}]},{...arithmetic,count:1}));
for(const topic of ['Минус перед скобками','Приведение подобных слагаемых','Перенос слагаемых','Линейные уравнения','Сложение','Вычитание','Умножение','Деление']){
  const req={topic,count:1,subject:'Алгебра',difficulty:'basic'};
  for(let a=1;a<=9;a++)for(let b=1;b<=9;b++){
    const generated=normalizeAI('homework',{questions:[{a,b,c:3}]},req);
    const checked=normalizeAI('homework',generated,req);
    assert.equal(checked.questions[0].correct,generated.questions[0].correct,topic+' '+a+' '+b);
  }
}
// Simulated OCR transcript only: no predefined sample identity/answer lookup.
const conditions='1. Раскрой скобки: −(2x − 3)\n2. Найди x: x + 7 = 12\n3. Упрости выражение: 3x + 5x − 2\n4. Реши уравнение: 3x + 4 = 19';
const transcript='1. Раскрой скобки −(2х − 3) Решение: −2х − 3\n2. Найди x: x + 7 = 12 Решение: x = 12 − 7 = 5\n3. Упрости выражение 3x + 5x - 2 Решение: 15x² - 2\n4. Реши уравнение 3x + 4 = 19 Решение: 3x = 15; x = 15';
const ocr=reviewRecognizedPhoto(transcript,{task:conditions,subject:'Алгебра'});
assert.deepEqual(ocr.findings.map(f=>[f.task,f.kind,f.skill_id]),[['1','error','minus'],['3','error','like'],['4','error','linear']]);
assert.ok(reviewRecognizedPhoto(conditions,{task:conditions,subject:'Алгебра'}).findings.every(f=>f.kind==='manual'));
assert.equal(reviewRecognizedPhoto('1. Найди x: x + 3 = 9 Решение: x = 5',{task:'1. Найди x: x + 7 = 12',subject:'Алгебра'}).findings[0].kind,'manual');
// Notebook photo transcripts lack the "Решение:" labels of the old worksheet.
const notebook='1. −(2x − 3) = −2x − 3\n2. x + 7 = 12\nx = 12 − 7 = 5\n3. 3x + 5x − 2 = 8x − 2\n4. 3x + 4 = 19\n3x = 19 − 4 = 15\nx = 15 ÷ 3 = 5';
assert.deepEqual(reviewRecognizedPhoto(notebook,{task:conditions,subject:'Алгебра'}).findings.map(f=>[f.task,f.kind,f.skill_id]),[['1','error','minus']]);
const uncertain=reviewRecognizedPhoto('1. что-то непонятное: -2x - 3',{task:'1. Раскрой скобки: −(2x − 3)',subject:'Алгебра'});
assert.equal(uncertain.findings[0].kind,'manual');
assert.match(uncertain.findings[0].comment,/-2x - 3/);
assert.equal(reviewRecognizedPhoto('1. x + 7 = 120\nx = 4',{task:'1. Найди x: x + 7 = 12',subject:'Алгебра'}).findings[0].kind,'manual');
// OCR may assign the next line to the wrong task. Ambiguity is manual.
assert.ok(reviewRecognizedPhoto('1. −(2x − 3) = −2x + 3\n2x = 5',{task:'1. Раскрой скобки: −(2x − 3)',subject:'Алгебра'}).findings.every(f=>f.kind==='manual'));
assert.ok(reviewRecognizedPhoto('1. x + 7 = 12\nx=5\n9',{task:'1. Найди x: x + 7 = 12',subject:'Алгебра'}).findings.every(f=>f.kind==='manual'));
assert.ok(reviewRecognizedPhoto('1. x + 7 = 12\nx=5;x=4',{task:'1. Найди x: x + 7 = 12',subject:'Алгебра'}).findings.every(f=>f.kind==='manual'));
assert.equal(reviewRecognizedPhoto('1. x + 7 = 12\nx=4',{task:'1. Найди x: x + 7 = 12',subject:'Алгебра'}).findings[0].kind,'error');
assert.ok(reviewRecognizedPhoto('нечитаемый текст',{task:'',subject:'Алгебра'}).findings.every(f=>f.kind==='manual'));

const result=normalizeAI('review',{findings:[{task:'1',kind:'error',skill:'Минус перед скобками',skill_id:'minus',comment:'Сверь знаки',box:[0,0,1,1]}]},input);
assert.equal(result.findings[0].box,null);
assert.equal(normalizeAI('review',{findings:[]},input).findings[0].kind,'manual');
assert.equal(normalizeAI('review',result,{subject:'История'}).findings[0].skill_id,null);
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
const path='works/'+id+'/local-draft?scope=';
await student(path+studentScope,result,403);
await teacher(path+scope,{findings:[]},400);
await teacher(path+scope,result);
const checked=await teacher('works/'+id+'?scope='+scope);
assert.equal(checked.model,'local-qwen');assert.equal(checked.status,'draft');assert.equal(checked.findings[0].skill_id,'minus');
assert.deepEqual((await student('works/'+id+'?scope='+studentScope)).findings,[]);
await teacher('works/'+id+'/publish?scope='+scope,{value:4,confirm:true,findings:checked.findings});
assert.ok((await student('practice?scope='+studentScope)).assignments.some(a=>a.sourceWork===id&&a.target==='minus'));
await teacher(path+scope,result,409);
const saved=await teacher('practice?scope='+scope,{action:'homework-save',...draft});
const hw=saved.homeworks.find(h=>h.title===draft.title&&h.status==='draft');
assert.ok(hw);
await teacher('practice?scope='+scope,{action:'homework-publish',id:hw.id,...draft,student:'all'},400);
await teacher('practice?scope='+scope,{action:'homework-publish',confirm:true,id:hw.id,...draft,student:'all'});
assert.ok((await student('practice?scope='+studentScope)).homeworks.some(h=>h.id===hw.id));
for(const file of ['local-ai.js','local-ai-core.js','local-ai-worker.js']){
 const response=await worker.fetch(new Request('https://school.test/'+file,{headers:{'oai-authenticated-user-id':'visitor-local-ai'}}),env);
 assert.equal(response.status,200);
 if(file==='local-ai-worker.js')assert.match(response.headers.get('content-security-policy'),/huggingface.co/);
}
console.log('OK: local AI response contracts, role restrictions, draft validation, publication, tasks, assets/CSP. Simulated model output; no live inference.');
