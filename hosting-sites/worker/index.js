import { gigachatHomework,gigachatCase,gigachatStatus } from './gigachat.js';
import {emptyPractice,practiceEndpoint,assignWorkSkills,bankHomework,normalizeGeneratedHomework,normalizeGeneratedCase,publishHomeworkAcrossClasses} from './practice.js';
import { workEndpoint,classErrorTopics,assessmentType, studentCanSubmit } from './work-review.js';
import { seedLearningScenario, seedLearningProfiles } from './demo-scenario.js';
import { learnerProgress } from './learner-progress.js';
import { assets } from './assets.js';
import { gradebookView, gradeDetails, sampleGrades, staffInsights } from './gradebook.js';

const roles = {director:'Директор',deputy:'Завуч',homeroom:'Классный руководитель',teacher:'Учитель',student:'Ученик'};
const cookieName = '__Host-school_demo_v40';
const guestCookieName = '__Host-school_guest_v40';
const demoRoomCookieName = '__Host-school_room_v41';
const cookieFlags = '; Secure; HttpOnly; SameSite=None; Partitioned; Path=/; Max-Age=';
const json = (body,status=200,headers={}) => Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
const valid = (value,status,message) => {
  if (!value) throw Object.assign(new Error(message),{status});
};
const text = (value) => typeof value === 'string' ? value.trim() : '';
const name = (value) => {
  const clean=text(value);
  valid(clean.length>=2 && clean.length<=100,400,'Введите название или имя от 2 до 100 символов');
  return clean;
};
const next = (rows) => Math.max(0,...rows.map(row=>row.id))+1;
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
const encoder = new TextEncoder();
const hex = (bytes) => Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const digest = async (value) => hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
async function passwordHash(password,salt=token()){
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  const hash=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256);
  return salt+':'+hex(hash);
}
function exampleEmail(value) {
  const s=text(value).toLowerCase();
  valid(/^[\w.+-]{1,60}@(example\.(com|org|net)|[a-z0-9-]+\.test)$/.test(s),400,'На учебном сайте используйте вымышленный адрес, например pupil@example.com');
  return s;
}
function seed() {
  const names=['Директор школы','Ирина Волкова','Олег Морозов','Саша Крылов','Полина Соколова','Максим Лебедев'];
  const logins=['director','deputy','teacher','student','polina','maxim'];
  const people=names.map((name,i)=>({id:i+1,name,login:logins[i],demo:true}));
  return {
    classes:[{id:1,name:'7А'},{id:2,name:'7Б'},{id:3,name:'8А'}],
    subjects:[{id:1,name:'Алгебра'},{id:2,name:'Русский язык'},{id:3,name:'История'}],
    accounts:people,
    assignments:[
      [1,'director'],[2,'deputy'],[2,'homeroom',1],[2,'teacher',1,2],[3,'teacher',1,1],
      [3,'teacher',2,1],[4,'student',1],[5,'student',1],[6,'student',2]
    ].map(([account_id,role,class_id=null,subject_id=null],i)=>({id:i+1,account_id,role,class_id,subject_id})),
    sessions:[],requests:[],invitations:[]
  };
}
async function load(db,userId) {
  let row=await db.prepare('SELECT revision,document FROM demo_journals WHERE user_id=?').bind(userId).first();
  if (!row) {
    await db.prepare('INSERT OR IGNORE INTO demo_journals VALUES (?,0,?)').bind(userId,JSON.stringify(seed())).run();
    row=await db.prepare('SELECT revision,document FROM demo_journals WHERE user_id=?').bind(userId).first();
  }
  const data=JSON.parse(row.document);
  if (!data.grades) {
    data.grades=sampleGrades.filter(([student,group,subject,,, ,teacher])=>
      data.assignments.some(row=>row.account_id===student&&row.role==='student'&&row.class_id===group) &&
      data.assignments.some(row=>row.account_id===teacher&&row.role==='teacher'&&row.class_id===group&&row.subject_id===subject))
      .map(([student_id,class_id,subject_id,value,title,date,teacher_id],index)=>
        ({id:index+1,student_id,class_id,subject_id,value,title,date,teacher_id}));
  }
  const scenarioChanged=seedLearningScenario(data),profilesChanged=seedLearningProfiles(data);
  if(scenarioChanged||profilesChanged){
    const migrated=await db.prepare('UPDATE demo_journals SET document=?,revision=revision+1 WHERE user_id=? AND revision=?')
      .bind(JSON.stringify(data),userId,row.revision).run();
    if(migrated.meta.changes!==1)return load(db,userId);
    return {revision:row.revision+1,data};
  }
  return {revision:row.revision,data};
}
async function save(db,userId,record) {
  const result=await db.prepare('UPDATE demo_journals SET document=?,revision=revision+1 WHERE user_id=? AND revision=?')
    .bind(JSON.stringify(record.data),userId,record.revision).run();
  valid(result.meta.changes===1,409,'Данные уже изменились. Обновите страницу и повторите.');
}
function accountRoles(data,id) {
  return data.assignments.filter(row=>row.account_id===id).map(row=>({...row,
    class_name:data.classes.find(item=>item.id===row.class_id)?.name,
    subject_name:data.subjects.find(item=>item.id===row.subject_id)?.name
  }));
}
function assignment(data,input) {
  const role=input.role;
  valid(Object.hasOwn(roles,role),400,'Выберите роль');
  const class_id=['teacher','student','homeroom'].includes(role)?Number(input.class_id):null;
  const subject_id=role==='teacher'?Number(input.subject_id):null;
  if (class_id!==null) valid(data.classes.some(row=>row.id===class_id),400,'Выберите класс');
  if (subject_id!==null) valid(data.subjects.some(row=>row.id===subject_id),400,'Выберите предмет');
  return {role,class_id,subject_id};
}
function giveRole(data,account_id,proposed) {
  const duplicate=data.assignments.some(row=>row.account_id===account_id && row.role===proposed.role &&
    (proposed.role==='student'||(row.class_id===proposed.class_id&&row.subject_id===proposed.subject_id)));
  valid(!duplicate,409,'Такое назначение уже есть');
  data.assignments.push({id:next(data.assignments),account_id,...proposed});
}
function readCookie(request,name,pattern=/^[a-f0-9]{64}$/){
  return request.headers.get('Cookie')?.split(';').map(value=>value.trim()).find(value=>value.startsWith(name+'='))?.split('=')[1]?.match(pattern)?.[0];
}
function cookie(request){return readCookie(request,cookieName);}
function guestCookie(request){return readCookie(request,guestCookieName);}
function roomCookie(request){return readCookie(request,demoRoomCookieName,/^[a-f0-9]{32}$/);}
async function roomKey(code){return 'shared-demo:'+await digest(code);}
async function findDemoRoom(env,code){
  if(!code||!/^[a-f0-9]{32}$/.test(code))return null;
  const key=await roomKey(code);
  const row=await env.DB.prepare('SELECT revision FROM demo_journals WHERE user_id=?').bind(key).first();
  return row?key:null;
}
async function demoRoomAction(request,env){
  const origin=request.headers.get('Origin');
  valid(!origin||origin===new URL(request.url).origin,403,'Недопустимый источник запроса');
  valid(request.method==='POST',405,'Действие недоступно');
  valid(Number(request.headers.get('Content-Length'))<=1024,413,'Запрос слишком большой');
  const body=await request.text();valid(body.length<=1024,413,'Запрос слишком большой');
  let input;
  try{input=JSON.parse(body);}catch{valid(false,400,'Некорректный запрос');}
  const action=input?.action;
  if(action==='leave'){
    const response=json({ok:true});
    response.headers.append('Set-Cookie',demoRoomCookieName+'='+cookieFlags+'0');
    response.headers.append('Set-Cookie',cookieName+'='+cookieFlags+'0');
    return response;
  }
  let code;
  if(action==='create'){
    code=token().slice(0,32);
    await load(env.DB,await roomKey(code));
  } else if(action==='join'){
    code=text(input.code).toLowerCase();
    valid(await findDemoRoom(env,code),404,'Ссылка на демошколу не найдена. Проверьте код.');
  } else valid(false,400,'Выберите действие');
  const response=json({ok:true,code});
  response.headers.append('Set-Cookie',demoRoomCookieName+'='+code+cookieFlags+'604800');
  if(roomCookie(request)!==code)response.headers.append('Set-Cookie',cookieName+'='+cookieFlags+'0');
  return response;
}
function scopeView(data,person,scope) {
  const wide=['director','deputy'].includes(scope.role);
  const roster=data.assignments.filter(row=>row.role==='student'&&row.class_id===scope.class_id).map(row=>row.account_id);
  return {
    classes:data.classes.filter(row=>wide||row.id===scope.class_id),
    subjects:data.subjects.filter(row=>scope.role!=='teacher'||row.id===scope.subject_id),
    accounts:data.accounts.filter(row=>wide||(scope.role==='student'?row.id===person.id:roster.includes(row.id)))
      .map(row=>({id:row.id,name:row.name,login:wide||['student','teacher','homeroom'].includes(scope.role)?row.login:undefined,
        assignments:accountRoles(data,row.id).filter(role=>wide||scope.role==='student'||role.role==='student')})),
    scope
  };
}
function link(url,key,value){const result=new URL('/',url);result.searchParams.set(key,value);return result.href;}
async function issue(data,requestUrl,name,email,role){
  valid(!data.accounts.some(row=>row.login===email),409,'Аккаунт уже существует');
  const raw=token();
  data.invitations=data.invitations.filter(row=>row.email!==email&&row.expires>Date.now());
  data.invitations.push({token:await digest(raw),name,email,role,expires:Date.now()+172800000});
  return {sent:false,link:link(requestUrl,'invite',raw)};
}
async function maybeToken(rows,raw,message) {
  valid(typeof raw==='string' && /^[a-f0-9]{64}$/.test(raw),404,message);
  const hash=await digest(raw);
  const row=rows.find(item=>item.token===hash&&item.expires>Date.now());
  valid(row,404,message);
  return row;
}
// Bound the cost of the public, signed-in demo before any live AI operation.
function aiDailyLimit(value, fallback, maximum) {
  const count = Number(value);
  return value == null || value === '' || !Number.isInteger(count) || count < 0
    ? fallback : Math.min(count, maximum);
}
async function quotaBuckets(env,userId,request){
  const day=new Date().toISOString().slice(0,10),prefix='__giga_quota__:'+day+':';
  const overall=aiDailyLimit(env.GIGACHAT_DAILY_LIMIT,40,1000);
  const individual=aiDailyLimit(env.GIGACHAT_VISITOR_LIMIT,12,overall);
  const configured=/^[a-f0-9]{64}$/.test(env.GIGACHAT_OWNER_CODE_HASH||'');
  const presented=request?.headers.get('X-School-AI-Code')||'';
  const owner=Boolean(configured&&presented.length>=20&&presented.length<=128&&await digest(presented)===env.GIGACHAT_OWNER_CODE_HASH);
  const ownerLimit=aiDailyLimit(env.GIGACHAT_OWNER_LIMIT,50,overall);
  const publicLimit=aiDailyLimit(env.GIGACHAT_PUBLIC_LIMIT,20,overall);
  const buckets=owner?[[prefix+'owner',ownerLimit,'Личный дневной лимит ИИ исчерпан.']]:[
    [prefix+await digest(userId),individual,'Ваш дневной лимит GigaChat исчерпан. Доступны банк и ручные задания.'],
    ...(configured?[[prefix+'public',publicLimit,'Общий лимит для посетителей исчерпан. Личный резерв владельца сохранён.']]:[])
  ];
  buckets.push([prefix+'all',overall,'Общий дневной лимит GigaChat исчерпан. Доступны ручные задания.']);
  return {owner,configured,buckets};
}
async function quotaStatus(env,userId,request){
  const {owner,configured,buckets}=await quotaBuckets(env,userId,request);
  const remaining=await Promise.all(buckets.map(async([id,limit])=>Math.max(0,limit-Number((await env.DB.prepare('SELECT revision FROM demo_journals WHERE user_id=?').bind(id).first())?.revision||0))));
  return {owner,configured,remaining:Math.min(...remaining),limit:Math.min(...buckets.map(b=>b[1]))};
}
async function reserveAiOperation(env,userId,request) {
  if(!env.GIGACHAT_AUTH_KEY?.trim())return;
  const {buckets}=await quotaBuckets(env,userId,request);
  for(const [id,limit,message] of buckets){
    const row=await env.DB.prepare('SELECT revision FROM demo_journals WHERE user_id=?').bind(id).first();
    valid(limit>0&&Number(row?.revision||0)<limit,429,message);
  }
  for(const [id,limit,message] of buckets){
    await env.DB.prepare('INSERT OR IGNORE INTO demo_journals VALUES (?,0,?)').bind(id,'{}').run();
    const update=await env.DB.prepare('UPDATE demo_journals SET revision=revision+1 WHERE user_id=? AND revision<?').bind(id,limit).run();
    valid(update.meta.changes===1,429,message);
  }
}
const aiEnabled=env=>env.GIGACHAT_ENABLED==='true'&&Boolean(env.GIGACHAT_AUTH_KEY?.trim());
async function api(request, env, userId, guest=false, demoRoom=null) {
  const url=new URL(request.url);
  const method=request.method;
  const path=url.pathname;
  if(method==='GET'&&path==='/api/config')return json({demo:true,smtp:false,hostedDemo:true,guestDemo:guest,demoRoom,gigaConfigured:aiEnabled(env),roleNames:roles});
  const record=await load(env.DB,userId);
  const data=record.data;
  const commit=async (result,status=200,headers={})=>{
    await save(env.DB,userId,record);
    return json(result,status,headers);
  };
  let input;
  if(method==='POST'){
    valid(!request.headers.get('Origin')||request.headers.get('Origin')===url.origin,403,'Недопустимый источник запроса');
    const limit=path==='/api/works'?720000:32768;
    valid(Number(request.headers.get('Content-Length'))<=limit,413,'Запрос слишком большой');
    let body;
    try{body=await request.text();valid(body.length<=limit,413,'Запрос слишком большой');input=JSON.parse(body||'{}');}
    catch(error){if(error.status)throw error;valid(false,400,'Некорректный запрос');}
    valid(input&&typeof input==='object'&&!Array.isArray(input),400,'Некорректный запрос');
  }
  if(method==='POST'&&path==='/api/login'){
    const account=data.accounts.find(row=>row.login===text(input.login).toLowerCase());
    valid(typeof input.password==='string'&&input.password.length<=256,400,'Некорректный пароль');
    valid(account&&(account.demo?input.password==='SchoolDemo2026!':
      await passwordHash(input.password,account.password.split(':')[0])===account.password),401,'Неверный логин или пароль');
    const raw=token();
    const previous=cookie(request);
    const previousHash=previous?await digest(previous):null;
    data.sessions=data.sessions.filter(row=>row.expires>Date.now()&&row.token!==previousHash);
    data.sessions.push({token:await digest(raw),account:account.id,expires:Date.now()+86400000});
    return commit({ok:true},200,{'Set-Cookie':cookieName+'='+raw+cookieFlags+'86400'});
  }
  if(method==='POST'&&path==='/api/register'){
    const email=exampleEmail(input.email);
    const applicant=name(input.name);
    const existing=data.requests.find(row=>row.email===email);
    if(data.accounts.some(row=>row.login===email)||(existing&&existing.status!=='unverified'))return json({ok:true},201);
    const raw=token();
    const row=existing||{id:next(data.requests),email};
    Object.assign(row,{name:applicant,status:'unverified',token:await digest(raw),expires:Date.now()+86400000});
    if(!existing)data.requests.push(row);
    return commit({ok:true,link:link(url,'confirm',raw)},201);
  }
  if(method==='POST'&&path==='/api/confirm-email'){
    const row=await maybeToken(data.requests.filter(row=>row.status==='unverified'),input.token,'Ссылка истекла или уже использована');
    row.status='pending';delete row.token;delete row.expires;
    return commit({ok:true});
  }
  if(path==='/api/invitation'&&method==='GET'){
    const row=await maybeToken(data.invitations,url.searchParams.get('token'),'Ссылка истекла или уже использована');
    return json({name:row.name,email:row.email,role:row.role.role});
  }
  if(path==='/api/activate'&&method==='POST'){
    const row=await maybeToken(data.invitations,input.token,'Ссылка истекла или уже использована');
    valid(typeof input.password==='string'&&input.password.length>=12&&input.password.length<=256,400,'Пароль должен содержать от 12 до 256 символов');
    valid(!data.accounts.some(account=>account.login===row.email),409,'Аккаунт уже существует');
    const id=next(data.accounts);
    data.accounts.push({id,name:row.name,login:row.email,password:await passwordHash(input.password)});
    giveRole(data,id,row.role);
    data.invitations=data.invitations.filter(item=>item!==row);
    return commit({ok:true},201);
  }
  const raw=cookie(request);
  const hash=raw?await digest(raw):null;
  const session=data.sessions.find(row=>row.token===hash&&row.expires>Date.now());
  const person=data.accounts.find(row=>row.id===session?.account);
  valid(person,401,'Войдите в аккаунт');
  if(path==='/api/logout'&&method==='POST'){
    data.sessions=data.sessions.filter(row=>row!==session);
    return commit({ok:true},200,{'Set-Cookie':cookieName+'='+cookieFlags+'0'});
  }
  const ownRoles=accountRoles(data,person.id);
  if(path==='/api/me'&&method==='GET'){
    return json({account:{id:person.id,name:person.name,login:person.login,school:'Учебная школа'},roles:ownRoles,roleNames:roles});
  }
  const scope=ownRoles.find(row=>row.id===Number(url.searchParams.get('scope')));
  valid(scope,403,'У этого аккаунта нет доступа к выбранной роли');
  if (/^\/api\/works(?:\/\d+(?:\/(?:analyze|publish|local-draft|return))?)?$/.test(path) && ['GET','POST'].includes(method)) {
    const works = data.works ||= [];
    const assessments = data.assessments ||= [];
    const usedMedia=()=>works.reduce((size,row)=>size+(row.photo?.length||0)+(row.task_photo?.length||0)+(row.versions||[]).reduce((n,v)=>n+(v.photo?.length||0),0),0)+assessments.reduce((size,row)=>size+(row.task_photo?.length||0),0);
    const multiCreate=method==='POST'&&path==='/api/works'&&input.action==='create-assessment'&&Array.isArray(input.destination_scopes);
    if(multiCreate){
      valid(scope.role==='teacher',403,'Карточки работ создаёт учитель');
      const ids=[...new Set(input.destination_scopes.map(Number))];
      valid(ids.length>0&&ids.length<=20,400,'Выберите классы');
      const targets=ids.map(id=>ownRoles.find(r=>r.id===id&&r.role==='teacher'&&r.subject_id===scope.subject_id));
      valid(targets.every(Boolean),403,'Нет доступа к одному из классов или предметов');
      const created=[],existing=[],destinations=[];
      for(const destination of targets){
        await workEndpoint({path,method,input,scope:destination,user:person.id,works,students:[],assessments,saveAssessment:async item=>{
          const duplicate=assessments.find(a=>a.class_id===item.class_id&&a.subject_id===item.subject_id&&a.work_type===item.work_type&&studentCanSubmit(a)===studentCanSubmit(item)&&a.title===item.title&&a.task===item.task&&a.criteria===item.criteria&&a.task_photo===item.task_photo);
          if(duplicate){existing.push(duplicate.id);destinations.push({scope:destination.id,id:duplicate.id,created:false});return duplicate.id;}
          valid(assessments.length<40&&usedMedia()+(item.task_photo?.length||0)<=700000,413,'Хранилище заполнено');
          item.id=next(assessments);assessments.push(item);created.push(item.id);destinations.push({scope:destination.id,id:item.id,created:true});return item.id;
        },env,demo:true,check:valid});
      }
      return commit({assessment_id:destinations.find(d=>d.scope===scope.id)?.id??destinations[0].id,created,existing,destinations},created.length?201:200);
    }
    const saveAssessment=async (item,prev)=>{
      valid((prev||assessments.length<40)&&usedMedia()-(prev?.task_photo?.length||0)+(item.task_photo?.length||0)<=700000,413,'Хранилище фотографий заполнено');
      if(prev){
        assessments[assessments.indexOf(prev)]=item;
        if(prev.task!==item.task||prev.task_photo!==item.task_photo||prev.criteria!==item.criteria){
          for(const w of works.filter(w=>w.assessment_id===prev.id&&w.status==='draft')){
            Object.assign(w,{status:'submitted',findings:[],model:null,suggested_value:null,grade_advice:null,review_checks:[]});
          }
        }
      }
      else {const same=assessments.find(a=>a.class_id===item.class_id&&a.subject_id===item.subject_id&&a.work_type===item.work_type&&studentCanSubmit(a)===studentCanSubmit(item)&&a.title===item.title&&a.task===item.task&&a.criteria===item.criteria&&a.task_photo===item.task_photo);if(same)return same.id;item.id=next(assessments);assessments.push(item);}
      await save(env.DB,userId,record);return item.id;
    };
    const students=data.assignments.filter(row=>row.role==='student' && row.class_id===scope.class_id &&
      (scope.role==='teacher'||row.account_id===person.id)).map(row=>({
        id:row.account_id,name:data.accounts.find(account=>account.id===row.account_id).name
      }));
    if(method==='POST' && path==='/api/works' && scope.role==='student') {
      valid(!['create-assessment','update-assessment','close-assessment','reopen-assessment'].includes(input.action),403,'Карточки работ создаёт учитель');
      const chosen=assessments.find(a=>a.id===Number(input.assessment_id)&&a.class_id===scope.class_id);
      valid(studentCanSubmit(chosen)&&(!input.work_type||input.work_type===assessmentType(chosen)),403,'Выберите работу, доступную для самостоятельной сдачи');
      valid(data.assignments.some(row=>row.role==='teacher' && row.class_id===scope.class_id &&
        row.subject_id===(chosen?.subject_id||Number(input.subject_id))),400,'По этому предмету пока нет учителя в вашем классе');
    }
    const saveWork = async (item, prev) => {
      if (!prev) {
        valid(works.filter(w=>!w.catalog_id).length<30 && works.length<60 && usedMedia()+(item.photo?.length||0)+(item.task_photo?.length||0)<=700000,
          413,'Хранилище фотографий заполнено. Не удалось сохранить новую работу.');
        item.id=next(works);
        works.push(item);
      } else {
        const mediaSize=w=>(w.photo?.length||0)+(w.task_photo?.length||0)+(w.versions||[]).reduce((n,v)=>n+(v.photo?.length||0),0);
        valid(usedMedia()-mediaSize(prev)+mediaSize(item)<=700000,413,'Хранилище фотографий заполнено');
        works[works.indexOf(prev)]=item;
        if (item.status==='published') {
          assignWorkSkills(data.practice||=emptyPractice(),item,scope.subject_name);
          data.grades.push({id:next(data.grades),student_id:item.student_id,class_id:item.class_id,subject_id:item.subject_id,
            teacher_id:person.id,value:item.value,title:item.title,date:item.created_at.slice(0,10)});
        }
      }
      await save(env.DB,userId,record);
      return item.id;
    };
    const result = await workEndpoint({path,method,input,scope,user:person.id,works,students,assessments,practiceAssignments:data.practice?.assigned||[],saveAssessment,save:saveWork,env,demo:true,aiEnabled:aiEnabled(env),catalogAssets:assets,linearSubjectId:data.subjects.find(s=>s.name==='Алгебра')?.id,check:valid,reserveAI:()=>reserveAiOperation(env,userId,request)});
    return json(result.data,result.status||200);
  }
  if(path==='/api/case-generate'&&method==='POST'){
    valid(scope.role==='teacher',403,'Генерация доступна учителю');
    valid(aiEnabled(env),503,'GigaChat пока выключен. Используйте готовые задания.');
    valid(typeof input.topic==='string'&&input.topic.trim()&&input.topic.length<=120,400,'Введите тему');
    await reserveAiOperation(env,userId,request);
    try{return json(normalizeGeneratedCase(await gigachatCase({topic:input.topic,group:scope.class_name},env),valid));}
    catch(error){if(error.status)throw error;valid(false,502,error.gigachatHint||'Не удалось создать черновик');}
  }
  if(path==='/api/homework-generate'&&method==='POST'){
    valid(scope.role==='teacher',403,'Генерация доступна учителю');
    const count=Number(input.count);
    valid(Number.isInteger(count)&&count>=1&&count<=10&&typeof input.topic==='string'&&input.topic.trim()&&input.topic.length<=3000&&['basic','medium','advanced'].includes(input.difficulty),400,'Заполните параметры задания');
    if(input.generator!=='gigachat'){valid(input.generator==='bank',400,'Выберите GigaChat или готовый банк');return json(bankHomework(input,scope,valid));}
    valid(aiEnabled(env),503,'GigaChat пока выключен. Используйте готовые задания.');
    await reserveAiOperation(env,userId,request);
    try{
      const draft=await gigachatHomework({topic:input.topic,subject:scope.subject_name,group:scope.class_name,count,difficulty:input.difficulty},env);
      return json(normalizeGeneratedHomework(draft,count,valid));
    }catch(error){if(error.status)throw error;valid(false,502,error.gigachatHint||'Не удалось создать черновик');}
  }
  if(path==='/api/practice'&&['GET','POST'].includes(method)) {
    const available=data.subjects.find(row=>row.name==='Алгебра'&&data.assignments.some(a=>a.role==='teacher'&&a.class_id===scope.class_id&&a.subject_id===row.id))?.id;
    const students=scope.role==='teacher'?scopeView(data,person,scope).accounts:[];
    if(method==='POST'&&input.action==='reset'&&input.confirm===true){
      valid(scope.role==='student'&&person.demo&&['student','polina'].includes(person.login),403,'Полный сброс доступен только демонстрационному ученику');
      data.works=(data.works||[]).filter(w=>w.student_id!==person.id);
      data.grades=data.grades.filter(g=>g.student_id!==person.id);
    }
    let delivery;
    const multiTest=method==='POST'&&input.action==='homework-publish'&&Array.isArray(input.destination_scopes);
    if(multiTest){
      valid(scope.role==='teacher',403,'Недоступно');
      const ids=[...new Set(input.destination_scopes.map(Number))];
      valid(ids.length>0&&ids.length<=20&&ids.includes(scope.id),400,'Выберите классы');
      const targetRoles=ids.map(id=>ownRoles.find(r=>r.id===id&&r.role==='teacher'&&r.subject_id===scope.subject_id));
      valid(targetRoles.every(Boolean),403,'Нет доступа к классу или предмету');
      delivery=publishHomeworkAcrossClasses(data.practice||=emptyPractice(),input,scope,targetRoles.map(r=>({scope:r,students:scopeView(data,person,r).accounts})),valid);
    }
    const result=practiceEndpoint({input:multiTest?undefined:input,scope,user:person.id,students,doc:data.practice||=emptyPractice(),check:valid,available,subjectName:scope.subject_name,works:data.works||[],demoStudent:person.demo&&['student','polina'].includes(person.login)?person.login:null});
    if(delivery)result.delivery=delivery;
    if(scope.role==='teacher'){
      result.gigaConfigured=aiEnabled(env);
      result.className=scope.class_name;
      result.reviewedWorks=(data.works||[]).filter(w=>w.class_id===scope.class_id&&w.subject_id===scope.subject_id&&w.status==='published').length;
      result.errorTopics=classErrorTopics((data.works||[]).filter(w=>w.class_id===scope.class_id&&w.subject_id===scope.subject_id),data.practice?.assigned||[]);
    }
    return method==='POST'?commit(result):json(result);
  }
  if(path==='/api/learner-progress'&&method==='GET')return json(learnerProgress(data,person,scope,url.searchParams.get('student'),valid));
  if(path==='/api/overview'&&method==='GET')return json(scopeView(data,person,scope));
  if(path==='/api/ai-access'&&method==='POST'){
    valid(['director','deputy','teacher'].includes(scope.role),403,'Настройки ИИ доступны сотрудникам');
    const status=await quotaStatus(env,userId,request);
    if(request.headers.get('X-School-AI-Code'))valid(status.owner,403,'Код личного доступа неверен');
    return json(status);
  }
  if(path==='/api/ai-status'&&method==='POST'){
    valid(['director','deputy','teacher'].includes(scope.role),403,'Проверка подключения доступна сотрудникам');
    if(!aiEnabled(env))return json({configured:false,reachable:false,modelAvailable:false});
    await reserveAiOperation(env,userId,request);
    try{return json(await gigachatStatus(env));}catch(error){valid(false,502,error.gigachatHint||'Не удалось проверить подключение');}
  }
  if(path==='/api/insights'&&method==='GET'){
    valid(scope.role!=='student',403,'Аналитика доступна сотрудникам');
    const students=data.assignments.filter(row=>row.role==='student').map(row=>({id:row.account_id,class_id:row.class_id}));
    return json(staffInsights({...data,students},person.id,scope,data.practice,data.works||[]));
  }
  if(path==='/api/grades'&&method==='GET'){
    const students=data.assignments.filter(row=>row.role==='student').map(row=>({
      id:row.account_id,class_id:row.class_id,name:data.accounts.find(account=>account.id===row.account_id).name
    }));
    return json(gradebookView({...data,students},person.id,scope));
  }
  if(path==='/api/grades'&&method==='POST'){
    valid(scope.role==='teacher',403,'Оценки выставляет учитель по своему назначению');
    const grade=gradeDetails(input);
    valid(!grade.error,400,grade.error);
    const student_id=Number(input.student_id);
    valid(data.assignments.some(row=>row.account_id===student_id&&row.role==='student'&&row.class_id===scope.class_id),
      400,'Ученик не входит в этот класс');
    if(input.grade_id){
      const current=data.grades.find(row=>row.id===Number(input.grade_id)&&row.class_id===scope.class_id&&
        row.subject_id===scope.subject_id&&row.student_id===student_id&&row.teacher_id===person.id);
      valid(current,404,'Эта оценка недоступна для изменения');
      Object.assign(current,grade);
      return commit({ok:true});
    }
    data.grades.push({id:next(data.grades),student_id,class_id:scope.class_id,subject_id:scope.subject_id,teacher_id:person.id,...grade});
    return commit({ok:true},201);
  }
  if(path==='/api/registrations'){
    valid(scope.role==='director',403,'Заявки доступны директору');
    if(method==='GET')return json(data.requests.filter(row=>row.status!=='unverified').map(({id,name,email,status})=>({id,name,email,status})));
    if(method==='POST'){
      const row=data.requests.find(row=>row.id===Number(input.request_id));
      valid(row?.status==='pending',409,'Заявка уже рассмотрена или почта не подтверждена');
      if(input.decision==='reject'){row.status='rejected';return commit({ok:true});}
      valid(input.decision==='approve',400,'Выберите решение');
      const result=await issue(data,url,row.name,row.email,assignment(data,input));
      row.status='approved';
      return commit(result);
    }
  }
  if(method==='POST'&&path==='/api/students'){
    valid(['teacher','homeroom'].includes(scope.role)&&scope.class_id,403,'Учеников добавляет учитель своего класса');
    const label=name(input.name);
    const roster=data.assignments.filter(row=>row.role==='student'&&row.class_id===scope.class_id);
    valid(roster.length<60,400,'В демоверсии класс ограничен 60 учениками');
    valid(!roster.some(row=>data.accounts.find(a=>a.id===row.account_id)?.name.toLocaleLowerCase('ru-RU')===label.toLocaleLowerCase('ru-RU')),409,'Ученик с таким именем уже есть в этом классе');
    const id=next(data.accounts),login='pupil-'+id+'-'+token().slice(0,6)+'@example.com',password=token().slice(0,16);
    data.accounts.push({id,name:label,login,password:await passwordHash(password)});
    giveRole(data,id,{role:'student',class_id:scope.class_id,subject_id:null});
    return commit({id,name:label,login,password,class_name:scope.class_name},201);
  }
  if(method==='POST'&&['/api/classes','/api/subjects'].includes(path)){
    valid(['director','deputy'].includes(scope.role),403,'Недостаточно прав');
    const rows=path==='/api/classes'?data.classes:data.subjects;
    const label=name(input.name);
    valid(!rows.some(row=>row.name.toLowerCase()===label.toLowerCase()),409,'Такая запись уже существует');
    rows.push({id:next(rows),name:label});
    return commit({ok:true},201);
  }
  if(method==='POST'&&['/api/invitations','/api/assignments'].includes(path)){
    valid(scope.role==='director',403,'Недостаточно прав');
    const proposed=assignment(data,input);
    if(path==='/api/invitations')return commit(await issue(data,url,name(input.name),exampleEmail(input.email),proposed),201);
    const id=Number(input.account_id);
    valid(data.accounts.some(row=>row.id===id),404,'Аккаунт не найден');
    giveRole(data,id,proposed);
    return commit({ok:true},201);
  }
  return json({error:'Действие не найдено'},404);
}
export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    const authenticatedId=request.headers.get('oai-authenticated-user-id');
    // Only this public, fictional demo uses a private per-browser guest namespace.
    // The guest identifier cannot identify or access a signed-in visitor's records.
    const guest=!authenticatedId;
    if(path.startsWith('/api/')){
      try{
        if(path==='/api/demo-room')return await demoRoomAction(request,env);
        const code=roomCookie(request),sharedKey=await findDemoRoom(env,code);
        if(path==='/api/config'&&request.method==='GET')return await api(request,env,authenticatedId,guest,sharedKey?code:null);
        if(sharedKey)return await api(request,env,sharedKey,guest,code);
        let rawGuest=guest?guestCookie(request):null,newGuest=false;
        if(guest&&!rawGuest){
          if(request.method!=='POST'||!['/api/login','/api/register'].includes(path))return json({error:'Выберите демонстрационную роль'},401);
          // Don't allocate a record for cross-site requests.
          const origin=request.headers.get('Origin');
          if(origin&&origin!==new URL(request.url).origin)return json({error:'Недопустимый источник запроса'},403);
          rawGuest=token();newGuest=true;
        }
        const userId=guest?'guest:'+await digest(rawGuest):authenticatedId;
        const response=await api(request,env,userId,guest);
        if(newGuest&&response.ok)response.headers.append('Set-Cookie',guestCookieName+'='+rawGuest+cookieFlags+'86400');
        return response;
      }
      catch(error){if(!error.status)console.error(error);return json({error:error.status?error.message:'Не удалось выполнить запрос'},error.status||500);}
    }
    const asset=Object.hasOwn(assets,path)?assets[path]:null;
    if(!asset||request.method!=='GET')return new Response('Не найдено',{status:404});
    const headers={'Content-Type':asset.mime,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-cache, must-revalidate'};
    if(path.startsWith('/updates/'))headers['Content-Disposition']='attachment; filename="'+path.split('/').pop()+'"';
    if(path==='/setup-gigachat')headers['Content-Security-Policy']="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
    if(path==='/')headers['Content-Security-Policy']="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; img-src 'self' data: blob:; connect-src 'self' blob:; base-uri 'self'; form-action 'self'";
    return new Response(asset.base64?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body,{headers});
  }
};
