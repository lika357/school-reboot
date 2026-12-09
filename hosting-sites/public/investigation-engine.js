// v67: deterministic, data-driven investigation. No API credentials, no grades.
export const slots=['cabinet_01','board_01','archive_01','station_01','npc_01','npc_02','artifact_01'];
const text=(v)=>typeof v==='string'&&v.trim().length>0&&v.length<=2000;
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const circuitOK=o=>o&&number(o.voltage,1,24)&&number(o.r1,1,30)&&number(o.r2,1,30);
export function validateCase(q){
 if(!q||!text(q.id)||!text(q.number)||!text(q.title)||!text(q.skill)||!text(q.premise)||!q.objects||Object.keys(q.objects).length!==slots.length||!slots.every(s=>text(q.objects[s]?.title)))throw Error('Некорректная структура дела');
 const o=q.objects;for(const s of slots.slice(0,3))if(!['circuit','law','log'].includes(o[s].clue)||!text(o[s].heading)||!text(o[s].body))throw Error('Некорректная улика');
 if(new Set(slots.slice(0,3).map(s=>o[s].clue)).size!==3||!Array.isArray(q.requiredClues)||!q.requiredClues.length||!q.requiredClues.every(x=>['circuit','law','log'].includes(x)))throw Error('Некорректные требования');
 if(o.station_01.template!=='parallel_circuit'||!circuitOK(o.station_01)||!['r2','disconnect'].includes(o.station_01.change)||!circuitOK(q.assessment)||!text(q.assessment.question))throw Error('Неподдерживаемая установка');
 for(const s of ['npc_01','npc_02'])if(!text(o[s].role)||!text(o[s].opening)||!Array.isArray(o[s].questions)||!o[s].questions.length||o[s].questions.length>6||!o[s].questions.every(x=>text(x.q)&&text(x.a)))throw Error('Некорректный диалог');
 if(!text(o.artifact_01.name)||!text(q.proof?.question)||!text(q.proof.feedback)||!Array.isArray(q.proof.options)||q.proof.options.length<2||q.proof.options.length>5||!q.proof.options.every(text)||!Number.isInteger(q.proof.correct)||q.proof.correct<0||q.proof.correct>=q.proof.options.length)throw Error('Некорректная проверка');
 return q;
}
export function calculate({voltage,r1,r2,connected=true}){if(!circuitOK({voltage,r1,r2}))throw Error('Параметры вне диапазона');const i1=voltage/r1,i2=connected?voltage/r2:0;return {i1,i2,total:i1+i2};}
export function startCase(q){validateCase(q);return {caseId:q.id,clues:[],measurements:[],talked:[],proof:false,complete:false,attempts:0};}
export function collect(state,q,slot){const item=q.objects[slot];if(!slots.slice(0,3).includes(slot)||!item?.clue)throw Error('Нет улики');if(!state.clues.includes(item.clue))state.clues.push(item.clue);}
export function record(state,params){const result=calculate(params);const measurement={...params,...result};if(!state.measurements.some(x=>x.voltage===params.voltage&&x.r1===params.r1&&x.r2===params.r2&&x.connected===params.connected)&&state.measurements.length<40)state.measurements.push(measurement);return result;}
export function evidenceReady(state,q){const kind=q.objects.station_01.change;const m=state.measurements;return q.requiredClues.every(c=>state.clues.includes(c))&&m.some(a=>m.some(b=>a.voltage===b.voltage&&a.r1===b.r1&&(kind==='r2'?a.connected===true&&b.connected===true&&a.r2!==b.r2:a.r2===b.r2&&a.connected!==b.connected)))&&state.talked.includes('npc_01')&&state.talked.includes('npc_02');}
export function prove(state,q,choice){if(!evidenceReady(state,q))return false;if(choice===q.proof.correct)state.proof=true;return state.proof;}
export function assess(state,q,answers){if(!state.proof||state.complete)return false;state.attempts++;const expected=Object.values(calculate(q.assessment));const ok=Array.isArray(answers)&&answers.length===3&&answers.every((a,i)=>typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-expected[i])<.005);if(ok)state.complete=true;return ok;}
// A board answer is checked by the engine, not by the dialogue model.
export function proveBoard(state,q,answer){
 if(!evidenceReady(state,q)||typeof answer!=='string')return false;
 let v=answer.toLowerCase().replace(/\s+/g,'').replace(/[₁]/g,'1').replace(/[₂]/g,'2').replace(/и/g,'i').replace(/общее|общий|общ\.?|total/g,'total').replace(/÷|:/g,'/').replace(/×|·/g,'*').replace(/＝/g,'=');
 const ok=q.id==='equal-current'?['i=u/r','u/r','i=r^-1*u','i=ur^-1','u=r*i','u=i*r'].includes(v):['i=i1+i2','i=i2+i1','itotal=i1+i2','itotal=i2+i1','i1+i2','i2+i1','iобщ=i1+i2'].includes(v);
 if(ok)state.proof=true;return ok;
}
