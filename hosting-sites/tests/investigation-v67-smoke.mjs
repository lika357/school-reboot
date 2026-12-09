import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {slots,validateCase,calculate,startCase,collect,record,evidenceReady,prove,assess} from '../public/investigation-engine.js';
const {cases}=JSON.parse(await readFile(new URL('../public/investigation-cases.json',import.meta.url),'utf8'));
assert.equal(cases.length,2);
for(const q of cases){
 validateCase(q);assert.deepEqual(Object.keys(q.objects),slots);const s=startCase(q);
 assert.equal(assess(s,q,[3,2,5]),false);assert.equal(prove(s,q,0),false);
 for(const id of slots.slice(0,3))collect(s,q,id);collect(s,q,'cabinet_01');assert.equal(s.clues.length,3);
 s.talked.push('npc_01','npc_02');const p={voltage:6,r1:3,r2:6,connected:true};
 assert.deepEqual(record(s,p),{i1:2,i2:1,total:3});record(s,p);assert.equal(s.measurements.length,1);
 assert.equal(evidenceReady(s,q),false);record(s,q.id==='equal-current'?{...p,r2:12}:{...p,connected:false});assert.equal(evidenceReady(s,q),true);
 assert.equal(prove(s,q,1),false);assert.equal(prove(s,q,0),true);assert.equal(assess(s,q,[0,0,0]),false);assert.equal(s.complete,false);
 assert.equal(assess(s,q,Object.values(calculate(q.assessment))),true);assert.equal(s.complete,true);assert.equal(assess(s,q,Object.values(calculate(q.assessment))),false);
 const bad=structuredClone(q);bad.objects.station_01.template='not_implemented';assert.throws(()=>validateCase(bad));bad.objects.station_01.template='parallel_circuit';bad.objects.station_01.r1=0;assert.throws(()=>validateCase(bad));
}
assert.throws(()=>calculate({voltage:6,r1:0,r2:6}));assert.throws(()=>collect(startCase(cases[0]),cases[0],'artifact_01'));
const worker=(await import('../dist/server/index.js')).default;for(const path of ['/investigation','/investigation.html','/investigation.js','/investigation-engine.js','/investigation-world.js','/investigation.css','/investigation-cases.json','/assets/investigation-fallback.webp']){const res=await worker.fetch(new Request('https://school.test'+path),{});assert.equal(res.status,200,path);assert.ok((await res.arrayBuffer()).byteLength>50,path);}
console.log('OK: both data-driven investigations, mandatory evidence, valid measurements, independent numeric assessment, repeated rewards rejected, invalid config rejected, all static routes available.');
