import {createServer} from 'node:http';
import {timingSafeEqual,X509Certificate} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gigachatReview,gigachatHomework,gigachatCase,gigachatStatus,gigaRelaySignature} from './gigachat.js';

const limit=1_600_000;
const isText=(v,max)=>typeof v==='string'&&v.length<=max;
const photo=v=>typeof v==='string'&&v.length<=720000&&v.startsWith('/9j/')&&/^[A-Za-z0-9+/]+={0,2}$/.test(v);
const cleanReview=p=>photo(p.photo)&&(p.task_photo===null||p.task_photo===undefined||photo(p.task_photo))&&isText(p.task,1200)&&isText(p.criteria,1600);
const cleanHomework=p=>isText(p.topic,3000)&&p.topic.trim()&&isText(p.group,120)&&isText(p.subject,120)&&Number.isInteger(p.count)&&p.count>=1&&p.count<=10&&['basic','medium','advanced'].includes(p.difficulty);
const cleanCase=p=>isText(p.topic,120)&&p.topic.trim()&&isText(p.group,120);
const cleanStatus=p=>Object.keys(p).length===0;

export function createRelay(env,{operations={status:gigachatStatus,homework:gigachatHomework,review:gigachatReview,case:gigachatCase},now=Date.now,maxPerDay=70}={}){
  const directEnv={GIGACHAT_AUTH_KEY:env.GIGACHAT_AUTH_KEY?.trim(),GIGACHAT_SCOPE:env.GIGACHAT_SCOPE||'GIGACHAT_API_PERS',GIGACHAT_MODEL:env.GIGACHAT_MODEL||'GigaChat-2-Max'};
  if(!directEnv.GIGACHAT_AUTH_KEY)throw Error('Missing GIGACHAT_AUTH_KEY');
  const used=new Map();let active=0,spent=0,day='';
  return createServer(async(req,res)=>{
    const reply=(status,data)=>{if(res.destroyed||res.headersSent)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
    try {
      const op=/^\/giga\/(status|homework|review|case)$/.exec(req.url||'')?.[1];
      if(!op||req.method!=='POST')return reply(404,{ok:false,error:'Not found'});
      const ts=req.headers['x-school-time'],nonce=req.headers['x-school-nonce'],sig=req.headers['x-school-signature'];
      if(typeof ts!=='string'||!/^\d{13}$/.test(ts)||Math.abs(now()-Number(ts))>90000||typeof nonce!=='string'||!/^[a-f0-9-]{36}$/.test(nonce)||typeof sig!=='string'||!/^[0-9a-f]{64}$/.test(sig))return reply(401,{ok:false,error:'Unauthorized'});
      if(Number(req.headers['content-length']||0)>limit)return reply(413,{ok:false,error:'Too large'});
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>limit){reply(413,{ok:false,error:'Too large'});return;}chunks.push(chunk);}
      const body=Buffer.concat(chunks).toString('utf8');
      const expected=await gigaRelaySignature(directEnv.GIGACHAT_AUTH_KEY,op,ts,nonce,body);
      if(!timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(sig,'hex')))return reply(401,{ok:false,error:'Unauthorized'});
      for(const [id,expiry] of used)if(expiry<now())used.delete(id);
      if(used.has(nonce))return reply(401,{ok:false,error:'Replay rejected'});
      if(used.size>=1000)return reply(429,{ok:false,error:'GigaChat · слишком много запросов.'});
      used.set(nonce,now()+180000);
      let p;try{p=JSON.parse(body);}catch{return reply(400,{ok:false,error:'Invalid JSON'});}
      const validate={status:cleanStatus,homework:cleanHomework,review:cleanReview,case:cleanCase}[op];
      if(!p||typeof p!=='object'||Array.isArray(p)||!validate(p))return reply(400,{ok:false,error:'Invalid request'});
      const today=new Date(now()).toISOString().slice(0,10);if(day!==today){day=today;spent=0;}
      if(active>=2||spent>=maxPerDay)return reply(429,{ok:false,error:'GigaChat · лимит запросов сервиса исчерпан.'});
      active++;spent++;
      try{const data=op==='status'?await operations.status(directEnv):await operations[op](p,directEnv);reply(200,{ok:true,data});}
      catch(error){reply(502,{ok:false,error:typeof error.gigachatHint==='string'?error.gigachatHint:'GigaChat · не удалось выполнить запрос.'});}
      finally{active--;}
    }catch{reply(500,{ok:false,error:'GigaChat · ошибка сервиса.'});}
  });
}

async function main(){
  if(process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error('TLS verification is disabled. Remove NODE_TLS_REJECT_UNAUTHORIZED.');
  const cert=new URL('./russian_trusted_root_ca.crt',import.meta.url);
  const root=new X509Certificate(readFileSync(cert));
  if(root.fingerprint256!=='D2:6D:2D:02:31:B7:C3:9F:92:CC:73:85:12:BA:54:10:35:19:E4:40:5D:68:B5:BD:70:3E:97:88:CA:8E:CF:31')throw Error('Certificate fingerprint mismatch.');
  if(!process.env.NODE_EXTRA_CA_CERTS)throw Error('Set NODE_EXTRA_CA_CERTS before launching Node.');
  const env={GIGACHAT_AUTH_KEY:process.env.GIGACHAT_AUTH_KEY?.trim(),GIGACHAT_SCOPE:process.env.GIGACHAT_SCOPE||'GIGACHAT_API_PERS',GIGACHAT_MODEL:process.env.GIGACHAT_MODEL||'GigaChat-2-Max'};
  const status=await gigachatStatus(env);
  if(!status.reachable||!status.modelAvailable)throw Error('GigaChat: key or model unavailable.');
  const sample=await gigachatHomework({topic:'Сложение однозначных чисел',subject:'Математика',group:'5 класс',count:1,difficulty:'basic'},env);
  if(!Array.isArray(sample?.questions)||sample.questions.length!==1||!sample.questions[0]?.question||sample.questions[0]?.options?.length!==3||!Number.isInteger(sample.questions[0]?.correct)||sample.questions[0].correct<0||sample.questions[0].correct>2)throw Error('GigaChat returned an invalid generated task.');
  console.log('GIGACHAT_OK: OAuth, model availability and a real generated task.');
  if(process.argv.includes('--check'))return;
  const port=Number(process.env.SCHOOL_RELAY_PORT||4199);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port.');
  const server=createRelay(env);server.requestTimeout=120000;server.headersTimeout=10000;
  server.on('error',e=>{console.error('Relay startup failed: '+(e.code||'unknown'));process.exitCode=1;});
  server.listen(port,'127.0.0.1',()=>console.log('RELAY_READY http://127.0.0.1:'+port));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){main().catch(e=>{console.error(e.gigachatHint||e.message);process.exitCode=1;});}
