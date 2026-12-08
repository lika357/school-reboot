import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const cloud=existsSync(new URL('hosting-sites/build.mjs',root))?new URL('hosting-sites/',root):root;
const db=new DatabaseSync(':memory:');
db.exec(await readFile(new URL('drizzle/0000_journals.sql',cloud),'utf8'));
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}}}}};
const worker=(await import(new URL('dist/server/index.js',cloud).href)).default;
const base='https://school.test/api/';
const createClient=user=>{let cookie='';return async (path,input,status=200)=>{
 const response=await worker.fetch(new Request(base+path,{method:input===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':user,...(cookie?{Cookie:cookie}:{}),...(input===undefined?{}:{'Content-Type':'application/json'})},body:input===undefined?undefined:JSON.stringify(input)}),env);
 const data=await response.json();const c=response.headers.get('set-cookie');if(c)cookie=c.split(';')[0];
 assert.equal(response.status,status,path+': '+JSON.stringify(data));return data;
};};
const teacher=createClient('visitor-1'),student=createClient('visitor-1'),other=createClient('visitor-2');
await teacher('login',{login:'teacher',password:'SchoolDemo2026!'});
const scope=(await teacher('me')).roles.find(r=>r.role==='teacher'&&r.class_id===1).id;
await student('login',{login:'polina',password:'SchoolDemo2026!'});
const studentScope=(await student('me')).roles[0].id;
const work=await teacher('works?scope='+scope,{example:true,student_id:5},201);
const review=await teacher('works/'+work.id+'?scope='+scope);
await teacher('works/'+work.id+'/publish?scope='+scope,{value:5,confirm:true,findings:review.findings});
const practice=await student('practice?scope='+studentScope);assert.equal(practice.assignments[0].target,'minus');
await other('login',{login:'polina',password:'SchoolDemo2026!'});
const otherScope=(await other('me')).roles[0].id;
assert.equal((await other('practice?scope='+otherScope)).assignments.length,0);
const url='https://school.test/school3d.js';
const asset=await worker.fetch(new Request(url,{headers:{'oai-authenticated-user-id':'visitor-1'}}),env);
assert.equal(asset.status,200);assert.ok((await asset.text()).includes('mountSchool3D'));
const vendor=await worker.fetch(new Request('https://school.test/vendor/three.module.min.js',{headers:{'oai-authenticated-user-id':'visitor-1'}}),env);
assert.equal(vendor.status,200);assert.ok((await vendor.text()).length>100000);
console.log('OK: cloud Worker, assignment, isolated demo visitors, 3D assets.');

const endpoint='practice?scope='+studentScope;
await student(endpoint,{action:'pet',pet:'ginger'});
await student(endpoint,{action:'intro'});
await student(endpoint,{action:'room',room:'library'},400);
const lab=await student(endpoint,{action:'room',room:'lab'});
assert.equal(lab.room,'lab');assert.equal(lab.labQuests.length,4);assert.equal(lab.labQuests[0].id,'minus');assert.equal(lab.labQuests[0].assigned,true);
assert.ok(lab.labQuests.every(q=>!Object.hasOwn(q,'correct')));
const wrong=await student(endpoint,{action:'lab-answer',skill:'minus',answer:0});
assert.equal(wrong.balance,lab.balance);assert.equal(wrong.labQuests[0].last.correct,false);
const correct=await student(endpoint,{action:'lab-answer',skill:'minus',answer:1});
assert.equal(correct.balance,lab.balance+15);assert.equal(correct.labQuests[0].done,true);
await student(endpoint,{action:'lab-answer',skill:'minus',answer:1},409);
assert.equal((await student(endpoint)).balance,lab.balance+15);
assert.ok((await other('practice?scope='+otherScope)).labQuests.every(q=>!q.done));
for(const file of ['mascot-gray.glb','mascot-ginger.glb','school-beech.webp','school-parquet.webp']){
 const res=await worker.fetch(new Request('https://school.test/assets/'+file,{headers:{'oai-authenticated-user-id':'visitor-1'}}),env);
 assert.equal(res.status,200);const data=Buffer.from(await res.arrayBuffer());
 if(file.endsWith('.glb')){assert.equal(res.headers.get('content-type'),'model/gltf-binary');assert.equal(data.subarray(0,4).toString(),'glTF');}
 else assert.equal(data.subarray(8,12).toString(),'WEBP');
}
const {GLTFLoader}=await import(new URL('public/vendor/loaders/GLTFLoader.js',cloud).href);
for(const pet of ['gray','ginger']){
 const bytes=await readFile(new URL('public/assets/mascot-'+pet+'.glb',cloud));
 const model=await new Promise((resolve,reject)=>new GLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',resolve,reject));
 for(const name of ['MascotRoot','Head','Torso','ArmL','ArmR','LegL','LegR','EyeL','EyeR','Mouth','Smile','Tail','GearHat','GearGlasses','GearScarf','GearBag','GearSport'])assert.ok(model.scene.getObjectByName(name),pet+': '+name);
}
console.log('OK: laboratory access, correct/incorrect answers, no replay reward, isolated accounts, valid GLB geometry and classroom assets.');
