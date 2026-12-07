import {casesPanel} from './cases-ui.js';
import {gameSchool} from './game-school.js';
import {practicePanel,practiceStatus} from './practice-ui.js';
import { worksPanel, encodeNotebook } from './works-ui.js';
import { gradebookPanel, periodSelect } from './gradebook-ui.js';

const root = document.querySelector('#app');
const html = (str) => String(str ?? '').replace(/[&<>"']/g,(char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const state = {config:null,user:null,scope:null,data:null,page:'today',menuOpen:false,classId:null,requests:[],testMail:[]};
const journal = {data:null,period:'',pair:null,editing:null};
const review = {data:null,work:null,index:0,marking:null};
const workUrl = (path='works') => path+'?scope='+state.scope;
const lab={mode:"history",topic:""};
const practice={data:null,answers:[]};
const game={intro:0,room:'classroom',shop:false,effect:false,target:null};
const navIcons = {
  diagnosis:'M3 19h18M6 15V9m6 6V5m6 10v-4',
  practice:'M13 2 4 14h7l-1 8 10-12h-7z',
  school:'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
  today:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',
  works:'M7 3h7l4 4v14H7zM10 12l2 2 4-4',
  grades:'M3 19h18M6 15V9m6 6V5m6 10v-4',
  classes:'M3 20v-3a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v3M16 13h1a4 4 0 0 1 4 4v3M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm4-3a3 3 0 0 1 0 6',
  subjects:'M3 5a8 8 0 0 1 9 2 8 8 0 0 1 9-2v14a8 8 0 0 0-9 2 8 8 0 0 0-9-2V5Zm9 2v14',
  accounts:'M4 20v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  requests:'M6 3h8l4 4v14H6zM9 12h6m-6 4h6',
  mail:'M3 5h18v14H3zM3 6l9 7 9-7',
};
const journalIcon = (key) => '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="'+navIcons[key]+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const demos = {director:'Директор',deputy:'Завуч',teacher:'Учитель',student:'Ученик · Саша',polina:'Ученик · Полина'};
const roleLabel = (role) => state.config.roleNames[role.role] +
  [role.class_name,role.subject_name].filter(Boolean).map((text) => ' · '+text).join('');

async function api(path, data) {
  const response = await fetch('/api/'+path,data === undefined ? {} : {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error),{status:response.status});
  return result;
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

function showAuth(invitation) {
  accessShell(`<h1>${invitation ? 'Создайте пароль' : 'Вход в журнал'}</h1>
    ${invitation ? `<p class="access-description">${html(invitation.name)} · ${html(invitation.email)}</p>` : ''}
    <form id="auth" class="access-form">${invitation ? '' : '<label><span class="access-field-label">Логин или почта</span><input name="login" required autocomplete="username" placeholder="Логин или почта"></label>'}
    <label class="access-field-label" for="access-password">Пароль</label><div class="password-field"><input id="access-password" name="password" type="password" required autocomplete="${invitation ? 'new-password' : 'current-password'}" ${invitation ? 'minlength="12" placeholder="Минимум 12 символов"' : 'placeholder="Пароль"'}><button type="button" id="password-visibility" aria-label="Показать пароль" aria-pressed="false">${eyeIcon}</button></div>
    ${accessButton(invitation ? 'Активировать аккаунт' : 'Войти')}${note}</form>
    ${state.config.demo && !invitation ? `<div class="demo"><p class="eyebrow">Войти в демо</p><div>
      ${Object.entries(demos).map(([id,label]) => `<button class="secondary" data-demo="${id}">${label}</button>`).join('')}
    </div></div>` : ''}`,invitation ? 'invite' : 'login');
}

function showRegistration() {
  accessShell(`<h1>Регистрация</h1>
    <form id="register" class="access-form">
      <label><span class="access-field-label">Имя и фамилия</span><input name="name" autocomplete="name" minlength="2" maxlength="100" placeholder="Имя и фамилия" required></label>
      <label><span class="access-field-label">Электронная почта</span><input type="email" name="email" autocomplete="email" maxlength="254" placeholder="Электронная почта" required></label>
      ${accessButton('Подать заявку')}${note}
    </form><p class="access-steps">Подтвердите почту и дождитесь решения директора.</p>`,'register');
}

function showConfirmation() {
  accessShell(`<h1>Подтвердите почту</h1><p class="access-description">После подтверждения заявка поступит директору.</p>
    <form id="confirm-email" class="access-form">${accessButton('Подтвердить адрес')}${note}</form>`,'confirm');
}

function showAccessResult(title,description,link) {
  accessShell(`<span class="access-status" aria-hidden="true">✓</span><h1 tabindex="-1">${title}</h1><p class="access-description">${description}</p>
    <p class="result-link"><a href="/">Вернуться ко входу</a></p><p class="demo-result"></p>`,'result');
  if (link) appendLink(root.querySelector('.demo-result'),link,'Открыть демо-подтверждение');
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

function testMailPanel() {
  const kinds = {
    invite:'Приглашение в школьный журнал',
    registration_received:'Заявка получена — подтвердите почту',
    registration_approved:'Заявка одобрена — создайте пароль',
    registration_rejected:'Заявка отклонена'
  };
  const messages = state.testMail.map((message) => `<article class="request-card">
    <div class="request-head"><div><h3>${html(kinds[message.kind])}</h3>
    <p class="muted">Получатель · ${html(message.recipient)}</p></div>
    <time class="muted" datetime="${new Date(message.created_at).toISOString()}">${html(new Date(message.created_at).toLocaleString('ru-RU'))}</time></div>
    ${message.link ? `<p><a href="${html(message.link)}" target="_blank" rel="noopener noreferrer">${message.kind==='registration_received'?'Открыть подтверждение':'Открыть активацию'}</a></p>` : ''}
    </article>`).join('');
  return box('Тестовые письма','Письма сохраняются здесь и доступны директору.',
    `<button class="secondary" data-page="mail">Обновить список</button>
    <div class="request-list">${messages || '<p class="muted">Пока писем нет.</p>'}</div>`);
}

function showDashboard() {
  const {account,roles} = state.user;
  const {classes,subjects,accounts,scope} = state.data;
  const director = scope.role === 'director';
  const manage = director || scope.role === 'deputy';
  const student = scope.role === 'student';
  const gradeTab = student?'Мои оценки':manage?'Оценки по школе':scope.role==='homeroom'?'Оценки класса':'Журнал оценок';
  const tabs = student ? {grades:gradeTab,classes:'Мой класс'} : {grades:gradeTab,classes:'Классы',subjects:'Предметы',accounts:manage?'Аккаунты':'Ученики'};
  if (['teacher','student'].includes(scope.role)) tabs.works = student?'Мои работы':'Проверка работ';
  const sections = {today:'Сегодня',...tabs,...(student?{practice:'Практика',school:'Моя школа'}:scope.role==='teacher'?{diagnosis:'Разбор класса'}:{})};
  Object.assign(tabs,sections);
  if (director) tabs.requests = 'Заявки';
  if (director && state.config.testMail) tabs.mail = 'Письма';
  const current = Object.hasOwn(tabs,state.page) ? state.page : 'grades';
  const roleOptions = roles.map((role) => `<option value="${role.id}" ${role.id===scope.id?'selected':''}>${html(roleLabel(role))}</option>`).join('');
  const accountRows = accounts.map((person) => `<tr><td><strong>${html(person.name)}</strong></td><td>${html(person.login || '—')}</td><td>${person.assignments.map((role) => `<span class="pill">${html(roleLabel(role))}</span>`).join(' ') || '—'}</td></tr>`).join('');
  const accountsPanel = box(tabs.accounts,'Роли и учебные назначения',`<div class="scroll"><table><thead><tr><th>Имя</th><th>Логин</th><th>Роли</th></tr></thead><tbody>${accountRows || '<tr><td colspan="3">Записей пока нет</td></tr>'}</tbody></table></div>`);
  let content = current === 'grades' ? gradebookPanel(journal.data,scope,journal,html) : '';
  if (current === 'grades' && student) content += practiceStatus(practice.data,html);
  if (current === 'works') content = worksPanel(review,scope,subjects,html);

  if (current === 'today') {
    content = `<div class="mock-home"><img class="mock-cats" src="/assets/today-cats.webp" alt="">
      <section class="panel mock-skill"><div class="mock-tile">${journalIcon(student?'practice':'works')}</div><div>
      <h2>${student?'Минус перед скобками':'Работы класса'}</h2><p class="muted">${html(student?'Алгебра · Пример навыка':scope.subject_name||roleLabel(scope))}</p></div>
      <button type="button" class="mock-primary" data-page="${student?'practice':tabs.works?'works':'grades'}">${student?'Открыть практику':tabs.works?'Открыть работы':'Открыть журнал'} <span aria-hidden="true">›</span></button></section>
      <button class="mock-link secondary" type="button" data-page="${tabs.works?'works':'grades'}">${journalIcon('works')}<span><strong>Последние работы</strong><small>Открыть список</small></span><b aria-hidden="true">›</b></button>
      ${student?'<button class="mock-link secondary" type="button" data-page="school">'+journalIcon('school')+'<span><strong>Моя школа</strong><small>★ '+(practice.data?.balance||0)+' очков знаний</small></span><b aria-hidden="true">›</b></button>':''}</div>`;
  }
  if(current==='school' && practice.data) content=gameSchool(practice.data,html,game);
  if (['practice','diagnosis'].includes(current)) content=practicePanel(current,practice.data,practice.answers,html);
  if(current==='practice') content=casesPanel(practice.data,lab,html)+(lab.mode==='algebra'?content:'');
  if (current === 'classes') {
    content = box(student?'Мой класс':'Классы школы',html(scope.subject_name ? 'Предмет: '+scope.subject_name : account.school),
      `<div class="class-grid">${classes.map((group) => {
        const count = accounts.filter((person) => person.assignments.some((role) => role.role==='student' && role.class_id===group.id)).length;
        return `<article><span class="eyebrow">Класс</span><strong>${html(group.name)}</strong>${student?'':`<span class="muted">Учеников: ${count}</span><button class="secondary" data-class-id="${group.id}">Список</button>`}</article>`;
      }).join('') || '<p>Классов пока нет</p>'}</div>`);
    const group = classes.find((item) => item.id === state.classId);
    if (group && !student) {
      const roster = accounts.filter((person) => person.assignments.some((role) => role.role==='student' && role.class_id===group.id));
      content += box('Ученики · '+html(group.name),'Состав класса',`<ul class="items">${roster.map((person) =>
        `<li>${html(person.name)}</li>`).join('') || '<li>В классе пока нет учеников</li>'}</ul>`);
    }
    if (manage) content += form('Добавить класс','Например, 7В или 10А','classes','<label>Название<input name="name" maxlength="80" placeholder="7В" required></label>','Создать класс');
  }
  if (current === 'subjects') {
    content = box('Предметы','Доступные предметы',`<ul class="items">${subjects.map((subject) => `<li>${html(subject.name)}</li>`).join('') || '<li>Список пока пуст</li>'}</ul>`);
    if (manage) content += form('Добавить предмет','Предмет появится в списке при назначении учителя','subjects','<label>Название<input name="name" maxlength="80" placeholder="Геометрия" required></label>','Создать предмет');
  }
  if (current === 'accounts') {
    content = accountsPanel;
    if (director) content += `<div class="forms">${form('Пригласить в школу',state.config.smtp?'Получатель задаст пароль по ссылке из письма.':'В демо ссылка появится после создания приглашения.', 'invitations',
      '<label>Имя<input name="name" required></label><label>Электронная почта<input name="email" type="email" required></label>'+roleFields(),'Создать приглашение')}
      ${form('Назначить ещё одну роль','Один сотрудник может совмещать несколько назначений.', 'assignments',select('account_id','Аккаунт',accounts)+roleFields(),'Назначить')}</div>`;
  }
  if (current === 'requests') content = registrationPanel();
  if (current === 'mail') content = testMailPanel();
  const period = current==='grades' && journal.data ? periodSelect(journal.data.grades,journal.period,html) : '';
  root.innerHTML = `<div class="workspace${state.menuOpen?' menu-open':''}">
    <aside class="workspace-sidebar" aria-label="Боковая панель">
      <div class="brand"><span class="mark" aria-hidden="true">${accessIcon}</span><strong>Школа: <span>Перезагрузка</span></strong></div>
      <nav id="journal-navigation" aria-label="Разделы журнала">${Object.entries({...sections,...tabs}).map(([key,title]) =>
        `<button class="${current===key?'active':''}" aria-label="${title}" title="${title}" ${current===key?'aria-current="page"':''} data-page="${key}">${journalIcon(key)}<span>${title}</span></button>`).join('')}</nav>
      <div class="sidebar-context" id="journal-context">
        <label class="scope-control">Роль и назначение<select id="scope" aria-label="Роль и назначение">${roleOptions}</select></label>
        ${period}
      </div>
      <div class="workspace-mascots"><img src="/assets/cats.png" alt=""></div>
      <div class="sidebar-profile">
        <span class="profile-avatar" aria-hidden="true">${html(account.name.slice(0,1))}</span>
        <span class="sidebar-name">${html(account.name)}</span>
        <button class="sidebar-logout" type="button" id="logout" aria-label="Выйти" title="Выйти"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 5H5v14h5m5-12 5 5-5 5m5-5H9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
    </aside>
    ${state.menuOpen?'<button type="button" class="menu-backdrop secondary" aria-label="Закрыть меню"></button>':''}
    <div class="workbody"><header><h1>${tabs[current]}</h1>${student?'<button type="button" class="sidebar-toggle mock-profile secondary" aria-label="Профиль и настройки" aria-expanded="'+state.menuOpen+'">'+journalIcon('accounts')+'</button>':'<img class="journal-header-cats" src="/assets/cats.png" alt="">'}</header>
    <div class="content" id="journal-content">${content}</div></div>
    <nav class="mobile-journal-nav" aria-label="Основные разделы">
      ${(student?[['today','Сегодня'],['grades','Журнал'],['practice','Практика'],['school','Школа']]:[['today','Сегодня'],[tabs.works?'works':'grades',tabs.works?'Работы':'Журнал'],[tabs.diagnosis?'diagnosis':'classes','Класс']]).map(([key,label])=>
        `<button type="button" data-page="${key}" ${current===key?'aria-current="page"':''}>${journalIcon(key)}<span>${label}</span></button>`).join('')}
      ${student?'':`<button type="button" class="sidebar-toggle" aria-expanded="${state.menuOpen}" aria-controls="journal-navigation journal-context"><span class="mobile-more-icon" aria-hidden="true">•••</span><span>Ещё</span></button>`}
    </nav></div>`;
  root.querySelectorAll('select[name="role"]').forEach(syncFields);
}

function syncFields(selectBox) {
  const form = selectBox.form;
  for (const [part,visible] of [['class',['teacher','homeroom','student'].includes(selectBox.value)],['subject',selectBox.value==='teacher']]) {
    const field = form.querySelector('[data-'+part+']');
    field.hidden = !visible;
    field.querySelector('select').disabled = !visible;
  }
}
async function loadDashboard() {
  state.user = await api('me');
  const role = state.user.roles.find((value) => value.id === state.scope) || state.user.roles[0];
  state.scope = role.id;
  state.data = await api('overview?scope='+state.scope);
  if (role.role==='student'||state.page==='diagnosis') practice.data=await api('practice?scope='+state.scope);
  if (state.page === 'works') review.data = await api(workUrl());
  if (state.page === 'grades') journal.data = await api('grades?scope='+state.scope);
  if (state.page === 'requests' && role.role === 'director') {
    state.requests = await api('registrations?scope='+state.scope);
  }
  if (state.page === 'mail' && role.role === 'director' && state.config.testMail) {
    state.testMail = await api('test-mail?scope='+state.scope);
  }
  showDashboard();
}
async function login(credentials) {
  await api('login',credentials);
  await loadDashboard();
}

function toggleJournalMenu() {
  state.menuOpen = !state.menuOpen;
  showDashboard();
  root.querySelector(state.menuOpen?'#journal-navigation button':'.sidebar-toggle')?.focus();
}

root.addEventListener('keydown',(event) => {
  if (event.key==='Escape' && state.menuOpen && root.querySelector('.sidebar-toggle')?.getClientRects().length) {
    toggleJournalMenu();
    root.querySelector('.sidebar-toggle').focus();
  }
});

root.addEventListener('change',async (event) => {
  const el = event.target;
  if(el.id==='lab-topic'){lab.topic=el.value;showDashboard();root.querySelector('#lab-topic')?.focus();return;}
  if (el.name === 'role') syncFields(el);
  if (el.id === 'grade-period') {journal.period=el.value;showDashboard();root.querySelector('#grade-period')?.focus();}
  if (el.id === 'scope') {
    Object.assign(review,{data:null,work:null,index:0,marking:null});
    state.menuOpen = false;
    practice.answers=[];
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
  if(button.dataset.lab){
    lab.mode=button.dataset.lab;
    showDashboard();
    root.querySelector('[data-lab='+lab.mode+']')?.focus();
    return;
  }
  if(button.matches('[data-game-room],[data-intro-next],[data-inspect]')) {
    if(button.dataset.inspect){game.target=button.dataset.inspect;game.effect=false;}
    else if(button.hasAttribute('data-intro-next')) game.intro++;
    else {
      game.shop=button.dataset.gameRoom==='shop';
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
    const input=buy?{action:'buy',item:buy}:equip?{action:'equip',item:equip}:pet?{action:'pet',pet}:
      button.hasAttribute('data-intro-start')?{action:'intro'}:{action:'pulse'};
    button.disabled=true;
    try { await updatePractice(input); }
    catch(error) {root.querySelector('[data-practice-feedback]').textContent=error.message;}
    finally {button.disabled=false;}
    return;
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
    state.menuOpen = false;
    state.page = button.dataset.page;
    Object.assign(review,{work:null,index:0,marking:null});
    try { await loadDashboard(); } catch(error) { window.alert(error.message); }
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
    try { await api('logout',{}); state.scope=null; Object.assign(game,{intro:0,room:'classroom',shop:false,effect:false,target:null}); practice.answers=[]; state.menuOpen=false; state.page='grades'; Object.assign(review,{data:null,work:null,index:0,marking:null}); Object.assign(journal,{data:null,period:'',pair:null,editing:null}); showAuth(); }
    catch(error) { window.alert(error.message); }
  }
  if(button.dataset.switchDemo && state.config.demo) {
    const id=button.dataset.switchDemo;
    try {
      await api('login',{login:id+(state.config.hostedDemo?'':'@example.com'),password:'SchoolDemo2026!'});
      state.scope=null;
      practice.answers=[];
      Object.assign(game,{intro:0,room:'classroom',shop:false,effect:false,target:null});
      await loadDashboard();
    } catch(error) {root.querySelector('[data-demo-feedback]').textContent=error.message;}
    return;
  }
  if(button.hasAttribute('data-reset-demo')) {
    if(!window.confirm('Сбросить очки, покупки, героя и результаты практики этого тестового ученика?')) return;
    try {
      practice.answers=[];
      Object.assign(game,{intro:0,room:'classroom',shop:false,effect:false,target:null});
      await updatePractice({action:'reset'});
      root.querySelector('[data-demo-feedback]').textContent='Прогресс сброшен.';
    } catch(error) {root.querySelector('[data-demo-feedback]').textContent=error.message;}
    return;
  }
  if (button.dataset.demo) {
    button.disabled = true;
    try { await login({login:button.dataset.demo+'@example.com',password:'SchoolDemo2026!'}); }
    catch(error) { root.querySelector('.feedback').textContent=error.message; }
    finally { button.disabled = false; }
  }
});
async function updatePractice(input) {
  const scope=state.scope;
  const result=await api('practice?scope='+scope,input);
  if(scope!==state.scope)return;
  practice.data=result;
  game.effect=input.action==='buy'&&['board','books','desk'].includes(input.item);
  if(input.action==='submit') practice.answers=[];
  showDashboard();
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
    if (form.dataset.action==='practice-case') {
      const choices=Object.entries(data).filter(([name])=>name.startsWith('choice-')).map(([,value])=>Number(value));
      await updatePractice({action:data.hint==='yes'?'case-hint':'case',case:form.dataset.case,choices});
      if(data.hint==='yes') for(const input of root.querySelectorAll('.demo-lab input[name^=choice-]')) input.checked=choices.includes(Number(input.value));
    } else if (form.dataset.action==='practice-step') {
      const answers=[...practice.answers,Number(data.answer)];
      if(answers.length===practice.data.questions.length) {
        await updatePractice({action:'submit',answers});
      } else {
        practice.answers=answers;
        showDashboard();
      }
    } else if (form.dataset.action==='practice-assign') {
      await updatePractice({action:'assign',student:data.student});
      root.querySelector('[data-practice-feedback]').textContent='Практика назначена.';
    } else if (form.dataset.action==='practice-pulse') {
      await updatePractice({action:'answer',answer:Number(data.answer)});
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
      if (state.config.testMail) {
        showAccessResult('Заявка создана','Тестовое письмо доступно директору в разделе «Письма».',result.link);
      } else {
        showAccessResult('Проверьте почту','Если этот адрес доступен для регистрации, вы получите письмо со ссылкой для подтверждения. Проверьте также папку «Спам».',result.link);
      }
    } else if (form.id === 'confirm-email') {
      await api('confirm-email',{token:confirmToken});
      history.replaceState(null,'','/');
      showAccessResult('Почта подтверждена','Заявка передана директору. Решение придёт на электронную почту.');
    } else if (form.matches('[data-work-publish]')) {
      rememberComment();
      const id=review.work.id;
      await api(workUrl('works/'+id+'/publish'),{value:data.value,confirm:data.confirm==='on',findings:review.work.findings});
      await openWork(id);
    } else if (form.dataset.action==='works') {
      const input = data.example==='true' ? {example:true,student_id:data.student_id}
        : {...data,photo:await encodeNotebook(data.photo_file)};
      delete input.photo_file;
      const result = await api(workUrl(),input);
      await openWork(result.id);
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
        updated.append('Демо-приглашение: ');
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

function rememberComment() {
  const comment = root.querySelector('[data-finding-comment]');
  if (comment && review.work.findings[review.index]) review.work.findings[review.index].comment=comment.value;
}

async function reviewClick(button,event) {
  rememberComment();
  const findings = review.work.findings;
  const match = (key) => button.hasAttribute('data-work-'+key);
  if (match('analyze')) {
    const status=root.querySelector('[data-work-status]');
    button.disabled=true;
    status.textContent='GigaChat готовит разбор…';
    const id=review.work.id;
    const scope=state.scope;
    try {
      await api(workUrl('works/'+id+'/analyze'),{});
      if (state.scope===scope && review.work?.id===id) await openWork(id);
    } catch (error) {status.textContent=error.message;} finally {button.disabled=false;}
    return;
  }
  if (match('back')) review.work=null;
  if (match('finding')) review.index=Number(button.dataset.workFinding);
  if (match('add')) review.index=findings.push({task:'',skill:'',kind:'manual',comment:'',box:null})-1;
  if (match('remove')) {
    findings.splice(review.index,1);
    review.index=Math.max(0,Math.min(review.index,findings.length-1));
  }
  if (match('clear')) findings[review.index].box=null;
  if (match('mark-layer')) {
    const bounds=button.getBoundingClientRect();
    const point=[(event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height];
    if (point.some(n=>n<0||n>1)) return;
    if (!review.marking.length) {
      review.marking=point;
      root.querySelector('.mark-hint').textContent='Теперь нажмите на противоположный угол.';
      return;
    }
    const [x,y]=review.marking;
    const box=[Math.min(x,point[0]),Math.min(y,point[1]),Math.abs(x-point[0]),Math.abs(y-point[1])];
    if (box[2]<.01 || box[3]<.01) return;
    findings[review.index].box=box;
  }
  review.marking=match('mark')&&!review.marking?[]:null;
  showDashboard();
  if (match('add')) root.querySelector('[data-finding-comment]')?.focus();
}

function appendLink(parent,href,title) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = title;
  parent.append(' ',link);
}

let inviteToken = new URLSearchParams(location.search).get('invite');
const confirmToken = new URLSearchParams(location.search).get('confirm');
try {
  state.config = await api('config');
  if (inviteToken) showAuth(await api('invitation?token='+encodeURIComponent(inviteToken)));
  else if (confirmToken) showConfirmation();
  else {
    try { await loadDashboard(); }
    catch(error) { if (error.status !== 401) throw error; showAuth(); }
  }
} catch(error) {
  root.innerHTML = `<section class="panel problem"><h1>Не удалось открыть журнал</h1><p>${html(error.message)}</p><a href="/">На главную</a></section>`;
}

