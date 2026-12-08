const rooms=[
 ['214','Учебный кабинет','Восстановление','classroom','/assets/classroom-story.webp'],
 ['215','Медиакабинет','Новые возможности','library','/assets/classroom-story.webp'],
 ['216','Работа над ошибками','Персональные миссии','lab','/assets/classroom-story.webp'],
 ['217','Прокачка навыков','Учебные кейсы','cases','/assets/classroom-story.webp']
];
const petOf=data=>data?.pet==='ginger'?'ginger':'gray';
const heroName=data=>petOf(data)==='ginger'?'СберКошка':'СберКот';
export const pupilPortrait=data=>'/assets/avatar-'+petOf(data)+'.webp';
export const pupilBalance=data=>Number(data?.balance)||0;
const iconPaths={
 book:'M4 19V5a3 3 0 0 1 3-3h13v17H7a3 3 0 0 0 0 6M4 19a3 3 0 0 1 3-3h13',
 task:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 13l3 3 5-6',
 target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-4 0h4v4',
 chart:'M4 20h16M7 16V9m5 7V4m5 12V8',
 game:'M7 7h10c2 0 4 2 4.5 4l1 5c.6 3-2.4 4.4-4.2 2.4L16 16H8l-2.3 2.4C3.9 20.4.9 19 1.5 16l1-5C3 9 5 7 7 7ZM6 10v5m-2.5-2.5h5m8-1h.01m3 3h.01',
 tick:'M5 12l4 4 10-10', upload:'M4 16v5h16v-5M12 16V3m-5 5 5-5 5 5',spark:'M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5Z',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4'
};
const ico=name=>'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="'+iconPaths[name]+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const dateText=()=>new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Moscow'}).format(new Date());
function progress(data){
 const repairs=(data?.itemsCatalog||[]).filter(x=>x.kind!=='wardrobe'),done=repairs.filter(r=>data.items?.includes(r.id)).length;return {done,total:repairs.length,percent:repairs.length?Math.round(done/repairs.length*100):0};
}
function pendingMissions(data){return(data?.labQuests||[]).filter(q=>!q.done&&!q.demo);}
function assignedHomework(data){return(data?.homeworks||[]).filter(h=>!h.result?.passed);}
function pendingWork(data){return (data?.assignments||[]).filter(a=>!a.completed_at);}
export function journalSubnav(current){
 return '<nav class="pupil-subnav" aria-label="Разделы журнала">'+[['grades','Оценки'],['works','Мои работы'],['classes','Мой класс']].map(([id,title])=>'<button type="button" class="secondary" data-page="'+id+'" '+(current===id?'aria-current="page"':'')+'>'+title+'</button>').join('')+'</nav>';
}
export function todayPanel(data,account,scope,html,grades){
 const p=progress(data),missions=pendingMissions(data),homework=assignedHomework(data),assignments=pendingWork(data),pet=petOf(data);
 const firstName=(account.name||'').trim().split(/\s+/)[0]||'ученик';
 const mediaOpen=['board','desk','window','cabinet','study'].every(id=>data?.items?.includes(id));
 const recent=(grades?.grades||[]).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||b.id-a.id).slice(0,3);
 const caseCount=(data?.labCases||[]).filter(x=>!x.done).length;
 return `<div class="pupil-dashboard"><section class="pupil-greeting"><div><p class="pupil-kicker">${html(dateText())} · ${html(scope.class_name||'Моя школа')}</p><h2>Привет, ${html(firstName)}!</h2><p>Учись, открывай новые возможности и восстанавливай свою школу.</p></div><div class="pupil-greeting-date">${ico('calendar')}<span>${html(dateText())}</span></div></section>
 <section class="pupil-hero" data-pet-hero="${pet}"><div class="pupil-hero-copy"><span class="pupil-hero-tag"><span></span> ТВОЯ ШКОЛА</span><h2>${data?.introDone?'Твоя школа ждёт!':'Начни своё приключение!'}</h2><p>${data?.introDone?'Твои успехи в учёбе меняют школьный мир. Продолжи восстановление!':'Выбери героя, познакомься со школой и открывай новые кабинеты.'}</p><button type="button" data-page="school">${ico('game')} ${data?.introDone?'Войти в школу':'Начать игру'}</button></div><div class="pupil-hero-visual"><img class="pupil-hero-art" src="/assets/dashboard-${pet}.webp" alt="${heroName(data)} в школьном кабинете" width="540" height="1024" decoding="async"></div></section>
 <section class="pupil-overview" aria-label="Учебные задачи и прогресс">
  <article class="pupil-stat-card"><div class="pupil-stat-head"><span class="pupil-icon warm">${ico('task')}</span><h3>На сегодня</h3></div><strong class="pupil-stat-number">${assignments.length}</strong><p>${assignments.length?'Назначено учителем':'Нет новых назначений'}</p><button class="secondary pupil-text-button" data-lab-page="overview">Мои задания <span>›</span></button></article>
  <article class="pupil-stat-card"><div class="pupil-stat-head"><span class="pupil-icon sage">${ico('target')}</span><h3>Работа над ошибками</h3></div><strong class="pupil-stat-number">${missions.length}</strong><p>${missions.length?'Заданий для исправления':'Нет новых учебных ошибок'}</p><div class="pupil-stat-foot"><button class="secondary pupil-text-button" data-lab-page="errors">Открыть практику <span>›</span></button>${missions.length?`<span class="pupil-coin-small">+${missions.reduce((sum,m)=>sum+m.reward,0)} ★</span>`:''}</div></article>
  <article class="pupil-stat-card"><div class="pupil-stat-head"><span class="pupil-icon sage">${ico('chart')}</span><h3>Моя школа</h3></div><div class="pupil-progress-line"><strong>${p.percent}%</strong><small>${p.done} из ${p.total} улучшений</small></div><progress max="${Math.max(p.total,1)}" value="${p.done}"></progress><button class="secondary pupil-text-button" data-page="school">Продолжить игру <span>›</span></button></article>
 </section>
 <div class="pupil-home-columns"><section class="panel pupil-home-list"><div class="pupil-section-heading"><div><p class="pupil-kicker">УЧЁБА</p><h2>Ближайшие дела</h2></div><button class="secondary pupil-text-button" data-lab-page="overview">Все задания</button></div>
  ${homework.length?homework.slice(0,3).map(h=>`<button class="secondary pupil-task-row" data-open-homework="${html(h.id)}"><span class="pupil-icon warm">${ico('book')}</span><span><strong>${html(h.title)}</strong><small>Домашнее задание</small></span><b>›</b></button>`).join(''):'<p class="pupil-empty">Новых домашних заданий пока нет.</p>'}
  <button class="secondary pupil-task-row" data-lab-page="history"><span class="pupil-icon lavender">${ico('spark')}</span><span><strong>Учебные кейсы</strong><small>${caseCount} в кабинете прокачки</small></span><b>›</b></button>
  <button class="secondary pupil-task-row" data-page="works"><span class="pupil-icon sage">${ico('upload')}</span><span><strong>Мои работы</strong><small>Загрузить фото или посмотреть результат проверки</small></span><b>›</b></button>
  <div class="pupil-recent-grades"><div class="pupil-section-heading"><h3>Последние оценки</h3><button class="secondary pupil-text-button" data-page="grades">Журнал</button></div>${recent.length?recent.map(g=>`<div class="pupil-recent-grade"><span><strong>${html(grades.subjects?.find(s=>s.id===g.subject_id)?.name||'Предмет')}</strong><small>${html(g.title)}</small></span><b data-tone="${g.value>=4?'good':'notice'}">${g.value}</b></div>`).join(''):'<p class="pupil-empty">Оценки пока не опубликованы.</p>'}</div>
 </section><section class="panel pupil-school-card"><div class="pupil-section-heading"><div><p class="pupil-kicker">ВИРТУАЛЬНЫЙ МИР</p><h2>Моя школа</h2></div><button class="secondary pupil-text-button" data-page="school">В игру</button></div><div class="pupil-room-grid">${rooms.map(([number,title,sub,id,img])=>`<button class="secondary pupil-room-card" data-school-room="${id}" ${id==='library'&&!mediaOpen?'disabled':''}><img src="${img}" alt=""><span class="pupil-room-number">Каб. ${number}</span><div><strong>${title}</strong><small>${sub}${id==='library'&&!mediaOpen?' · закрыто':''}</small></div></button>`).join('')}</div></section></div></div>`;
}
const types=[
 ['errors','Работа над ошибками','Исправляй замечания из проверенных работ.','target','sage'],
 ['homework','Домашние задания','Выполняй то, что назначил учитель.','book','warm'],
 ['history','Учебные кейсы','Критическое мышление, тьютор и быстрые проверки.','spark','lavender'],
 ['algebra','Мои навыки','Дополнительные тренировки по темам.','chart','sage']
];
export function practiceHub(data,mode,html){
 const current=['history','minute','tutor'].includes(mode)?'history':mode;
 const counts={errors:pendingMissions(data).length,homework:assignedHomework(data).length,history:(data?.labCases||[]).filter(q=>!q.done).length,algebra:(data?.skills||[]).length};
 return `<div class="pupil-practice-discovery"><section class="pupil-practice-head"><div><p class="pupil-kicker">ТВОЙ ПУТЬ К ЗНАНИЯМ</p><h2>Маленькие шаги — большие успехи</h2><p>Выбирай учебную цель и отслеживай свой прогресс.</p></div><img src="${pupilPortrait(data)}" alt="${heroName(data)}"></section>
 <nav class="pupil-practice-grid" aria-label="Виды практики">${types.map(([id,title,sub,icon,tone])=>`<button class="secondary pupil-practice-tile" data-lab="${id}" aria-pressed="${current===id}"><span class="pupil-icon ${tone}">${ico(icon)}</span><span><strong>${title}</strong><small>${sub}</small><b>${counts[id]} ${id==='algebra'?'тем':id==='history'?'кейса':'новых'}</b></span><span class="pupil-tile-chevron">›</span></button>`).join('')}</nav>
 <div class="pupil-section-heading pupil-practice-toolbar"><button type="button" class="secondary pupil-text-button" data-lab="overview" aria-pressed="${mode==='overview'}">Все назначения</button><button type="button" class="secondary pupil-text-button" data-page="school">${ico('game')} Игровая школа</button></div></div>`;
}
export function errorsPanel(data,html,selected){
 const all=data?.labQuests||[],missions=all.filter(q=>!q.demo),demo=all.filter(q=>q.demo),active=all.find(q=>q.id===selected);
 const row=q=>`<article class="pupil-mission-row"><span class="pupil-icon ${q.done?'sage':'warm'}">${ico(q.done?'tick':'target')}</span><div><strong>${html(q.title)}</strong><p class="muted">${html(q.source||'Учебная миссия')}</p><span class="pupil-mission-status" data-done="${q.done}">${q.done?'Исправлено':'Нужно потренироваться'}</span></div><div class="pupil-mission-action"><span class="pupil-coin-small">${q.done?'✓':'+'+q.reward+' ★'}</span><button type="button" class="secondary" data-open-quest="${html(q.id)}">${q.done?'Результат':'Начать'}</button></div></article>`;
 const detail=active?`<section class="pupil-quest-detail"><button type="button" class="secondary pupil-text-button" data-lab="errors">← Все задания</button><h3>${html(active.title)}</h3><p>${html(active.question)}</p>${active.done?`<p class="pupil-quest-result" role="status">✓ Выполнено. Награда уже начислена.</p>`:`<form data-action="pupil-quest" data-quest="${html(active.id)}"><fieldset><legend>Выбери ответ</legend>${active.options.map((o,i)=>`<label class="mock-answer"><input type="radio" name="answer" value="${i}" required>${html(o)}</label>`).join('')}</fieldset><button type="submit">Проверить ответ</button><p class="feedback" aria-live="polite"></p></form>`}${active.last?`<p class="pupil-quest-result" role="status">${html(active.last.feedback)}</p>`:''}</section>`:'';
 return `<div class="pupil-practice-screen"><button type="button" class="secondary pupil-text-button pupil-practice-back" data-lab="overview">← Вся практика</button><section class="panel pupil-missions"><div class="pupil-section-heading"><div><p class="pupil-kicker">КАБИНЕТ 216</p><h2>Мои учебные ошибки</h2><p class="muted">Выполняй задание здесь или в игре — результат сохраняется в обоих режимах.</p></div><span class="pupil-icon sage">${ico('target')}</span></div>
 ${active?detail:(missions.length?missions.map(row).join(''):'<p class="pupil-empty">Пока нет подтверждённых ошибок.</p>')}
 ${!active&&demo.length?`<h3>Пробные задания</h3>${demo.map(row).join('')}`:''}
 <div class="pupil-practice-actions"><button type="button" class="secondary" data-lab="algebra">Тренировать навыки</button><button type="button" data-school-room="lab">Открыть кабинет 216</button></div></section></div>`;
}
