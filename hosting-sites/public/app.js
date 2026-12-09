import {attachHeroVoice,stopHeroVoice} from './hero-voice.js';
import {gameSchool} from './game-school.js?v=68';
import {practicePanel,practiceStatus,practiceAssignments,practiceHomework} from './practice-ui.js?v=64';
import { worksPanel, encodeNotebook, updateSharedWorkForm, workListMarkup, assessmentOptions, assessmentCards, teacherDestinations, destinationSubjects } from './works-ui.js?v=64';
import { gradebookPanel, periodSelect } from './gradebook-ui.js';
import { learnerProfileMarkup, teacherClassCards, learnerRoster } from './learner-profile.js';
let learnerGroups=[],learnerCurrent=null;
import {todayPanel,practiceHub,errorsPanel,journalSubnav,pupilPortrait,pupilBalance} from './student-ui.js?v=64';

const root = document.querySelector('#app');
let toastTimer;
function notifySuccess(title,detail=''){
  let node=document.getElementById('school-toast');
  if(!node){node=document.createElement('div');node.id='school-toast';node.className='school-toast';node.setAttribute('role','status');node.setAttribute('aria-live','polite');document.body.append(node);}
  node.replaceChildren();const check=document.createElement('span');check.className='school-toast-icon';check.textContent='✓';check.setAttribute('aria-hidden','true');
  const copy=document.createElement('div'),strong=document.createElement('strong');strong.textContent=title;copy.append(strong);if(detail){const p=document.createElement('small');p.textContent=detail;copy.append(p);}
  const close=document.createElement('button');close.type='button';close.className='school-toast-close secondary';close.textContent='×';close.setAttribute('aria-label','Закрыть уведомление');close.onclick=()=>node.hidden=true;node.append(check,copy,close);node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.hidden=true,6500);
}

const html = (str) => String(str ?? '').replace(/[&<>"']/g,(char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const state = {config:null,user:null,scope:null,data:null,page:'today',menuOpen:false,classId:null,requests:[]};
let insights=null;
const journal = {data:null,period:'',pair:null,editing:null};
const review = {data:null,work:null,index:0,marking:null,assessmentId:null,view:'cards',queue:'submitted',queueAssessment:null,archived:false};
const workUrl = (path='works', scopeId=state.scope) => path+'?scope='+scopeId;
const lab={mode:"overview",topic:"",quest:null};
const practice={testView:'create',activeDraft:null,topicOverride:'',recommendation:null,manualDraft:null,data:null,answers:[],skill:'minus',homework:null,filter:''};
const game={voice:{},intro:0,room:'classroom',shop:false,profile:false,effect:false,target:null,preview:null,replay:false,world:{}};
let disposeWorld=null;
const navIcons = {
  profile:'M4 20h16M6 16v-5m6 5V6m6 10V9M5 5l2 2 4-4',
  tests:'M5 4h14v16H5zM8 8h8M8 12h8M8 16h4',
  diagnosis:'M3 19h18M6 15V9m6 6V5m6 10v-4',
  practice:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 13l3 3 5-6',
  school:'M7 7h10c2 0 4 2 4.5 4l1 5c.6 3-2.4 4.4-4.2 2.4L16 16H8l-2.3 2.4C3.9 20.4.9 19 1.5 16l1-5C3 9 5 7 7 7ZM6 10v5m-2.5-2.5h5m8-1h.01m3 3h.01',
  today:'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
  works:'M7 3h7l4 4v14H7zM10 12l2 2 4-4',
  grades:'M3 5a8 8 0 0 1 9 2 8 8 0 0 1 9-2v14a8 8 0 0 0-9 2 8 8 0 0 0-9-2V5Zm9 2v14',
  classes:'M3 20v-3a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v3M16 13h1a4 4 0 0 1 4 4v3M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm4-3a3 3 0 0 1 0 6',
  subjects:'M3 5a8 8 0 0 1 9 2 8 8 0 0 1 9-2v14a8 8 0 0 0-9 2 8 8 0 0 0-9-2V5Zm9 2v14',
  accounts:'M4 20v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  requests:'M6 3h8l4 4v14H6zM9 12h6m-6 4h6',
  mail:'M3 5h18v14H3zM3 6l9 7 9-7',
};
const journalIcon = (key) => '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="'+navIcons[key]+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const demos = {director:'Директор',deputy:'Завуч',teacher:'Учитель',student:'Ученик · Саша (7А)',polina:'Ученик · Полина (7А)',maxim:'Ученик · Максим (7Б)',maria:'Ученик · Мария (7Б)'};
const roleLabel = (role) => state.config.roleNames[role.role] +
  [role.class_name,role.subject_name].filter(Boolean).map((text) => ' · '+text).join('');

let aiAccessCode='';
try{aiAccessCode=sessionStorage.getItem('school-ai-access')||'';}catch{}
let aiAccessInfo=null;
async function api(path,data,access=aiAccessCode){
  const ai=/^(ai-access|ai-status|homework-generate|case-generate|works\/\d+\/analyze)(?:\?|$)/.test(path);
  const headers={...(data===undefined?{}:{'Content-Type':'application/json'}),...(ai&&access?{'X-School-AI-Code':access}:{})};
  const response=await fetch('/api/'+path,{credentials:'include',cache:'no-store',headers,...(data===undefined?{}:{method:'POST',body:JSON.stringify(data)})});
  const result=await response.json();
  if(ai&&!path.startsWith('ai-access'))aiAccessInfo=null;
  if(!response.ok)throw Object.assign(new Error(result.error),{status:response.status});
  return result;
}
function privateAiSettings(){
 return `<details class="ai-private-settings"><summary>Личный доступ к ИИ</summary><form data-action="ai-access"><label>Приватный код<input name="code" type="password" maxlength="128" autocomplete="off" placeholder="Код владельца"></label><button type="submit" class="secondary">Активировать</button><button type="button" class="secondary" data-ai-access-check>Проверить остаток</button><button type="button" class="secondary" data-ai-access-clear>Обычный режим</button><p class="feedback" aria-live="polite">${aiAccessInfo?html((aiAccessInfo.owner?'Личный режим':'Обычный режим')+' · '+aiAccessInfo.remaining+' запросов осталось сегодня'):aiAccessCode?'Личный код сохранён в этой вкладке.':'Код не нужен для обычных запросов.'}</p></form></details>`;
}

const options = (data) => data.map((item) => '<option value="'+item.id+'">'+html(item.name)+'</option>').join('');
const select = (name,label,data) => '<label>'+label+'<select name="'+name+'" required><option value="">Выбрать</option>'+options(data)+'</select></label>';
const box = (title,subtitle,content) => `<section class="panel"><h2>${title}</h2><p class="muted">${subtitle}</p>${content}</section>`;
const note = '<p class="feedback" aria-live="polite"></p>';

let accessIntroPending = true;
const accessIcon = `<svg viewBox="0 0 100 100" fill="none" role="img" aria-label="Сбер">
  <defs><linearGradient id="sber-green" x1="19" y1="73" x2="80" y2="24" gradientUnits="userSpaceOnUse"><stop stop-color="#baff18"/><stop offset=".49" stop-color="#64f34c"/><stop offset=".87" stop-color="#24f2c8"/><stop offset="1" stop-color="#18e5ed"/></linearGradient></defs>
  <g stroke="url(#sber-green)" stroke-width="11"><path class="sber-ring" pathLength="100" d="M75.46 24.54a36 36 0 1 0 10 31.71" /><path class="sber-check" pathLength="100" d="m30 47 15 13 41-30" stroke-linejoin="round"/></g>
  <g stroke="#c6ffe0" stroke-width="1" opacity=".58"><path class="sber-ring" pathLength="100" d="M75.46 24.54a36 36 0 1 0 10 31.71"/><path class="sber-check" pathLength="100" d="m30 47 15 13 41-30"/></g>
</svg>`;
const eyeIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2.5 12s3.4-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.4 5.5-9.5 5.5S2.5 12 2.5 12Z" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.4" stroke="currentColor" stroke-width="1.6"/></svg>';
const accessButton = (title) => `<button class="access-primary"><span class="button-label">${title}</span><span class="button-loader" aria-hidden="true"></span></button>`;

function accessShell(content,mode='login') {
  const canRegister = state.config.demo || state.config.smtp;
  const formModes = ['login','register'];
  const standardForm = formModes.includes(mode);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animateIntro = accessIntroPending && standardForm && !reducedMotion;
  accessIntroPending = false;
  const nav = standardForm && canRegister ? `<nav class="access-nav" aria-label="Доступ к школьному журналу">
    <button type="button" id="show-login" ${mode==='login'?'aria-current="page"':''}>Вход</button>
    <button type="button" id="show-registration" ${mode==='register'?'aria-current="page"':''}>Регистрация</button>
  </nav>` : '';
  const endOfHeading = content.indexOf('</h1>') + '</h1>'.length;
  const heading = content.slice(0,endOfHeading);
  const fields = content.slice(endOfHeading);
  const screen = root.firstElementChild;
  if (nav && screen?.querySelector('.access-nav') && formModes.includes(screen.dataset.accessMode)) {
    const frame = screen.querySelector('.access-frame');
    const headingBlock = frame.querySelector('.access-heading');
    const fieldsBlock = frame.querySelector('.access-fields');
    screen.dataset.accessMode = mode;
    frame.querySelectorAll('.access-nav button').forEach((tab) => tab.removeAttribute('aria-current'));
    frame.querySelector(mode === 'register' ? '#show-registration' : '#show-login').setAttribute('aria-current','page');
    for (const [section,markup] of [[headingBlock,heading],[fieldsBlock,fields]]) {
      section.getAnimations().forEach((animation) => animation.cancel());
      section.innerHTML = markup;
      if (!reducedMotion) {
        section.animate([{opacity:.66},{opacity:1}],{duration:220,easing:'ease-out'});
      }
    }
    return;
  }
  root.innerHTML = `<div class="access-page${animateIntro ? ' access-intro' : ''}" data-access-mode="${mode}"><div class="access-layout">
    <section class="access-hero">
      <a class="access-brand" href="/"><span class="access-mark">${accessIcon}</span><span class="access-title"><span class="access-title-prefix">Школа:</span><span class="access-title-name">Перезагрузка</span></span></a>
    </section>
    <section class="access-main"><div class="access-frame"><div class="access-heading">${heading}</div>${nav}<div class="access-fields">${fields}</div></div></section>
  </div></div>`;
  if (animateIntro) runAccessIntro();
}

function runAccessIntro() {
  const screen = root.firstElementChild;
  const mark = screen.querySelector('.access-mark');
  const bounds = mark.getBoundingClientRect();
  const centered = 'translate('+(innerWidth/2-bounds.x-bounds.width/2)+'px,'+
    (innerHeight/2-bounds.y-bounds.height/2)+'px) scale('+(Math.min(222,innerWidth*.5)/bounds.width)+')';
  const intro = mark.animate([
    {transform:centered,offset:0},
    {transform:centered,offset:.66},
    {transform:'translate(0,0) scale(1)',offset:1,easing:'ease-out'}
  ],{duration:2040,easing:'cubic-bezier(.45,0,.27,1)',fill:'backwards'});
  const finish = () => {
    screen.classList.remove('access-intro');
    window.removeEventListener('resize',skipIntro);
  };
  const skipIntro = () => { intro.cancel(); finish(); };
  window.addEventListener('resize',skipIntro,{once:true});
  intro.finished.then(finish,finish);
}

function clearSchoolFullscreen(){
  const active=document.documentElement.classList.contains('school-expanded');
  document.documentElement.classList.remove('school-expanded','school-play');
  if(game.world){game.world.expanded=false;game.world.nativeFullscreen=false;}
  if(active&&document.fullscreenElement===document.documentElement)document.exitFullscreen?.().catch(()=>{});
}
const demoShareUrl=code=>location.origin+'/#demo='+encodeURIComponent(code);
function demoRoomPanel(sidebar=false){
  if(!state.config?.hostedDemo)return '';
  const code=state.config.demoRoom,active=Boolean(code);
  const title='Общая школа';
  const inner=active?`<p>Все участники по этой ссылке используют одну учебную школу. Только вымышленные данные.</p><label>Ссылка для второго устройства<input type="url" readonly data-demo-share value="${html(demoShareUrl(code))}"></label><div class="demo-room-actions"><button type="button" class="secondary" data-demo-room-copy>Копировать ссылку</button><button type="button" class="secondary" data-demo-room-action="leave">Выйти из школы</button></div><p class="feedback" data-demo-room-feedback aria-live="polite"></p>`:`<p>Создайте общую школу или присоединитесь по ссылке. Учитель и ученик смогут работать на разных телефонах.</p><button type="button" class="secondary" data-demo-room-action="create">Создать общую школу</button><form id="demo-room-join"><label>Ссылка или код школы<input name="code" maxlength="160" placeholder="Вставьте ссылку" required></label><button type="submit" class="secondary">Присоединиться</button><p class="feedback" aria-live="polite"></p></form><p class="feedback" data-demo-room-feedback aria-live="polite"></p>`;
  return `<details class="demo-room-panel ${active?'demo-room-active':''}" ${active&&!sidebar?'open':''}><summary><span>${title}</span>${active?'<b>Общая</b>':''}</summary><div class="demo-room-content">${inner}</div></details>`;
}
function getDemoCode(value){
  const clean=String(value||'').trim();
  if(/^[a-f0-9]{32}$/i.test(clean))return clean.toLowerCase();
  try{const u=new URL(clean);if(u.origin!==location.origin)return '';return new URLSearchParams(u.hash.slice(1)).get('demo')||'';}catch{return '';}
}
async function changeDemoRoom(action,code){
  await api('demo-room',{action,...(code?{code}:{})});
  history.replaceState(null,'',location.pathname+location.search);
  location.reload();
}
function showAuth(invitation) {
  clearSchoolFullscreen();
  accessShell(`<h1>${invitation ? 'Создайте пароль' : 'Вход в журнал'}</h1>
    ${invitation ? `<p class="access-description">${html(invitation.name)} · ${html(invitation.email)}</p>` : ''}
    <form id="auth" class="access-form">${invitation ? '' : '<label><span class="access-field-label">Логин или почта</span><input name="login" required autocomplete="username" placeholder="Логин или почта"></label>'}
    <label class="access-field-label" for="access-password">Пароль</label><div class="password-field"><input id="access-password" name="password" type="password" required autocomplete="${invitation ? 'new-password' : 'current-password'}" ${invitation ? 'minlength="12" placeholder="Минимум 12 символов"' : 'placeholder="Пароль"'}><button type="button" id="password-visibility" aria-label="Показать пароль" aria-pressed="false">${eyeIcon}</button></div>
    ${accessButton(invitation ? 'Активировать аккаунт' : 'Войти')}${note}</form>
    ${state.config.demo && !invitation ? `<div class="demo"><p class="eyebrow">Быстрый вход</p><p class="demo-explainer">Выберите аккаунт. Школьные данные вымышлены — не загружайте личные сведения.</p><div>
      ${Object.entries(demos).map(([id,label]) => `<button type="button" class="secondary" data-demo="${id}">${label}</button>`).join('')}
    </div><p class="feedback demo-login-feedback" data-demo-login-feedback aria-live="polite"></p>${state.config.hostedDemo&&window.self!==window.top?'<a class="demo-open-tab" href="/" target="_blank" rel="noopener">Открыть в отдельной вкладке</a>':''}</div>` : ''}${invitation?'':demoRoomPanel()}`,invitation ? 'invite' : 'login');
}

function showRegistration() {
  accessShell(`<h1>Регистрация</h1>
    <form id="register" class="access-form">
      <label><span class="access-field-label">Имя и фамилия</span><input name="name" autocomplete="name" minlength="2" maxlength="100" placeholder="Имя и фамилия" required></label>
      <label><span class="access-field-label">Электронная почта</span><input type="email" name="email" autocomplete="email" maxlength="254" placeholder="Электронная почта" required></label>
      ${accessButton('Подать заявку')}${note}
    </form><p class="access-steps">${state.config.hostedDemo ? 'Для проверки укажите вымышленные имя и адрес вида pupil@example.com. Ссылка появится на экране.' : 'Подтвердите почту и дождитесь решения директора.'}</p>`,'register');
}

function showConfirmation() {
  accessShell(`<h1>Подтвердите почту</h1><p class="access-description">После подтверждения заявка поступит директору.</p>
    <form id="confirm-email" class="access-form">${accessButton('Подтвердить адрес')}${note}</form>`,'confirm');
}

function showAccessResult(title,description,link) {
  accessShell(`<span class="access-status" aria-hidden="true">✓</span><h1 tabindex="-1">${title}</h1><p class="access-description">${description}</p>
    <p class="result-link"><a href="/">Вернуться ко входу</a></p><p class="demo-result"></p>`,'result');
  if (link) appendLink(root.querySelector('.demo-result'),link,'Открыть подтверждение');
  root.querySelector('.access-frame h1').focus({preventScroll:true});
}

function form(title,desc,kind,fields,button) {
  return box(title,desc,`<form data-action="${kind}">${fields}<button>${button}</button>${note}</form>`);
}
function roleFields() {
  const roles = Object.entries(state.config.roleNames).map(([role,label]) =>
    `<option value="${role}">${label}</option>`).join('');
  return `<label>Роль<select name="role" required><option value="">Выбрать</option>${roles}</select></label>
    <div data-class hidden>${select('class_id','Класс',state.data.classes)}</div>
    <div data-subject hidden>${select('subject_id','Предмет',state.data.subjects)}</div>`;
}

function registrationPanel() {
  const statuses = {pending:'На рассмотрении',approved:'Одобрена',rejected:'Отклонена'};
  const cards = state.requests.map((request) => {
    const id = request.id;
    const hidden = `<input type="hidden" name="request_id" value="${id}">`;
    const detail = `<div class="request-head"><div><h3>${html(request.name)}</h3><span class="muted">${html(request.email)} · Почта подтверждена</span></div>
      <span class="pill">${statuses[request.status]}</span></div>`;
    const actions = request.status === 'pending'
      ? `<form data-action="registrations" data-request="${id}">${hidden}${roleFields()}
        <div class="decision-buttons"><button name="decision" value="approve">Одобрить и отправить письмо</button>
        <button class="secondary" name="decision" value="reject" formnovalidate>Отклонить</button></div>${note}</form>`
      : request.notification_failed
        ? `<form data-action="registrations" data-request="${id}">${hidden}
        <p>Письмо об отклонении не отправлено.</p><button name="decision" value="retry">Повторить отправку</button>${note}</form>`
        : '';
    return `<article class="request-card">${detail}${actions}<p class="feedback" data-request-result="${id}" aria-live="polite"></p></article>`;
  }).join('');
  return box('Заявки на регистрацию','Сюда попадают заявки с подтверждённым адресом.',
    `<button class="secondary" data-page="requests">Обновить список</button>
    <div class="request-list">${cards || '<p class="muted">Подтверждённых заявок пока нет.</p>'}</div>`);
}

let learningRefresh=null,learningRefreshBusy=false;
function refreshLearningStations(){
  clearInterval(learningRefresh);
  learningRefresh=setInterval(async ()=>{
    const stage=root.querySelector('[data-world-stage]'),room=practice.data?.room;
    if(document.hidden||state.page!=='school'||!['lab','cases','library'].includes(room)||!stage||stage.dataset.studying==='true'||stage.querySelector('[data-world-interaction]:not([hidden])')||learningRefreshBusy)return;
    const scope=state.scope,old=practice.data;
    const signature=d=>JSON.stringify([d.labQuests,d.labCases,d.labHomeworks,d.balance]);
    learningRefreshBusy=true;
    try{const next=await api('practice?scope='+scope);if(scope===state.scope&&stage.isConnected&&stage.dataset.studying!=='true'&&old===practice.data&&signature(next)!==signature(old)){practice.data=next;showDashboard();}}
    catch{/* Temporary offline state: next interval retries. */}
    finally{learningRefreshBusy=false;}
  },20000);
}
let workRefreshBusy=false;
async function refreshWorkQueue(){
  const target=root.querySelector('[data-works-live]'), scopeId=state.scope;
  if((!target&&!root.querySelector('[data-assessment-cards]')&&!root.querySelector('[data-shared-assessment]'))||document.hidden||state.page!=='works'||review.work||workRefreshBusy)return;
  workRefreshBusy=true;
  try{
    const next=await api(workUrl());
    if((target&&!target.isConnected)||state.scope!==scopeId||state.page!=='works'||review.work)return;
    const role=state.user.roles.find(r=>r.id===scopeId)?.role;
    const markup=workListMarkup(next,role==='teacher',state.data?.subjects||[],html,review.queue,review.queueAssessment);
    if(target&&JSON.stringify(review.data?.works)!==JSON.stringify(next.works)){
      target.innerHTML=markup;
      const count=root.querySelector('[data-work-count]');
      if(count)count.textContent=next.works.filter(w=>['submitted','draft'].includes(w.status)).length+' на проверке';
    }
    const select=root.querySelector('[data-shared-assessment]'),subjects=state.data?.subjects||[];
    if(select&&!select.form.hasAttribute('aria-busy')&&JSON.stringify(review.data?.assessments)!==JSON.stringify(next.assessments)){
      const selected=next.assessments.find(a=>!a.closed_at&&String(a.id)===select.value&&(role==='teacher'||!a.submitted_count));
      select.innerHTML=assessmentOptions(next,role==='teacher',subjects,html,selected?.id);
      review.assessmentId=selected?.id||null;
      updateSharedWorkForm(select.form,selected,subjects,html);
    }
    const cards=root.querySelector('[data-assessment-cards]');
    if(cards&&!cards.querySelector('details[open]')){
      const updated=assessmentCards(next,subjects,html,review.archived);
      if(cards.dataset.signature!==JSON.stringify(next.assessments)){cards.innerHTML=updated;cards.dataset.signature=JSON.stringify(next.assessments);}
    }
    for(const button of root.querySelectorAll('[data-work-queue]')){
      const n=(next.works||[]).filter(w=>w.status===button.dataset.workQueue&&(review.queueAssessment===null||String(w.assessment_id)===String(review.queueAssessment))).length;
      const badge=button.querySelector('b');if(badge)badge.textContent=n;
    }
    const queueBadge=root.querySelector('[data-work-view="queue"] b');if(queueBadge)queueBadge.textContent=next.works.filter(w=>w.status!=='published').length;
    review.data=next;
  }catch{/* Retry on next refresh; keep current uploads intact. */}
  finally{workRefreshBusy=false;}
}
setInterval(refreshWorkQueue,10000);
let pupilRefreshBusy=false;
setInterval(async()=>{
  if(pupilRefreshBusy||document.hidden||!state.config?.demoRoom||!['today','practice'].includes(state.page)||state.user?.roles.find(r=>r.id===state.scope)?.role!=='student'||state.page==='practice'&&lab.mode!=='overview')return;
  const scope=state.scope,page=state.page,previous=practice.data;
  if(!previous)return;
  pupilRefreshBusy=true;
  try{
    const next=await api('practice?scope='+scope);
    if(scope!==state.scope||page!==state.page||previous!==practice.data||state.page==='practice'&&lab.mode!=='overview')return;
    if(JSON.stringify([next.assignments,next.labHomeworks,next.labQuests,next.balance])!==JSON.stringify([previous.assignments,previous.labHomeworks,previous.labQuests,previous.balance])){practice.data=next;showDashboard();}
  }catch{/* Next refresh retries. */}finally{pupilRefreshBusy=false;}
},10000);
function staffDashboard(data,scope){
  if(!data)return '<section class="panel">Загрузка показателей…</section>';
  const wide=['director','deputy'].includes(scope.role);
  const percent=data.assigned?Math.round(100*data.completed/data.assigned):null;
  const label=scope.role==='director'?'По всей школе':scope.role==='deputy'?'Учебная работа школы':scope.role==='homeroom'?'Мой класс':'Мой предмет и класс';
  const metric=(title,value,detail)=>`<article class="staff-metric"><small>${title}</small><strong>${value}</strong><p>${detail}</p></article>`;
  const bars=rows=>rows.length?`<div class="staff-table"><div class="staff-table-head"><span>Раздел</span><span>Средняя</span><span>Назначения</span><span>К проверке</span></div>${rows.map(row=>`<div class="staff-table-row"><strong>${html(row.name)}</strong><span>${row.average??'—'}</span><span><b>${row.completed}/${row.assigned}</b><progress max="${Math.max(1,row.assigned)}" value="${row.completed}"></progress></span><span>${row.awaiting}</span></div>`).join('')}</div>`:'<p class="muted">Пока нет данных.</p>';
  return `<section class="staff-overview"><header><div><p class="pupil-kicker">УЧЕБНЫЙ ПРОЦЕСС</p><h2>${label}</h2><p class="muted">Только данные в рамках вашей роли.</p></div><span class="staff-status"><i></i>${'Данные школы'}</span></header>
  <div class="staff-metrics">${metric('Ученики',data.students,wide?data.classes+' класса':'В выбранном классе')}${metric('Средняя отметка',data.average??'—',data.grades+' отметок · не рейтинг')}${metric('Назначения',percent===null?'—':percent+'%',data.completed+' из '+data.assigned+' выполнено')}${metric('Требуют проверки',data.awaiting,data.published+' опубликовано')}</div>
  <div class="staff-next"><div><h3>Что требует внимания</h3><p>${data.corrections?data.corrections+' заданий по подтверждённым ошибкам ещё не выполнено.':'Нет незакрытых назначений по проверенным работам.'}</p><small>Игровые очки не влияют на отметки.</small></div>${scope.role==='teacher'?'<button data-page="diagnosis">Темы и результаты →</button>':'<button data-page="grades">Открыть журнал →</button>'}</div>
  <section class="panel staff-reports"><h2>${wide?'По классам':'Показатели класса'}</h2>${bars(data.byClass)}<h2>По предметам</h2>${bars(data.bySubject)}</section>
  </section>`;
}
function showDashboard() {
  clearInterval(learningRefresh);
  stopHeroVoice();
  disposeWorld?.();disposeWorld=null;
  const {account,roles} = state.user;
  const {classes,subjects,accounts,scope} = state.data;
  const director = scope.role === 'director';
  const manage = director || scope.role === 'deputy';
  const student = scope.role === 'student';
  const gradeTab = student?'Мои оценки':manage?'Оценки по школе':scope.role==='homeroom'?'Оценки класса':'Журнал оценок';
  const tabs = student ? {grades:gradeTab,classes:'Мой класс',profile:'Мои навыки'} : {grades:gradeTab,classes:'Классы',subjects:'Предметы',accounts:manage?'Аккаунты':'Ученики'};
  if(scope.role==='teacher'){tabs.classes='Классы и ученики';delete tabs.accounts;if(state.page==='accounts')state.page='classes';}
  if (['teacher','student'].includes(scope.role)) tabs.works = student?'Мои работы':'Проверка работ';
  const sections = {today:'Сегодня',...tabs,...(student?{practice:'Практика',school:'Игра'}:scope.role==='teacher'?{tests:'Создать тест',diagnosis:'Разбор класса'}:{})};
  Object.assign(tabs,sections);
  if (director) tabs.requests = 'Заявки';
  const current = Object.hasOwn(tabs,state.page) ? state.page : 'grades';
  const roleOptions = roles.map((role) => `<option value="${role.id}" ${role.id===scope.id?'selected':''}>${html(role.role==='teacher'?[role.class_name,role.subject_name].filter(Boolean).join(' · '):roleLabel(role))}</option>`).join('');
  const accountRows = accounts.map((person) => `<tr><td><strong>${html(person.name)}</strong></td><td>${html(person.login || '—')}</td><td>${person.assignments.map((role) => `<span class="pill">${html(roleLabel(role))}</span>`).join(' ') || '—'}</td></tr>`).join('');
  const accountsPanel = box(tabs.accounts,'Роли и учебные назначения',`<div class="scroll"><table><thead><tr><th>Имя</th><th>Логин</th><th>Роли</th></tr></thead><tbody>${accountRows || '<tr><td colspan="3">Записей пока нет</td></tr>'}</tbody></table></div>`);
  const canAddStudent=['teacher','homeroom'].includes(scope.role);
  const addStudentForm=()=>form('Добавить ученика','Класс '+html(scope.class_name)+'. Используйте вымышленное имя. Логин и пароль будут созданы автоматически.','students','<label>Имя и фамилия ученика<input name="name" maxlength="100" placeholder="Например, Анна Смирнова" minlength="2" required></label>','Добавить в класс');
  let content = current === 'grades' ? gradebookPanel(journal.data,scope,journal,html) : '';
  if (current === 'today' && student) content += '';
  if (current === 'grades' && student) content += '<button type="button" class="secondary" data-page="profile">Мои навыки →</button>'+practiceStatus(practice.data,html);
  if (current === 'works') content = worksPanel(review,scope,subjects,html,roles);

  if(current==='today'&&student){
    content=todayPanel(practice.data,account,scope,html,journal.data);
  } else if(current==='today'){
    content=`<section class="panel staff-welcome"><div><p class="pupil-kicker">РАБОЧЕЕ ПРОСТРАНСТВО</p><h2>Здравствуйте, ${html(account.name)}!</h2><p class="muted">${html(roleLabel(scope))}</p><div class="pupil-practice-actions"><button data-page="${tabs.works?'works':'grades'}">${tabs.works?'Проверить работы':'Открыть журнал'}</button>${tabs.diagnosis?'<button class="secondary" data-page="tests">Создать тест</button>':''}</div></div><img src="/assets/dashboard-gray.webp" alt=""></section>`;
  }
  if(current==='today'&&!student)content+=staffDashboard(insights,scope);
  if(current==='school'&&student&&practice.data){
    document.documentElement.classList.add('school-play');
    const inWorld=practice.data.petChosen&&practice.data.introDone&&!game.replay;
    if(!inWorld){game.shop=false;game.profile=false;}
    root.innerHTML=`<div class="workspace school-shell ${inWorld?'':'school-onboard'}">${!inWorld?'<header class="school-onboard-bar"><button class="secondary" data-page="today">← Журнал</button><strong>ШКОЛА: ПЕРЕЗАГРУЗКА</strong><span>3D</span></header>':''}${gameSchool(practice.data,html,game)}</div>`;
    const intro=root.querySelector('.cinematic-intro');if(intro)attachHeroVoice(intro,practice.data.pet,game.voice||(game.voice={}));
    const world=root.querySelector('[data-world-stage]');
    if(world){
      if(['lab','cases','library'].includes(practice.data.room))refreshLearningStations();
      import('./school3d.js?v=64').then(async module=>{
        await module.prepareMascot(practice.data.pet,practice.data.equipped);
        if(!world.isConnected)return;
        disposeWorld=module.mountSchool3D(world,practice.data,{
          buy:id=>updatePractice({action:'buy',item:id}),
          room:room=>updatePractice({action:'room',room}),
          submitQuest:async (quest,choices)=>{
            const scope=state.scope;
            const result=await api('practice?scope='+scope,quest.category==='homework'?{action:'homework-step',id:quest.homeworkId,step:quest.step,answer:choices[0]}:quest.category?{action:'lab-case',case:quest.id,choices}:{action:'lab-answer',quest:quest.id,answer:choices[0]});
            if(scope!==state.scope)throw Error('Смена пользователя');
            practice.data=result;return result;
          },
          refresh:()=>showDashboard(),
          lab:(skill,answer)=>updatePractice({action:'lab-answer',skill,answer}),
        },game.world||(game.world={}));
        world.focus({preventScroll:true});
      }).catch(error=>{
        if(world.isConnected)world.querySelector('[data-world-loading]').textContent='Не удалось открыть 3D: '+error.message;
      });
    }
    else {
      const hero=root.querySelector('[data-hero-scene]');
      if(hero)import('./school3d.js?v=64').then(async module=>{
        await module.prepareMascot(practice.data.pet,hero.dataset.heroGear||null);
        if(hero.isConnected)disposeWorld=module.mountHeroScene(hero,practice.data);
      }).catch(()=>{/* Animated portrait remains available without WebGL. */});
    }
    return;
  }
  clearSchoolFullscreen();

  if(['diagnosis','tests'].includes(current))content=practicePanel(current,practice.data,practice.answers,html,{...practice,recommendation:practice.recommendation?.scope===state.scope?practice.recommendation:null});
  if(current==='practice'&&practice.data){
    const overview=practiceHub(practice.data,lab.mode,html);
    if(lab.mode==='overview')content=overview;
    else if(lab.mode==='errors')content=errorsPanel(practice.data,html,lab.quest);
    else if(lab.mode==='homework')content=overview+practiceHomework(practice.data,practice,html);
    else if(lab.mode==='algebra')content=overview+practicePanel(current,practice.data,practice.answers,html,practice);
    else content=overview;
  }
  if (current === 'classes'&&scope.role==='teacher') {
    content=learnerCurrent?'<button type="button" class="secondary" data-close-pupil>← Классы и ученики</button>'+learnerProfileMarkup(learnerCurrent,html):box('Классы и ученики','Откройте класс, выберите ученика или смените рабочий класс.',learnerRoster(learnerGroups,html,scope.id))+addStudentForm();
  } else if (current === 'classes') {
    content = box(student?'Мой класс':'Классы школы',html(scope.subject_name ? 'Предмет: '+scope.subject_name : account.school),
      `<div class="class-grid">${classes.map((group) => {
        const count = accounts.filter((person) => person.assignments.some((role) => role.role==='student' && role.class_id===group.id)).length;
        return `<article><span class="eyebrow">Класс</span><strong>${html(group.name)}</strong>${student?'':`<span class="muted">Учеников: ${count}</span><button class="secondary" data-class-id="${group.id}">Список</button>`}</article>`;
      }).join('') || '<p>Классов пока нет</p>'}</div>`);
    const group = classes.find((item) => item.id === (state.classId||scope.class_id));
    if (group && !student) {
      const roster = accounts.filter((person) => person.assignments.some((role) => role.role==='student' && role.class_id===group.id));
      content += box('Ученики · '+html(group.name),'Состав класса',`<ul class="items">${roster.map((person) =>
        `<li>${html(person.name)}</li>`).join('') || '<li>В классе пока нет учеников</li>'}</ul>`);
    }
    if(canAddStudent)content+=addStudentForm();
    if (manage) content += form('Добавить класс','Например, 7В или 10А','classes','<label>Название<input name="name" maxlength="80" placeholder="7В" required></label>','Создать класс');
  }
  if (current==='subjects'&&scope.role==='teacher'){
    const own=roles.filter(r=>r.role==='teacher');
    content=box('Мои предметы','Предметы и классы, назначенные администрацией школы.',`<div class="teacher-card-grid">${[...new Set(own.map(r=>r.subject_id))].map(id=>{const list=own.filter(r=>r.subject_id===id);return `<article class="teacher-assessment"><h3>${html(list[0].subject_name)}</h3><div class="teacher-subject-links">${list.map(r=>`<button class="secondary" data-teacher-scope="${r.id}">${html(r.class_name)}${r.id===scope.id?' · Выбран':''}</button>`).join('')}</div></article>`;}).join('')}</div><p class="muted">Новый предмет создаёт директор или завуч; директор назначает его учителю.</p>`);
  } else if (current === 'subjects') {
    content = box('Предметы','Доступные предметы',`<ul class="items">${subjects.map((subject) => `<li>${html(subject.name)}</li>`).join('') || '<li>Список пока пуст</li>'}</ul>`);
    if (manage) content += form('Добавить предмет','Предмет появится в списке при назначении учителя','subjects','<label>Название<input name="name" maxlength="80" placeholder="Геометрия" required></label>','Создать предмет');
  }
  if(scope.role==='teacher'&&['grades','diagnosis','works','tests'].includes(current))content=teacherClassCards(roles,scope.id,html)+content;
  if(student&&current==='profile')content=learnerProfileMarkup(learnerCurrent,html);
  if (current === 'accounts') {
    content = scope.role==='teacher'?(learnerCurrent?'<button type="button" class="secondary" data-close-pupil>← Все ученики</button>'+learnerProfileMarkup(learnerCurrent,html):learnerRoster(learnerGroups,html)):accountsPanel;
    if(canAddStudent)content+=addStudentForm();
    if (director) content += `<div class="forms">${form('Пригласить в школу',state.config.smtp?'Получатель задаст пароль по ссылке из письма.':'Ссылка появится после создания приглашения. Письмо не отправляется.', 'invitations',
      '<label>Имя<input name="name" required></label><label>Электронная почта<input name="email" type="email" required></label>'+roleFields(),'Создать приглашение')}
      ${form('Назначить ещё одну роль','Один сотрудник может совмещать несколько назначений.', 'assignments',select('account_id','Аккаунт',accounts)+roleFields(),'Назначить')}</div>`;
  }
  if (current === 'requests') content = registrationPanel();
  const period = current==='grades' && journal.data ? periodSelect(journal.data.grades,journal.period,html) : '';
  const studentMain=[['today','Сегодня'],['grades','Журнал'],['practice','Практика'],['school','Игра']];
  const journalActive=['grades','works','classes'].includes(current);
  const primaryCurrent=student&&journalActive?'grades':current;
  if(student&&journalActive)content=journalSubnav(current)+(current==='grades'&&period?'<div class="pupil-period-toolbar">'+period+'</div>':'')+content;
  const navigation=student?studentMain:Object.entries({...sections,...tabs});
  root.innerHTML = `<div class="workspace day2-design ${student?'pupil-workspace':'staff-workspace'}${state.menuOpen?' menu-open':''}">
    <aside class="workspace-sidebar" aria-label="Боковая панель">
      <div class="brand"><span class="mark" aria-hidden="true">${accessIcon}</span><strong>Школа: <span>Перезагрузка</span></strong></div>
      <nav id="journal-navigation" aria-label="Разделы журнала">${navigation.map(([key,title]) =>
        `<button class="${primaryCurrent===key?'active':''}" aria-label="${title}" title="${title}" ${primaryCurrent===key?'aria-current="page"':''} data-page="${key}">${journalIcon(key)}<span>${title}</span></button>`).join('')}</nav>
      <div class="sidebar-context" id="journal-context">
        <label class="scope-control">${scope.role==='teacher'?'Учитель · класс и предмет':'Роль и назначение'}<select id="scope" aria-label="Роль и назначение">${roleOptions}</select></label>
        ${student?'':period}
        ${!student&&['teacher','director','deputy'].includes(scope.role)?privateAiSettings():''}
        ${demoRoomPanel(true)}
        ${state.config.demo&&practice.data?.demoStudent&&student?'<button type="button" class="secondary account-reset-button" data-reset-demo>Сбросить весь прогресс</button>':''}
        ${state.config.demo&&Object.hasOwn(demos,account.login)?`<details class="sidebar-demo-switch"><summary>Сменить аккаунт</summary><div class="sidebar-demo-roles">${Object.entries(demos).filter(([id])=>id!==account.login).map(([id,label])=>`<button type="button" class="secondary" data-switch-demo="${id}">${label}</button>`).join('')}</div><p class="feedback" data-demo-feedback aria-live="polite"></p></details>`:''}
      </div>
      <div class="workspace-mascots">${student?`<div class="pupil-sidebar-progress"><div class="pupil-sidebar-identity"><img src="${pupilPortrait(practice.data)}" alt=""><div><p>Твой герой</p><strong>${practice.data?.petChosen?(practice.data.pet==='ginger'?'СберКошка':'СберКот'):'Выбери персонажа'}</strong></div></div><button class="secondary" data-page="school">Открыть игру →</button><a class="investigation-link" href="/investigation?hero=${practice.data?.pet==='ginger'?'ginger':'gray'}">✦ Тайны заброшенной школы</a>${practice.data?.petChosen?'<button type="button" class="pupil-restart-link" data-game-restart>Начать игру заново</button>':''}</div>`:''}</div>
      <div class="sidebar-profile">
        <span class="profile-avatar" aria-hidden="true">${html(account.name.slice(0,1))}</span>
        <span class="sidebar-name">${html(account.name)}</span>
        <button class="sidebar-logout" type="button" id="logout" aria-label="Выйти" title="Выйти"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 5H5v14h5m5-12 5 5-5 5m5-5H9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
    </aside>
    ${state.menuOpen?'<button type="button" class="menu-backdrop secondary" aria-label="Закрыть меню"></button>':''}
    <div class="workbody"><header><div class="pupil-header-title"><span class="pupil-header-overline">ШКОЛА: ПЕРЕЗАГРУЗКА</span><h1 tabindex="-1">${student&&journalActive?'Журнал':current==='practice'&&lab.mode==='errors'?'Работа над ошибками':tabs[current]}</h1></div>${student?`<div class="pupil-header-actions"><button type="button" class="secondary pupil-wallet" data-page="school" title="Очки знаний"><span>★</span><strong>${pupilBalance(practice.data)}</strong><small>очки знаний</small></button><button type="button" class="sidebar-toggle mock-profile secondary pupil-avatar-button" aria-label="Профиль и настройки" aria-expanded="${state.menuOpen}"><img src="${pupilPortrait(practice.data)}" alt=""></button></div>`:'<div class="staff-header-tag">Рабочее пространство</div>'}</header>
    <div class="content" id="journal-content">${content}</div></div>
    <nav class="mobile-journal-nav" aria-label="Основные разделы">
      ${(student?studentMain:[['today','Сегодня'],[tabs.works?'works':'grades',tabs.works?'Работы':'Журнал'],[tabs.tests?'tests':'classes',tabs.tests?'Тесты':'Класс']]).map(([key,label])=>
        `<button type="button" data-page="${key}" ${primaryCurrent===key?'aria-current="page"':''}>${journalIcon(key)}<span>${label}</span></button>`).join('')}
      ${student?'':`<button type="button" class="sidebar-toggle" aria-expanded="${state.menuOpen}" aria-controls="journal-navigation journal-context"><span class="mobile-more-icon" aria-hidden="true">•••</span><span>Ещё</span></button>`}
    </nav></div>`;
  root.querySelectorAll('select[name="role"]').forEach(syncFields);
  if(scope.role==='teacher')for(const editor of root.querySelectorAll('form[data-action=homework-edit]')){if(scope.subject_name==='Алгебра'&&!editor.querySelector('[name=skill_id]')){const row=practice.data?.homeworks?.find(h=>h.id===editor.dataset.homework)||practice.manualDraft;const tag=document.createElement('label');tag.textContent='Навык для карты знаний (необязательно)';const select=document.createElement('select');select.name='skill_id';select.innerHTML='<option value="">Без привязки</option>'+[['minus','Минус перед скобками'],['transfer','Знаки при переносе'],['like','Подобные слагаемые'],['linear','Линейные уравнения']].map(([id,title])=>`<option value="${id}">${title}</option>`).join('');select.value=row?.skill_id||'';tag.append(select);editor.querySelector('[name=title]')?.closest('label')?.after(tag);}const recipient=editor.querySelector('select[name=student]');if(!recipient)continue;
    const draftRow=practice.data?.homeworks?.find(h=>h.id===editor.dataset.homework)||practice.manualDraft;
    const duplicate=practice.data?.homeworks?.find(h=>h.status==='published'&&h.title===draftRow?.title&&JSON.stringify(h.questions)===JSON.stringify(draftRow?.questions)&&(h.skill_id||null)===(draftRow?.skill_id||null)&&(h.sourceWork||null)===(draftRow?.sourceWork||null)&&(h.recommendedStudent||null)===(draftRow?.recommendedStudent||null));
    if(duplicate){const sent=new Map(practice.data.assigned.filter(a=>a.kind==='homework'&&a.target===duplicate.id).map(a=>[String(a.student),a]));for(const opt of recipient.options){if(opt.value==='all'){opt.textContent='Весь класс · уже отправлено '+sent.size+'/'+practice.data.students.length;continue;}const record=sent.get(opt.value);if(record)opt.textContent+=' · '+(record.completed_at?'выполнено':'уже отправлен');}}
    const others=roles.filter(r=>r.role==='teacher'&&r.subject_id===scope.subject_id&&r.class_id!==scope.class_id);if(!others.length)continue;const target=document.createElement('fieldset');target.dataset.extraTestClasses='';target.innerHTML='<legend>Дополнительно отправить всему классу</legend>'+others.map(r=>`<label class="work-confirm"><input type="checkbox" name="extra_test_scope" value="${r.id}">${html(r.class_name)} · ${html(r.subject_name)}</label>`).join('');recipient.closest('label').after(target);}
  const workSelect=root.querySelector('[data-shared-assessment]');if(workSelect)updateSharedWorkForm(workSelect.form,review.data?.assessments?.find(a=>String(a.id)===workSelect.value),subjects,html);

}

function revealPracticeTop(){
  const heading=root.querySelector('.workbody h1');
  heading?.focus({preventScroll:true});
  window.scrollTo({top:0,left:0,behavior:'instant'});
}

function syncFields(selectBox) {
  const form = selectBox.form;
  for (const [part,visible] of [['class',['teacher','homeroom','student'].includes(selectBox.value)],['subject',selectBox.value==='teacher']]) {
    const field = form.querySelector('[data-'+part+']');
    field.hidden = !visible;
    field.querySelector('select').disabled = !visible;
  }
}
async function switchDemoRole(id,page='today',mode='overview',guide=false){

  if(!Object.hasOwn(demos,id))throw Error('Выберите аккаунт');
  if(state.user?.account.login!==id)await api('login',{login:id+(state.config.hostedDemo?'':'@example.com'),password:'SchoolDemo2026!'});
  state.user=await api('me');
  const role=guide&&state.user.roles.find(r=>r.role==='teacher'&&r.class_id===1&&r.subject_id===1);
  state.scope=role?.id||null;state.page=page;state.menuOpen=false;state.classId=null;clearSchoolFullscreen();stopHeroVoice();
  Object.assign(practice,{recommendation:null,testView:'create',activeDraft:null,topicOverride:''});practice.answers=[];practice.data=null;practice.manualDraft=null;practice.skill='minus';practice.homework=null;practice.filter='';
  lab.mode=mode;lab.topic='';lab.quest=null;
  Object.assign(review,{data:null,work:null,index:0,marking:null,assessmentId:null,view:'cards',queue:'submitted',queueAssessment:null,archived:false});
  Object.assign(journal,{data:null,period:'',pair:null,editing:null});
  Object.assign(game,{intro:0,room:'classroom',shop:false,profile:false,effect:false,target:null,preview:null,replay:false,world:{}});
  await loadDashboard();
  window.scrollTo({top:0,left:0,behavior:'instant'});
}
async function loadDashboard() {
  state.user = await api('me');
  const role = state.user.roles.find((value) => value.id === state.scope) || state.user.roles[0];
  if(state.scope!==role.id){practice.manualDraft=null;practice.recommendation=null;}
  state.scope = role.id;
  state.data = await api('overview?scope='+state.scope);
  learnerCurrent=null;
  if(role.role==='teacher'&&state.page==='accounts')state.page='classes';
  if(role.role==='teacher'&&state.page==='classes')learnerGroups=await Promise.all(state.user.roles.filter(r=>r.role==='teacher').map(r=>r.id===state.scope?state.data:api('overview?scope='+r.id)));
  if(role.role==='student'&&state.page==='profile')learnerCurrent=await api('learner-progress?scope='+state.scope);
  if (role.role==='student'||['diagnosis','tests'].includes(state.page)) practice.data=await api('practice?scope='+state.scope);
  if (state.page === 'works') review.data = await api(workUrl());
  if(role.role!=='student'&&state.page==='today')insights=await api('insights?scope='+state.scope);
  if (state.page === 'grades'||(role.role==='student'&&state.page==='today')) journal.data = await api('grades?scope='+state.scope);
  if (state.page === 'requests' && role.role === 'director') {
    state.requests = await api('registrations?scope='+state.scope);
  }

  showDashboard();
}
async function login(credentials) {
  await api('login',credentials);
  state.page='today';
  state.scope=null;
  await loadDashboard();
}

function toggleJournalMenu() {
  state.menuOpen = !state.menuOpen;
  showDashboard();
  root.querySelector(state.menuOpen?'#journal-navigation button':'.sidebar-toggle')?.focus();
}

function editorStep(form,next){
  const fields=[...form.querySelectorAll('[data-editor-question]')];const total=fields.length;
  const i=Math.max(0,Math.min(total,next));form.dataset.step=String(i);
  fields.forEach((f,j)=>f.hidden=j!==i);
  form.querySelector('[data-editor-finish]').hidden=i!==total;
  form.querySelector('[data-editor-position]').textContent=i===total?'Назначение · '+total+' вопросов':'Вопрос '+(i+1)+' из '+total;
  form.querySelector('progress').value=Math.min(total,i+1);
  form.querySelectorAll('[data-editor-goto]').forEach((b,j)=>b.setAttribute('aria-current',j===i?'step':'false'));
  form.querySelector('[data-editor-prev]').disabled=i===0;
  const nextButton=form.querySelector('[data-editor-next]');nextButton.hidden=i===total;nextButton.textContent=i===total-1?'К назначению':'Следующий вопрос →';
  if(i<total)fields[i].querySelector('input')?.focus({preventScroll:true});
  else form.querySelector('[data-editor-finish]').scrollIntoView({block:'nearest'});
}
root.addEventListener('keydown',event=>{
  const form=event.target.closest('form[data-action="homework-edit"]');
  if(form&&event.key==='Enter'&&event.target.matches('input:not([type="checkbox"])')){
    event.preventDefault();editorStep(form,Number(form.dataset.step)+1);
  }
});
root.addEventListener('keydown',(event) => {
  if (event.key==='Escape' && state.menuOpen && root.querySelector('.sidebar-toggle')?.getClientRects().length) {
    toggleJournalMenu();
    root.querySelector('.sidebar-toggle').focus();
  }
});

root.addEventListener('change',async (event) => {
  const el = event.target;
  if(el.matches('[data-bank-topic]')){
    const topic=el.form.querySelector('[name="topic"]');if(topic)topic.value=el.selectedOptions[0]?.textContent||'';
    return;
  }
  if(el.matches('[data-destination-class]')){
    const subject=el.form.querySelector('[data-destination-scope]');
    const roles=teacherDestinations(state.user.roles,state.data.scope);
    subject.innerHTML=destinationSubjects(roles,el.value,html,null);subject.dispatchEvent(new Event('change',{bubbles:true}));
    return;
  }
  if(el.matches('[data-destination-scope]')){const primary=state.user.roles.find(r=>r.id===Number(el.value));const extra=el.form.querySelector('[data-multi-targets]');const sample=el.form.querySelector('[data-linear-fill]');if(sample)sample.hidden=primary?.subject_name!=='Алгебра';if(extra&&primary)extra.innerHTML='<p class="muted">Дополнительно отправить:</p>'+state.user.roles.filter(r=>r.role==='teacher'&&r.subject_id===primary.subject_id&&r.class_id!==primary.class_id).map(r=>`<label class="work-confirm"><input type="checkbox" name="extra_scope" value="${r.id}">${html(r.class_name)} · ${html(r.subject_name)}</label>`).join('');return;}
  if(el.name==='linear_example'){
    const file=el.form.querySelector('[name=photo_file]'), img=el.form.querySelector('[data-linear-preview]');file.required=!el.value;
    if(el.value){file.value='';if(!el.form.elements.assessment_id.value&&el.form.elements.title){el.form.elements.title.value='Линейные уравнения';el.form.elements.task.value='1. Реши уравнение: x + 7 = 12.\n2. Реши уравнение: 3x + 4 = 19.\n3. Реши уравнение: 2(x − 3) = 10.\n4. Реши уравнение: −(x − 4) = 9.';el.form.elements.task_photo_file.value='';}if(img){img.src='/assets/linear-demo/'+el.value+'.jpg';img.hidden=false;}}else if(img){img.hidden=true;img.removeAttribute('src');}return;}
  if(el.name==='photo_file'&&el.files?.length){const sample=el.form.querySelector('[name=linear_example]');if(sample)sample.value='';const img=el.form.querySelector('[data-linear-preview]');if(img){img.hidden=true;img.removeAttribute('src');}el.required=true;return;}
  if(el.matches('[data-shared-assessment]')){
    review.assessmentId=el.value?Number(el.value):null;
    const assessment=review.data?.assessments?.find(a=>a.id===review.assessmentId);
    updateSharedWorkForm(el.form,assessment,state.data?.subjects||[],html);
    return;
  }
  if(el.id==='practice-skill'){practice.skill=el.value;practice.answers=[];showDashboard();return;}
  if(el.id==='diagnosis-student'){practice.filter=el.value;showDashboard();return;}
  if(el.id==='lab-topic'){lab.topic=el.value;showDashboard();root.querySelector('#lab-topic')?.focus();return;}
  if (el.name === 'role') syncFields(el);
  if (el.id === 'grade-period') {journal.period=el.value;showDashboard();root.querySelector('#grade-period')?.focus();}
  if (el.id === 'scope') {

    Object.assign(review,{data:null,work:null,index:0,marking:null,assessmentId:null,view:'cards',queue:'submitted',queueAssessment:null,archived:false});
    state.menuOpen = false;
    Object.assign(practice,{manualDraft:null,recommendation:null,testView:'create',activeDraft:null,topicOverride:''});practice.answers=[];practice.data=null;practice.skill='minus';practice.homework=null;practice.filter='';
    game.world={};game.shop=false;game.profile=false;
    state.scope = Number(el.value);
    state.page = 'grades';
    Object.assign(journal,{data:null,period:'',pair:null,editing:null});
    state.classId = null;
    try { await loadDashboard(); } catch(error) { window.alert(error.message); }
  }
});
root.addEventListener('click',async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if(button.hasAttribute('data-demo-room-copy')){
    const panel=button.closest('.demo-room-panel'),field=panel.querySelector('[data-demo-share]'),status=panel.querySelector('[data-demo-room-feedback]');
    try{await navigator.clipboard.writeText(field.value);status.textContent='Ссылка скопирована.';}catch{field.focus();field.select();status.textContent='Ссылка выделена. Скопируйте её вручную.';}
    return;
  }
  if(button.dataset.demoRoomAction){
    const status=button.closest('.demo-room-panel')?.querySelector('[data-demo-room-feedback]');
    button.disabled=true;if(status)status.textContent='Подождите…';
    try{await changeDemoRoom(button.dataset.demoRoomAction);}catch(error){if(status)status.textContent=error.message;}finally{button.disabled=false;}
    return;
  }
  if(button.hasAttribute('data-close-pupil')){learnerCurrent=null;showDashboard();return;}
  if(button.dataset.pupilProfile){try{const initial=state.scope;const result=await api('learner-progress?scope='+Number(button.dataset.pupilScope)+'&student='+Number(button.dataset.pupilProfile));if(initial!==state.scope||state.page!=='classes')return;learnerCurrent=result;showDashboard();}catch(e){alert(e.message);}return;}
  if(button.dataset.profileScope||button.dataset.teacherScope){const id=Number(button.dataset.profileScope||button.dataset.teacherScope),dest=state.user.roles.find(r=>r.role==='teacher'&&r.id===id);if(!dest||id===state.scope)return;state.scope=id;state.classId=null;learnerCurrent=null;Object.assign(review,{data:null,work:null,assessmentId:null,queueAssessment:null,view:'cards',queue:'submitted',archived:false});Object.assign(practice,{data:null,manualDraft:null,recommendation:null,topicOverride:'',activeDraft:null,testView:'create',filter:'',homework:null});Object.assign(journal,{data:null,period:'',pair:null,editing:null});try{await loadDashboard();}catch(e){alert(e.message);}return;}
  if(button.hasAttribute('data-linear-fill')){const form=button.closest('form');form.elements.title.value='Линейные уравнения';form.elements.task.value=button.dataset.task;form.elements.criteria.value=button.dataset.criteria;return;}
  if(button.hasAttribute('data-return-work')){const reason=window.prompt('Что ученику нужно исправить?');if(!reason?.trim())return;try{await api(workUrl('works/'+review.work.id+'/return'),{reason});review.work=null;review.view='queue';review.queue='returned';review.data=await api(workUrl());showDashboard();notifySuccess('Работа возвращена','Ученик может загрузить исправление.');}catch(e){const status=root.querySelector('[data-work-status]');if(status)status.textContent=e.message;}return;}
  if(button.hasAttribute('data-ai-access-check')){
    const status=button.form.querySelector('.feedback');button.disabled=true;
    try{aiAccessInfo=await api('ai-access?scope='+state.scope,{});status.textContent=(aiAccessInfo.owner?'Личный режим':'Обычный режим')+' · '+aiAccessInfo.remaining+' из '+aiAccessInfo.limit+' запросов осталось.';}catch(e){status.textContent=e.message;}finally{button.disabled=false;}return;
  }
  if(button.hasAttribute('data-ai-access-clear')){
    aiAccessCode='';aiAccessInfo=null;try{sessionStorage.removeItem('school-ai-access');}catch{}
    const status=button.form.querySelector('.feedback');try{aiAccessInfo=await api('ai-access?scope='+state.scope,{},'');status.textContent='Обычный режим · '+aiAccessInfo.remaining+' запросов осталось.';}catch(e){status.textContent=e.message;}return;
  }
  if(button.dataset.testView){practice.testView=button.dataset.testView;showDashboard();return;}
  if(button.dataset.editorGoto!==undefined||button.hasAttribute('data-editor-prev')||button.hasAttribute('data-editor-next')){
    const form=button.closest('form[data-action="homework-edit"]');if(!form)return;
    const i=Number(form.dataset.step);editorStep(form,button.dataset.editorGoto!==undefined?Number(button.dataset.editorGoto):i+(button.hasAttribute('data-editor-next')?1:-1));return;
  }
  if(button.dataset.workView){review.view=button.dataset.workView;review.work=null;if(review.view==='queue'){review.queueAssessment=null;review.queue=review.data.works.some(w=>w.status==='submitted')?'submitted':review.data.works.some(w=>w.status==='draft')?'draft':'submitted';}showDashboard();return;}
  if(button.dataset.workArchive){review.archived=button.dataset.workArchive==='archived';showDashboard();return;}
  if(button.dataset.workQueue){review.queue=button.dataset.workQueue;showDashboard();return;}
  if(button.hasAttribute('data-queue-clear')){review.queueAssessment=null;showDashboard();return;}
  if(button.hasAttribute('data-work-refresh')){review.data=await api(workUrl());showDashboard();return;}
  if(button.dataset.assessmentOpen){review.view='queue';review.queueAssessment=Number(button.dataset.assessmentOpen);const rows=review.data.works.filter(w=>w.assessment_id===review.queueAssessment);review.queue=rows.some(w=>w.status==='submitted')?'submitted':rows.some(w=>w.status==='draft')?'draft':rows.some(w=>w.status==='returned')?'returned':'published';showDashboard();return;}
  if(button.dataset.assessmentPick){review.work=null;review.assessmentId=Number(button.dataset.assessmentPick);review.view='upload';showDashboard();root.querySelector('[data-shared-assessment]')?.focus();return;}
  if(button.dataset.assessmentClose){
    const reopen=button.dataset.closed==='true';
    if(!reopen&&!window.confirm('Закрыть карточку? Новые решения принимать больше нельзя. Уже загруженные работы и оценки останутся доступны.'))return;
    button.disabled=true;
    try{await api(workUrl(),{action:reopen?'reopen-assessment':'close-assessment',assessment_id:Number(button.dataset.assessmentClose)});review.data=await api(workUrl());if(!reopen&&review.assessmentId===Number(button.dataset.assessmentClose))review.assessmentId=null;showDashboard();}catch(e){window.alert(e.message);}finally{button.disabled=false;}return;
  }
  if(button.dataset.useSuggestedGrade!==undefined){
    rememberComment();if(!review.work?.grade_advice?.value){showDashboard();return;}
    const select=root.querySelector('[data-work-publish] select[name="value"]');
    if(select)select.value=button.dataset.useSuggestedGrade;
    return;
  }
  if(button.dataset.workRecommend!==undefined){
    const r=review.work?.recommendations?.[Number(button.dataset.workRecommend)];if(!r||r.assigned)return;
    const name=review.data?.students?.find(s=>s.id===r.student)?.name||'Ученик';
    const panel=button.closest('article'),count=Number(panel?.querySelector('[data-recommend-count]')?.value||r.count||5),difficulty=panel?.querySelector('[data-recommend-level]')?.value||r.difficulty;
    const scope=state.scope;state.page='tests';review.work=null;practice.testView='create';practice.recommendation={...r,name,scope,count,difficulty};practice.topicOverride='';
    try{await loadDashboard();if(state.scope!==scope)return;const form=root.querySelector('form[data-action="homework-generate"]');form?.scrollIntoView({block:'start'});form?.querySelector('[name="topic"]')?.focus({preventScroll:true});}catch(e){window.alert(e.message);}
    return;
  }
  if(button.dataset.clearRecommendation!==undefined){practice.recommendation=null;practice.topicOverride='';showDashboard();return;}
  if(button.dataset.testTopic!==undefined){
    practice.recommendation=null;practice.topicOverride=button.dataset.testTopic;practice.testView='create';state.page='tests';state.menuOpen=false;await loadDashboard();root.querySelector('form[data-action="homework-generate"] [name="topic"]')?.focus();return;
  }
  if(button.dataset.labPage){

    state.page='practice';state.menuOpen=false;lab.mode=button.dataset.labPage;lab.topic='';lab.quest=null;practice.homework=null;
    try{await loadDashboard();revealPracticeTop();}catch(error){window.alert(error.message);}return;
  }
  if(button.dataset.schoolRoom){
    const room=button.dataset.schoolRoom;
    state.page='school';state.menuOpen=false;game.shop=false;game.profile=false;game.preview=null;game.world.labPage=0;game.world.labSelected=null;
    button.disabled=true;
    try{
      if(practice.data?.introDone&&room!==practice.data.room)await updatePractice({action:'room',room});
      else {if(!practice.data?.introDone)game.world.pendingRoom=room;await loadDashboard();}
    }catch(error){state.page='today';showDashboard();window.alert(error.message);}finally{button.disabled=false;}
    return;
  }
  if(button.hasAttribute('data-ai-status-check')){
    const status=root.querySelector('[data-ai-status]');button.disabled=true;status.textContent='Проверяем доступ…';
    try{const x=await api('ai-status?scope='+state.scope,{});status.textContent=x.reachable?(x.modelAvailable?'Связь установлена · '+x.model:'Связь установлена, но выбранная модель недоступна.'):'Ключ не настроен.';}catch(error){status.textContent=error.message;}finally{button.disabled=false;}return;
  }
  if(button.dataset.workSkill){
    const row=practice.data?.assignments?.find(a=>String(a.sourceWork)===button.dataset.sourceWork&&a.target===button.dataset.workSkill);
    if(row&&practice.data?.labQuests?.some(q=>q.id==='a-'+row.id)){
      state.page='practice';state.menuOpen=false;lab.mode='errors';lab.quest='a-'+row.id;
      try{await loadDashboard();revealPracticeTop();}catch(error){window.alert(error.message);}return;
    }
    button.dataset.openSkill=button.dataset.workSkill;
  }
  if(button.dataset.openQuest){
    state.page='practice';state.menuOpen=false;lab.mode='errors';lab.quest=button.dataset.openQuest;
    try{await loadDashboard();revealPracticeTop();}catch(error){window.alert(error.message);}return;
  }
  if(button.matches('[data-open-skill],[data-open-case],[data-open-homework]')){
    const {openSkill,openCase,openHomework}=button.dataset;
    state.page='practice';state.menuOpen=false;practice.answers=[];lab.quest=null;
    if(openSkill){lab.mode='errors';const q=practice.data?.labQuests?.find(x=>x.skill===openSkill&&!x.demo&&!x.done);lab.quest=q?.id||null;}
    if(openCase){const entry=practice.data?.cases.find(row=>row.id===openCase);if(entry){lab.mode=entry.category;lab.topic=openCase;}}
    if(openHomework){lab.mode='homework';practice.homework=openHomework;}
    try {await loadDashboard();revealPracticeTop();}
    catch(error){window.alert(error.message);}
    return;
  }
  if(button.matches('[data-practice-repeat],[data-case-repeat],[data-poll-assign],[data-homework-back]')){
    if(button.hasAttribute('data-homework-back')){practice.homework=null;showDashboard();return;}
    button.disabled=true;
    try{
      if(button.dataset.practiceRepeat){practice.answers=[];await updatePractice({action:'start',skill:button.dataset.practiceRepeat});}
      else if(button.dataset.caseRepeat)await updatePractice({action:'case-repeat',case:button.dataset.caseRepeat});
      else await updatePractice({action:'pulse-assign',poll:button.dataset.pollAssign,group:button.dataset.group});
    }catch(error){window.alert(error.message);}finally{button.disabled=false;}
    return;
  }
  if(button.dataset.lab){
    lab.mode=button.dataset.lab;lab.topic='';lab.quest=null;practice.homework=null;
    showDashboard();
    if(['errors','overview'].includes(lab.mode))revealPracticeTop();
    else root.querySelector('[data-lab='+lab.mode+']')?.focus();
    return;
  }
  if(button.matches('[data-world-page]')){game.world.labPage=Number(button.dataset.worldPage);game.world.labSelected=null;showDashboard();return;}
  if(button.matches('[data-lab-room]')){
    if(button.disabled)return;button.disabled=true;
    game.shop=false;game.profile=false;game.preview=null;game.world.labSelected=null;game.world.labPage=0;
    try{await updatePractice({action:'room',room:button.dataset.labRoom});}catch(error){const feedback=root.querySelector('[data-practice-feedback]');if(feedback)feedback.textContent=error.message;}finally{button.disabled=false;}
    return;
  }
  if(button.hasAttribute('data-game-restart')) {
    if(button.disabled||!window.confirm('Начать игру заново? Герой, одежда и ремонт кабинетов будут сброшены. Потраченные на них очки вернутся. Оценки, работы и выполненные учебные задания сохранятся.'))return;
    button.disabled=true;
    const scope=state.scope;
    try {
      const result=await api('practice?scope='+scope,{action:'restart-game'});
      if(scope!==state.scope)return;
      stopHeroVoice();
      Object.assign(game,{voice:{},intro:0,room:'classroom',shop:false,profile:false,effect:false,target:null,preview:null,replay:false,world:{}});
      practice.data=result;state.page='school';state.menuOpen=false;showDashboard();
    } catch(error){window.alert(error.message);}finally{button.disabled=false;}
    return;
  }
  if(button.matches('[data-game-profile]')){
    game.profile=button.dataset.gameProfile==='open';game.shop=false;game.preview=null;showDashboard();return;
  }
  if(button.matches('[data-preview],[data-intro-replay]')){if(button.dataset.preview)game.preview=button.dataset.preview;else {game.replay=true;game.intro=0;game.shop=false;game.profile=false;}showDashboard();return;}
  if(button.matches('[data-game-room],[data-intro-next],[data-inspect]')) {
    if(button.dataset.inspect){game.target=button.dataset.inspect;game.effect=false;}
    else if(button.hasAttribute('data-intro-next')) game.intro++;
    else {
      game.shop=button.dataset.gameRoom==='shop';game.profile=false;game.preview=null;
      if(!game.shop) game.room=button.dataset.gameRoom;
      game.effect=false;
      game.target=null;
    }
    showDashboard();
    if(button.dataset.inspect) root.querySelector('[data-inspect='+game.target+']')?.focus({preventScroll:true});
    return;
  }
  if(button.matches('[data-buy],[data-equip],[data-pet],[data-intro-start],[data-pulse]')) {
    if(button.disabled)return;
    const {buy,equip,pet}=button.dataset;
    if(buy){const item=practice.data.itemsCatalog.find(row=>row.id===buy);if(!item||!window.confirm(item.name+' — '+item.cost+' очков знаний. Подтвердить?'))return;}
    if(button.hasAttribute('data-intro-start')&&game.replay){game.intro=0;game.replay=false;showDashboard();return;}
    if(equip||pet)game.preview=null;
    const input=buy?{action:'buy',item:buy}:equip?{action:'equip',item:equip}:pet?{action:'pet',pet}:
      button.hasAttribute('data-intro-start')?{action:'intro'}:{action:'pulse'};
    button.disabled=true;
    try { await updatePractice(input); }
    catch(error) {root.querySelector('[data-practice-feedback]').textContent=error.message;}
    finally {button.disabled=false;}
    return;
  }
  if(button.matches('.pupil-avatar-button')&&window.innerWidth>780){
    state.page='school';state.menuOpen=false;game.shop=false;game.profile=Boolean(practice.data?.introDone);game.preview=null;
    try{await loadDashboard();}catch(error){window.alert(error.message);}return;
  }
  if (button.matches('.sidebar-toggle,.menu-backdrop')) { toggleJournalMenu(); return; }
  if (button.closest('.review-shell') && button.matches('[data-work-back],[data-work-finding],[data-work-add],[data-work-remove],[data-work-clear],[data-work-mark],[data-work-mark-layer],[data-work-analyze]')) {
    await reviewClick(button,event);
    return;
  }
  if (button.dataset.workId) {
    try { await openWork(button.dataset.workId); } catch(error) { window.alert(error.message); }
    return;
  }
  if (button.dataset.page) {

    if(button.dataset.page==='school'&&state.page!=='school'){game.shop=false;game.profile=false;game.preview=null;}
    state.menuOpen = false;
    state.page = button.dataset.page;
    if(state.page==='practice'){lab.mode='overview';lab.quest=null;lab.topic='';}
    Object.assign(review,{work:null,index:0,marking:null});
    try { await loadDashboard(); if(state.page==='practice')revealPracticeTop(); } catch(error) { window.alert(error.message); }
  }
  if (button.id === 'show-registration' && button.getAttribute('aria-current') !== 'page') {
    showRegistration();
    root.querySelector('#show-registration').focus({preventScroll:true});
  }
  if (button.id === 'show-login' && button.getAttribute('aria-current') !== 'page') {
    showAuth();
    root.querySelector('#show-login').focus({preventScroll:true});
  }
  if (button.id === 'password-visibility') {
    const field = root.querySelector('#access-password');
    const show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    button.setAttribute('aria-pressed',String(show));
    button.setAttribute('aria-label',show?'Скрыть пароль':'Показать пароль');
  }
  if (button.dataset.classId) { state.classId = Number(button.dataset.classId); showDashboard(); }
  if (button.dataset.gradePair) {journal.pair=button.dataset.gradePair.split(':').map(Number);showDashboard();root.querySelector('[data-grade-back]')?.focus();}
  if (button.hasAttribute('data-grade-back')) {
    const pair = journal.pair?.join(':'); journal.pair=null;showDashboard();
    if (pair) root.querySelector(`[data-grade-pair="${pair}"]`)?.focus();
  }
  if (button.dataset.editGrade || button.hasAttribute('data-grade-cancel')) {
    journal.editing=Number(button.dataset.editGrade)||null;showDashboard();root.querySelector('.grade-entry input[name="title"]')?.focus();
  }
  if (button.id === 'logout') {

    stopHeroVoice();disposeWorld?.();disposeWorld=null;
    try { await api('logout',{}); aiAccessCode='';aiAccessInfo=null;try{sessionStorage.removeItem('school-ai-access');}catch{} state.scope=null; Object.assign(game,{intro:0,room:'classroom',shop:false,profile:false,effect:false,target:null,preview:null,replay:false,world:{}}); practice.answers=[]; practice.manualDraft=null;practice.recommendation=null; practice.data=null;practice.skill='minus';practice.homework=null;practice.filter='';lab.mode='overview';lab.topic='';lab.quest=null; state.menuOpen=false; state.page='grades'; Object.assign(review,{data:null,work:null,index:0,marking:null,assessmentId:null,view:'cards',queue:'submitted',queueAssessment:null,archived:false}); Object.assign(journal,{data:null,period:'',pair:null,editing:null}); showAuth(); }
    catch(error) { window.alert(error.message); }
  }
  if(button.dataset.switchDemo && state.config.demo) {
    const id=button.dataset.switchDemo;
    const message=button.closest('details')?.querySelector('[data-demo-feedback]')||root.querySelector('[data-demo-feedback]');
    const controls=[...root.querySelectorAll('[data-switch-demo]')];
    controls.forEach(b=>b.disabled=true);
    if(message)message.textContent='Переключаем роль…';
    try {
      await switchDemoRole(id);
    } catch(error) {if(message)message.textContent=error.message;}
    finally {controls.forEach(b=>b.disabled=false);}
    return;
  }
  if(button.hasAttribute('data-reset-demo')) {
    if(!window.confirm('Сбросить весь прогресс этого демонстрационного ученика: работы, оценки, ответы, очки, покупки и героя? Другие аккаунты и карточки заданий сохранятся. Отменить нельзя.')) return;
    try {
      practice.answers=[];
      Object.assign(game,{intro:0,room:'classroom',shop:false,profile:false,effect:false,target:null,preview:null,replay:false,world:{}});
      await updatePractice({action:'reset',confirm:true});
      Object.assign(review,{work:null,data:null,index:0,marking:null});practice.homework=null;lab.mode='overview';state.page='today';state.menuOpen=false;await loadDashboard();
      window.alert('Прогресс сброшен.');
    } catch(error) {window.alert(error.message);}
    return;
  }
  if (button.dataset.demo) {
    const controls=[...root.querySelectorAll('[data-demo]')],status=root.querySelector('[data-demo-login-feedback]');
    controls.forEach(b=>b.disabled=true);
    if(status)status.textContent='Входим в журнал…';
    try { await login({login:button.dataset.demo+(state.config.hostedDemo?'':'@example.com'),password:'SchoolDemo2026!'}); }
    catch(error) {
      if(status)status.textContent=error.status===401?'Не удалось сохранить вход. Откройте сайт в отдельной вкладке и выберите роль ещё раз (cookies должны быть разрешены).':error.message;
    }
    finally { controls.forEach(b=>b.disabled=false); }
  }
});
async function updatePractice(input) {
  const scope=state.scope;
  let result=await api('practice?scope='+scope,input);
  if(scope!==state.scope)return;
  if(input.action==='intro'&&game.world.pendingRoom){
    const room=game.world.pendingRoom;delete game.world.pendingRoom;
    if(room!==result.room){
      practice.data=result;
      try{result=await api('practice?scope='+scope,{action:'room',room});}catch(error){showDashboard();throw error;}
      if(scope!==state.scope)return;
    }
  }
  practice.data=result;
  game.effect=input.action==='buy'&&['board','books','desk','study','reading'].includes(input.item);
  if(input.action==='submit') practice.answers=[];

  showDashboard();
  return result;
}

root.addEventListener('submit',async (event) => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form,event.submitter));
  const button = event.submitter || form.querySelector('button');
  const status = form.querySelector('.feedback');
  if (form.getAttribute('aria-busy') === 'true') return;
  form.setAttribute('aria-busy','true');
  button.disabled = true;
  status.textContent = '';
  const label = button.querySelector('.button-label');
  const buttonTitle = label?.textContent;
  if (label) label.textContent = form.id === 'register' ? 'Отправляем заявку…' : 'Проверяем…';
  try {
    if(form.dataset.action==='ai-access'){
      const code=String(data.code||'').trim();
      if(!code)throw Error('Введите личный код.');
      aiAccessInfo=await api('ai-access?scope='+state.scope,{},code);
      aiAccessCode=code;try{sessionStorage.setItem('school-ai-access',code);}catch{}
      form.reset();status.textContent='Личный режим активирован · '+aiAccessInfo.remaining+' из '+aiAccessInfo.limit+' запросов осталось.';
    }else if(form.id==='demo-room-join'){
      const code=getDemoCode(data.code);
      if(!/^[a-f0-9]{32}$/i.test(code))throw new Error('Вставьте полную ссылку или код общей школы.');
      await changeDemoRoom('join',code.toLowerCase());
    } else if(form.dataset.action==='students'){
      const result=await api('students?scope='+state.scope,{name:data.name});
      await loadDashboard();
      const updated=root.querySelector('form[data-action="students"] .feedback');
      if(updated){updated.textContent='Ученик '+result.name+' добавлен в '+result.class_name+'. Логин: '+result.login+' · Пароль: '+result.password+'. Сохраните данные для входа.';updated.style.userSelect='text';}
    } else if(form.dataset.action==='pupil-quest'){
      await updatePractice({action:'lab-answer',mode:'practice',quest:form.dataset.quest,answer:Number(data.answer)});
      root.querySelector('.pupil-quest-detail')?.scrollIntoView({block:'nearest'});
    } else if (form.dataset.action==='practice-case') {
      const choices=Object.entries(data).filter(([name])=>name.startsWith('choice-')).map(([,value])=>Number(value));
      await updatePractice({action:data.hint==='yes'?'case-hint':'case',case:form.dataset.case,choices});
      if(data.hint==='yes') for(const input of root.querySelectorAll('.demo-lab input[name^=choice-]')) input.checked=choices.includes(Number(input.value));
    } else if (form.dataset.action==='practice-step') {
      const answers=[...practice.answers,Number(data.answer)];
      const skill=form.dataset.skill;
      const bank=practice.data.skills.find(s=>s.id===skill);
      if(answers.length===bank.questions.length) {
        await updatePractice({action:'submit',skill,answers});
      } else {
        practice.answers=answers;
        if(answers.length===1&&bank.attempt?.status!=='started')await updatePractice({action:'start',skill});else showDashboard();
      }
    } else if (form.dataset.action==='practice-assign') {
      await updatePractice({action:'assign',student:data.student,skill:data.skill});
      root.querySelector('[data-practice-feedback]').textContent='Практика назначена.';
    } else if (form.dataset.action==='practice-pulse') {
      await updatePractice({action:'answer',poll:form.dataset.poll,answer:Number(data.answer)});
    } else if(form.dataset.action==='case-assign'){
      await updatePractice({action:'assign-case',student:data.student,case:data.case});
      root.querySelector('[data-practice-feedback]').textContent='Тема назначена.';
    } else if(form.dataset.action==='pulse-create'){
      const question=data.question?.trim()?{question:data.question,options:[0,1,2].map(i=>data['option-'+i]),correct:Number(data.correct),reasons:[0,1,2].map(i=>data['reason-'+i])}:null;
      await updatePractice({action:'pulse',skill:data.skill,question});
    } else if(form.dataset.action==='propose-topic'){
      await updatePractice({action:'propose-topic',topic:data.topic});
    } else if(form.dataset.action==='case-generate'){
      const draft=await api('case-generate?scope='+state.scope,data);
      await updatePractice({action:'case-save',...draft});
    } else if(form.dataset.action==='case-edit'){
      const lines=Object.keys(data).filter(key=>/^text-\d+$/.test(key)).map(key=>key.slice(5)).map(i=>({text:data['text-'+i],target:data['target-'+i],wrong:data['wrong-'+i]==='on',explanation:data['explanation-'+i]}));
      await updatePractice({action:data.mode==='publish'?'case-publish':'case-save',id:form.dataset.case,title:data.title,lines,sources:data.sources.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),student:data.student,confirm:data.confirm==='on'});
    } else if(form.dataset.action==='homework-generate'){
      if(data.generator==='bank'){
        const skill=practice.data.skills?.find(s=>s.title.toLocaleLowerCase('ru-RU')===data.topic.trim().toLocaleLowerCase('ru-RU'));
        if(!skill)throw Error('Для готового набора выберите тему из списка. Для своей темы используйте ИИ или ручной ввод.');
        data.skill=skill.id;
      }
      if(data.generator==='manual'){
        practice.testView='drafts';practice.activeDraft=null;
        practice.manualDraft={id:null,sourceWork:Number(data.sourceWork)||null,sourceTopic:data.sourceTopic||null,recommendedStudent:Number(data.recommendedStudent)||null,title:data.topic.trim().slice(0,120),questions:Array.from({length:Number(data.count)},()=>({question:'',options:['','',''],correct:0,explanation:''}))};
        showDashboard();root.querySelector('[data-action="homework-edit"][data-homework=""]')?.scrollIntoView({block:'start'});
      }else{
        if(data.generator==='gigachat'&&form.dataset.privacyConfirmed!=='true'&&!window.confirm('Тема или конспект будут переданы GigaChat. Убедитесь, что там нет личных данных. Продолжить?'))return;
        const scope=state.scope;const draft=await api('homework-generate?scope='+scope,data);
        if(scope!==state.scope||state.page!=='tests'||!form.isConnected)return;
        const result=await api('practice?scope='+scope,{action:'homework-save',...draft,sourceWork:Number(data.sourceWork)||null,sourceTopic:data.sourceTopic,recommendedStudent:Number(data.recommendedStudent)||null});
        if(scope!==state.scope||state.page!=='tests')return;
        practice.data=result;practice.activeDraft=result.homeworks.filter(h=>h.status==='draft').at(-1)?.id;practice.testView='drafts';practice.recommendation=null;practice.manualDraft=null;showDashboard();
        root.querySelector('details[open] [data-action="homework-edit"]')?.scrollIntoView({block:'start',behavior:'smooth'});notifySuccess('Тест подготовлен','Проверьте вопросы и отправьте ученикам.');
      }
    } else if(form.dataset.action==='homework-edit'){
      if(!String(data.title||'').trim())throw Error('Введите название теста.');
      const invalid=[...form.querySelectorAll('[data-editor-question]')].findIndex((f,i)=>!data['remove-'+i]&&(!String(data['q-'+i]||'').trim()||[0,1,2].some(j=>!String(data['o-'+i+'-'+j]||'').trim())||new Set([0,1,2].map(j=>String(data['o-'+i+'-'+j]).trim())).size!==3));
      if(invalid>=0){editorStep(form,invalid);throw Error('Заполните вопрос и три разных ответа.');}
      if(data.mode==='publish'&&data.confirm!=='on')throw Error('Подтвердите проверку вопросов и правильных ответов.');
      const questions=Object.keys(data).filter(key=>/^q-\d+$/.test(key)).map(key=>key.slice(2)).filter(i=>!data['remove-'+i]).map(i=>({question:data['q-'+i],options:[0,1,2].map(j=>data['o-'+i+'-'+j]),correct:Number(data['c-'+i]),explanation:data['e-'+i]}));
      const extras=new FormData(form).getAll('extra_test_scope').map(Number);
      if(data.mode==='publish'&&extras.length&&data.student!=='all')throw Error('Для нескольких классов выберите «Весь класс».');
      let id=form.dataset.homework||null;
      if(!questions.length)throw Error('Оставьте хотя бы один вопрос.');
      if(!id){
        const result=await api('practice?scope='+state.scope,{action:'homework-save',title:data.title,questions,skill_id:data.skill_id||null,sourceWork:practice.manualDraft?.sourceWork,sourceTopic:practice.manualDraft?.sourceTopic,recommendedStudent:practice.manualDraft?.recommendedStudent});
        id=result.savedHomeworkId;if(!id)throw new Error('Не удалось определить сохранённый черновик');form.dataset.homework=id;practice.data=result;
      }
      const publish=data.mode==='publish',scopeId=state.scope;
      const result=await api('practice?scope='+scopeId,{action:publish?'homework-publish':'homework-save',id,title:data.title,questions,skill_id:data.skill_id||null,student:data.student,confirm:data.confirm==='on',...(publish&&extras.length?{destination_scopes:[scopeId,...extras]}:{})});
      if(state.scope!==scopeId||state.page!=='tests')return;
      practice.data=result;practice.testView=publish?'sent':'drafts';practice.activeDraft=null;practice.manualDraft=null;showDashboard();
      const delivery=result.delivery;
      notifySuccess(publish?'Тест отправлен':'Черновик сохранён',publish?(delivery?'Новых назначений: '+delivery.created+' · уже было: '+delivery.existing:'Результаты появятся во вкладке «Отправленные».'):'Откройте его позже во вкладке «Черновики».');
    } else if(form.dataset.action==='homework-step'){
      await updatePractice({action:'homework-step',mode:'practice',id:form.dataset.homework,step:Number(form.dataset.step),answer:Number(data.answer)});revealPracticeTop();
    } else if(form.dataset.action==='homework-submit'){
      const row=practice.data.homeworks.find(h=>h.id===form.dataset.homework);
      await updatePractice({action:'homework-submit',id:row.id,answers:row.questions.map((_,i)=>Number(data['answer-'+i]))});
    } else if (form.id === 'auth') {
      if (inviteToken) {
        const invitation = await api('invitation?token='+encodeURIComponent(inviteToken));
        await api('activate',{token:inviteToken,password:data.password});
        inviteToken = null;
        history.replaceState(null,'','/');
        await login({login:invitation.email,password:data.password});
      } else await login(data);
    } else if (form.id === 'register') {
      const result = await api('register',data);
      if (state.config.hostedDemo) showAccessResult('Заявка создана','Для подтверждения используйте ссылку ниже. Письмо не отправляется.',result.link);
      else showAccessResult('Проверьте почту','Если этот адрес доступен для регистрации, вы получите письмо со ссылкой для подтверждения. Проверьте также папку «Спам».',result.link);
    } else if (form.id === 'confirm-email') {
      await api('confirm-email',{token:confirmToken});
      history.replaceState(null,'','/');
      showAccessResult('Почта подтверждена','Заявка передана директору. Решение придёт на электронную почту.');
    } else if (form.matches('[data-work-publish]')) {
      rememberComment();
      const id=review.work.id;
      await api(workUrl('works/'+id+'/publish'),{value:data.value,confirm:data.confirm==='on',findings:review.work.findings});
      review.work=null;review.view='queue';review.queue='published';review.data=await api(workUrl());showDashboard();notifySuccess('Работа проверена','Оценка опубликована в журнале.');
    } else if (['assessment','assessment-update'].includes(form.dataset.action)) {
      const initialScope=state.scope;
      const hasPhoto=Boolean(data.task_photo_file?.size);
      const updating=form.dataset.action==='assessment-update';
      const original=review.data?.assessments?.find(a=>a.id===Number(data.assessment_id));
      if ((data.work_type==='control'||original?.work_type==='control')&&!String(data.task||'').trim()&&!hasPhoto&&!original?.task_photo)throw new Error('Введите условия или приложите фото контрольной.');
      const input={action:updating?'update-assessment':'create-assessment',assessment_id:data.assessment_id,work_type:data.work_type,title:data.title,task:data.task,criteria:data.criteria,...(!updating?{student_upload:data.student_upload==='on'}:{})};
      if(hasPhoto)input.task_photo=await encodeNotebook(data.task_photo_file);
      if(state.scope!==initialScope||state.page!=='works'||!form.isConnected)return;
      const destination=updating?state.user.roles.find(r=>r.id===state.scope):state.user.roles.find(r=>r.role==='teacher'&&r.id===Number(data.destination_scope)&&r.class_id===Number(data.destination_class));
      if(!destination||destination.role!=='teacher')throw Error('Выберите свой класс и предмет.');
      if(!updating){input.destination_scopes=[destination.id,...new FormData(form).getAll('extra_scope').map(Number).filter(id=>id!==destination.id)];}
      const result=await api(workUrl('works',destination.id),input);
      if(state.scope!==initialScope||state.page!=='works')return;
      review.assessmentId=result.assessment_id;
      review.work=null;review.view='cards';review.archived=false;
      if(destination.id!==initialScope){
        state.scope=destination.id;
        practice.data=null;practice.manualDraft=null;state.classId=null;
        Object.assign(journal,{data:null,period:'',pair:null,editing:null});
        await loadDashboard();
      }else{
        review.data=await api(workUrl());

        showDashboard();
      }
      notifySuccess(updating?'Условия сохранены':'Карточка работы отправлена',updating?'Изменения опубликованы.':`Новых классов: ${result.created?.length??1} · уже получили: ${result.existing?.length??0}`);
    } else if (form.dataset.action==='works') {
      const uploadScope=state.scope;
      const input = {...data};
      {
        const hasTaskPhoto = Boolean(data.task_photo_file?.size);
        if (data.work_type!=='homework' && !data.assessment_id && !String(data.task||'').trim() && !hasTaskPhoto) throw new Error('Введите условия заданий или прикрепите их фото.');
        if(['linear_no_errors','linear_one_error','linear_many_errors'].includes(data.linear_example)){const response=await fetch('/assets/linear-demo/'+data.linear_example+'.jpg');if(!response.ok)throw Error('Образец недоступен');const blob=await response.blob();input.photo=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не удалось прочитать образец'));reader.readAsDataURL(blob);});}else input.photo=await encodeNotebook(data.photo_file);
        delete input.linear_example;
        if (hasTaskPhoto) input.task_photo=await encodeNotebook(data.task_photo_file);
      }
      delete input.photo_file;
      delete input.task_photo_file;
      if(state.scope!==uploadScope||!form.isConnected||state.page!=='works')return;
      const result = await api(workUrl('works',uploadScope),input);
      if(state.scope===uploadScope&&state.page==='works'&&form.isConnected){review.data=await api(workUrl());review.work=null;review.assessmentId=null;review.view=state.data.scope.role==='teacher'?'queue':'cards';review.queue=result.status==='draft'?'draft':'submitted';showDashboard();notifySuccess('Решение успешно загружено',state.data.scope.role==='teacher'?'Работа в очереди проверки.':'Учитель получил вашу работу.');}
    } else {
      const result = await api(form.dataset.action+'?scope='+state.scope,data);
      if (form.dataset.action==='grades') {
        journal.editing=null;
        if (journal.period && !data.date.startsWith(journal.period)) journal.period='';
      }
      await loadDashboard();
      const updated = form.dataset.request
        ? root.querySelector(`[data-request-result="${form.dataset.request}"]`)
        : root.querySelector(`form[data-action="${form.dataset.action}"] .feedback`);
      if (result.link) {
        updated.append('Ссылка-приглашение: ');
        appendLink(updated,result.link,'Открыть активацию');
      } else if (result.notificationFailed) {
        updated.textContent = 'Решение сохранено. Письмо можно отправить повторно.';
      } else updated.textContent = result.sent ? 'Письмо с приглашением отправлено' : 'Сохранено';
    }
  } catch(error) { status.textContent = error.message; }
  finally {
    button.disabled = false;
    form.removeAttribute('aria-busy');
    if (label) label.textContent = buttonTitle;
  }
});

async function openWork(id) {
  const pageScope = state.scope;
  const [work,data] = await Promise.all([api(workUrl('works/'+id)),api(workUrl())]);
  if (state.page!=='works' || state.scope!==pageScope) return;
  Object.assign(review,{work,data,index:0,marking:null});

  showDashboard();
}

function invalidateGrade(){
  if(review.work?.grade_advice){review.work.grade_advice={value:null,reason:'Список ошибок изменён учителем. Выберите итоговую отметку по обновлённым замечаниям.'};review.work.review_checks=[];review.work.suggested_value=null;}
}
function rememberComment() {
  const comment = root.querySelector('[data-finding-comment]');
  const finding=review.work?.findings[review.index];
  if(comment&&finding)finding.comment=comment.value;
  const topic=root.querySelector('[data-finding-topic]');if(topic&&finding)finding.skill=topic.value;
  const task=root.querySelector('[data-finding-task]');if(task&&finding&&finding.task!==task.value){finding.task=task.value;invalidateGrade();}
  const kind=root.querySelector('[data-finding-kind]');
  if(kind&&finding&&finding.kind!==kind.value){finding.kind=kind.value;invalidateGrade();}
  const skill=root.querySelector('[data-finding-skill]');
  if(skill&&finding){finding.skill_id=skill.value||null;if(skill.value)finding.skill=skill.selectedOptions[0].textContent;}
}

let rectangleGesture=null;
const markPoint=(e,el)=>{
  const b=el.getBoundingClientRect(), clamp=n=>Math.min(1,Math.max(0,n));
  return [clamp((e.clientX-b.left)/b.width),clamp((e.clientY-b.top)/b.height)];
};
const markBox=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])];
root.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-work-mark-layer]');
  if(!el||!review.marking||!e.isPrimary||e.button!==0)return;
  e.preventDefault();rememberComment();
  rectangleGesture={el,id:e.pointerId,start:markPoint(e,el),work:review.work?.id,index:review.index};
  el.setPointerCapture(e.pointerId);
});
root.addEventListener('pointermove',e=>{
  const g=rectangleGesture;if(!g||g.id!==e.pointerId||!g.el.isConnected)return;
  const [x,y,w,h]=markBox(g.start,markPoint(e,g.el)),band=g.el.querySelector('.mark-rubberband');
  band.hidden=false;Object.assign(band.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
});
root.addEventListener('pointerup',e=>{
  const g=rectangleGesture;if(!g||g.id!==e.pointerId)return;rectangleGesture=null;
  if(!g.el.isConnected||review.work?.id!==g.work||review.index!==g.index)return;
  const b=markBox(g.start,markPoint(e,g.el));g.el.querySelector('.mark-rubberband').hidden=true;
  if(b[2]<.01||b[3]<.01)return;
  review.work.findings[g.index].box=b;review.marking=null;showDashboard();
});
root.addEventListener('pointercancel',e=>{if(rectangleGesture?.id===e.pointerId){rectangleGesture.el.querySelector('.mark-rubberband').hidden=true;rectangleGesture=null;}});
async function reviewClick(button,event) {
  rememberComment();
  const findings = review.work.findings;
  const match = (key) => button.hasAttribute('data-work-'+key);
  if (match('analyze')) {
    const status=root.querySelector('[data-work-status]');
    const live=button.dataset.reviewMode==='gigachat';
    if(!live&&review.work.key_available&&review.work.findings.length&&!window.confirm('Заменить текущие замечания результатом сверки с ключом?'))return;
    if(!review.work.example&&(live||!review.work.key_available)&&!window.confirm('Фото решения, фото условий и введённый текст (если есть) будут переданы GigaChat для анализа. Убедитесь, что имя, школа, класс и другие личные данные скрыты. Продолжить?'))return;
    const controls=[...root.querySelectorAll('.review-shell [data-work-analyze],.review-shell [data-work-publish] button')];controls.forEach(b=>b.disabled=true);

    const originalLabel=button.textContent;button.textContent='Проверяем…';
    status.textContent=!live&&(review.work.example||review.work.key_available)?'Сверяем с ключом…':'GigaChat проверяет фото. Это может занять до минуты. При пустом результате проводится повторная сверка.';
    const id=review.work.id;
    const scope=state.scope;
    try {
      await api(workUrl('works/'+id+'/analyze'),{confirmPrivacy:true,mode:live?'gigachat':'catalog'});
      if (state.scope===scope && review.work?.id===id){await openWork(id);const feedback=root.querySelector('[data-work-status]');if(feedback)feedback.textContent=review.work.findings.length?'Проверка завершена · замечаний: '+review.work.findings.length+'. Проверьте их перед публикацией.':review.work.model==='catalog'?'По ключу ошибок нет. Подтвердите результат.':'Проверка завершена. Замечаний нет в ответе ИИ; необходима сверка учителем.';}
    } catch (error) {status.textContent=error.message;} finally {controls.forEach(b=>b.disabled=false);button.textContent=originalLabel;}
    return;
  }
  if (match('back')) {if(review.work?.status)review.queue=review.work.status;review.work=null;review.view='queue';}
  if (match('finding')) review.index=Number(button.dataset.workFinding);
  if (match('add')||match('remove'))invalidateGrade();
  if (match('add')) review.index=findings.push({task:'',skill:'',kind:'manual',comment:'',box:null})-1;
  if (match('remove')) {
    findings.splice(review.index,1);
    review.index=Math.max(0,Math.min(review.index,findings.length-1));
  }
  if (match('clear')) findings[review.index].box=null;
  review.marking=match('mark')&&!review.marking?[]:null;
  showDashboard();
  if (match('add')) root.querySelector('[data-finding-comment]')?.focus();
}

function appendLink(parent,href,title) {
  const link = document.createElement('a');
  const destination=new URL(href,location.origin);
  if(state.config?.demoRoom&&destination.origin===location.origin)destination.hash='demo='+state.config.demoRoom;
  link.href = destination.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = title;
  parent.append(' ',link);
}

let inviteToken = new URLSearchParams(location.search).get('invite');
const confirmToken = new URLSearchParams(location.search).get('confirm');
try {
  let teamError=null;
  const incomingCode=new URLSearchParams(location.hash.slice(1)).get('demo');
  if(incomingCode){
    try{await api('demo-room',{action:'join',code:incomingCode.toLowerCase()});}
    catch(error){teamError=error.message;}
    history.replaceState(null,'',location.pathname+location.search);
  }
  state.config = await api('config');
  if(teamError){showAuth();const info=root.querySelector('[data-demo-room-feedback]');if(info){info.textContent=teamError;info.closest('details').open=true;}}
  else if (inviteToken) showAuth(await api('invitation?token='+encodeURIComponent(inviteToken)));
  else if (confirmToken) showConfirmation();
  else {
    try { await loadDashboard(); }
    catch(error) { if (error.status !== 401) throw error; showAuth(); }
  }
} catch(error) {
  root.innerHTML = `<section class="panel problem"><h1>Не удалось открыть журнал</h1><p>${html(error.message)}</p><a href="/">На главную</a></section>`;
}

