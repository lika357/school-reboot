import {readFile} from 'node:fs/promises';
import {gigachatInvestigation} from './investigation-gigachat.mjs';
import {calculate,validateCase} from '../public/investigation-engine.js';
const cases=JSON.parse(await readFile(new URL('../public/investigation-cases.json',import.meta.url),'utf8')).cases.map(validateCase);
export function createInvestigationAI(env,{limit=20,complete=gigachatInvestigation}={}){
 let used=0,active=false;
 const configured=env.GIGACHAT_ENABLED==='true'&&Boolean(env.GIGACHAT_AUTH_KEY?.trim());
 const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
 return async function handle(request){
  if(request.method==='GET')return reply(200,{configured,remaining:Math.max(0,limit-used)});
  if(request.method!=='POST')return reply(405,{error:'Метод не поддерживается'});
  const origin=request.headers.get('Origin');if(origin!==new URL(request.url).origin)return reply(403,{error:'Только локальный интерфейс'});
  if(!configured)return reply(503,{error:'Запусти локальную версию с параметром -Live.'});
  if(used>=limit)return reply(429,{error:'Лимит диалогов текущего запуска исчерпан.'});
  if(active)return reply(429,{error:'Дождись предыдущего ответа.'});
  let input;try{const raw=await request.text();if(raw.length>15000)return reply(413,{error:'Слишком длинный запрос'});input=JSON.parse(raw);}catch{return reply(400,{error:'Некорректный запрос'});}
  const q=cases.find(x=>x.id===input?.caseId),id=input?.npc;
  if(!q||!['npc_01','npc_02'].includes(id)||typeof input.question!=='string'||!input.question.trim()||input.question.length>600)return reply(400,{error:'Некорректный вопрос или дело'});
  if(/(?:[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+?\d[\s().-]*){10,})/.test(input.question))return reply(400,{error:'Не вводи контакты и личные данные.'});
  const clues=Array.isArray(input.clues)?input.clues.slice(0,3):[];
  const known=Object.values(q.objects).filter(x=>x.clue&&clues.includes(x.clue)).map(x=>({heading:x.heading,body:x.body}));
  const measurements=[];if(Array.isArray(input.measurements))for(const m of input.measurements.slice(-4)){try{if(typeof m.connected!=='boolean')continue;const p={voltage:m.voltage,r1:m.r1,r2:m.r2,connected:m.connected};if(p.voltage!==q.objects.station_01.voltage||p.r1!==q.objects.station_01.r1)continue;measurements.push({...p,...calculate(p)});}catch{}}
  const history=Array.isArray(input.history)?input.history.slice(-6).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string').map(x=>({role:x.role,content:x.content.slice(0,800)})):[];
  const npc=q.objects[id];const context={caseTitle:q.title,skill:q.skill,character:{name:npc.title,role:npc.role,opening:npc.opening,verifiedHints:npc.questions},referenceFacts:[q.objects.board_01.body,q.objects.cabinet_01.body],knownClues:known,measurements,history,question:input.question.trim()};
  if(active)return reply(429,{error:'Дождись предыдущего ответа.'});active=true;used++;
  try{return reply(200,{reply:await complete(context,env),remaining:limit-used,source:'gigachat'});}catch(e){return reply(502,{error:typeof e?.gigachatHint==='string'?e.gigachatHint.slice(0,260):'Не удалось получить ответ от GigaChat.'});}finally{active=false;}
 };
}
