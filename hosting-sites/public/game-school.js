const room1=['board','desk','window','cabinet','study'];
const room2=['books','media-desk','pc1','pc2','pc3','reading'];
export function gameSchool(data,html,game) {
 const cat=(id,gear)=> {
   const outfit=['hat','glasses','scarf'].includes(gear)||id==='ginger'&&['bag','sport'].includes(gear);
   return `<span class="game-cat"><img src="/assets/pet-${id}${outfit?'-'+gear:''}.webp" alt="${id==='gray'?'СберКот':'СберКошка'}"></span>`;
 };
 const hero=data.pet==='ginger'?'СберКошка':'СберКот';
 const heroScene=(mode,gear='',label='')=>`<div class="hero-scene hero-${mode}" data-hero-scene data-hero-mode="${mode}" data-hero-gear="${gear||''}" role="img" aria-label="${hero} · ${label||'анимированный персонаж'}"><div class="hero-aura"></div><div class="hero-fallback">${cat(data.pet,gear)}</div><div class="hero-canvas" data-hero-canvas></div><div class="hero-sparkles" aria-hidden="true">${['✦','✧','✦','·','✧','✦'].map((x,i)=>`<i style="--i:${i}">${x}</i>`).join('')}</div></div>`;

 const feedback='<p class="feedback" data-practice-feedback aria-live="polite"></p>';
 if(!data.petChosen)return `<section class="panel game-school game-selection"><h2>С кем восстановим школу?</h2><p>Выбери героя для путешествия по школе.</p><div class="game-choose">${[['gray','СберКот'],['ginger','СберКошка']].map(([id,name])=>`<button class="secondary" data-pet="${id}">${cat(id)}<strong>${name}</strong></button>`).join('')}</div>${feedback}</section>`;
 if(!data.introDone||game.replay){
   const lines=[
    ['Привет! Давай восстановим школу вместе.','Я очень хочу вернуть нашей школе уют. Заглянем в кабинет 214: там сломаны доска, парта, окно и шкаф.'],
    ['Смотри на школу моими глазами.','На телефоне двигай левый джойстик и веди пальцем по экрану, чтобы осмотреться. На компьютере используй WASD и мышь. Нажми на оранжевый знак — я расскажу, что нужно починить.'],
    ['За знаниями — и за ремонтом!',data.introDone?'Выполняй учебные задания, зарабатывай очки и восстанавливай кабинет. Когда всё будет готово, откроется следующая дверь.':'Мы начнём с 25 очков знаний. Выполняй учебные задания, зарабатывай новые очки и восстанавливай кабинет. Когда всё будет готово, откроется следующая дверь.']
   ];
   const step=Math.min(2,Math.max(0,game.intro||0));
   return `<section class="panel game-school game-intro cinematic-intro"><div class="intro-heading"><span class="world-kicker">НАША ИСТОРИЯ · ${step+1}/3</span><h2>Знакомство с героем</h2></div><div class="intro-stage story-stage" data-hero="${data.pet}"><div class="story-scene-label"><i></i> КАБИНЕТ 214 · НАЧАЛО ИСТОРИИ</div><div class="intro-portrait">${heroScene('intro',data.equipped,'знакомство') }<span class="intro-portrait-caption">Твой проводник · ${hero}</span></div><div class="intro-dialogue story-bubble" role="status"><span class="intro-speaker"><i></i>${hero} <span class="story-talking" aria-hidden="true"><i></i><i></i><i></i></span></span><h3>${lines[step][0]}</h3><p>${lines[step][1]}</p><div class="intro-footer"><span class="intro-steps" aria-label="Шаг ${step+1} из 3">${lines.map((_,i)=>`<i class="${i===step?'active':''}"></i>`).join('')}</span><button class="mock-primary" ${step<2?'data-intro-next':'data-intro-start'}>${step<2?'Дальше →':'Войти в кабинет →'}</button></div></div></div>${feedback}</section>`;

 }
 const done=id=>data.items.includes(id), opened=room1.every(done);
 const room=opened&&data.room==='library'?'library':'classroom';
 const tasks=(room==='classroom'?room1:room2).map(id=>data.itemsCatalog.find(x=>x.id===id)).filter(Boolean);
 const all=[...room1,...room2].filter(done).length;
 const taskButtons=tasks.map(item=>`<button class="world-task secondary" data-world-target="${item.id}"><span class="world-status ${done(item.id)?'complete':''}">${done(item.id)?'✓':'○'}</span><span><strong>${html(item.name)}</strong><small>${done(item.id)?'Готово':'Подойти к предмету'}</small></span><b>${done(item.id)?'✓':item.cost+' ★'}</b></button>`).join('');
 const doorButton=`<button class="world-door secondary" data-world-target="door">${room==='classroom'?(opened?'Дверь в кабинет 215 открыта →':'🔒 Дверь откроется после всех 5 улучшений'):'← Вернуться в кабинет 214'}</button>`;
 const roomName=room==='classroom'?'Кабинет 214':'Медиакабинет 215';
 const roomNo=room==='classroom'?'214':'215';
 const completed=tasks.filter(x=>done(x.id)).length;
 const icon=(name)=>({
   back:'<path d="m15 18-6-6 6-6"/><path d="M9 12h12"/>',
   shirt:'<path d="m8 3-5 3-2 4 5 3 2-3v11h8V10l2 3 5-3-2-4-5-3c0 3-8 3-8 0Z"/>',
   sound:'<path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="M16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
   camera:'<rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="12" cy="12" r="3"/>',
   full:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
   tasks:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 7 2 2 4-4m-6 8h6"/>',
   hand:'<path d="M8 13V6a2 2 0 1 1 4 0v5-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v4c0 4-3 7-7 7h-1c-3 0-5-2-7-5l-2-3a2 2 0 0 1 3-2l2 3"/>',
   door:'<path d="M4 21h16M6 21V3h12v18M10 4l6 2v15H10M13 13h.1"/>',
   profile:'<circle cx="12" cy="8" r="3.6"/><path d="M4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2"/>',
   close:'<path d="m6 6 12 12M18 6 6 18"/>'
 }[name]||'');
 const svg=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon(name)}</svg>`;
 const header=`<header class="play-topbar">
    <button class="play-back play-icon" data-page="today" aria-label="Вернуться в журнал" title="Вернуться в журнал">${svg('back')}<span>Журнал</span></button>
    <div class="play-room"><span class="play-room-number">${game.profile?'★':game.shop?'✦':roomNo}</span><div><small>ШКОЛА · 3D</small><strong>${game.profile?'Мой профиль':game.shop?'Гардероб':roomName}</strong></div></div>
    <div class="play-progress"><span>Восстановление <b>${completed}/${tasks.length}</b></span><progress max="${tasks.length}" value="${completed}"></progress></div>
    <div class="play-wallet" title="Очки знаний"><span>★</span><strong>${data.balance}</strong><small>очки знаний</small></div>
    <div class="play-navigation"><button class="play-wardrobe play-icon" data-game-room="${game.shop&&!game.profile?'classroom':'shop'}" title="${game.shop&&!game.profile?'В кабинет':'Гардероб'}">${svg(game.shop&&!game.profile?'door':'shirt')}<span>${game.shop&&!game.profile?'В кабинет':'Гардероб'}</span></button><button class="play-profile-link play-icon" data-game-profile="${game.profile?'close':'open'}" aria-label="${game.profile?'Вернуться в игру':'Мой профиль'}" title="${game.profile?'Вернуться в игру':'Мой профиль'}">${svg(game.profile?'door':'profile')}<span>${game.profile?'В игру':'Профиль'}</span></button></div>
    ${!game.shop&&!game.profile?`<div class="play-tools"><details class="play-missions"><summary title="Задания" aria-label="Задания">${svg('tasks')}<span>Задачи</span><b>${completed}/${tasks.length}</b></summary><div class="play-missions-panel"><div class="play-drawer-head"><div><small>ПЛАН ВОССТАНОВЛЕНИЯ</small><h3>${roomName}</h3></div><b>${completed}/${tasks.length}</b></div><div class="world-task-list">${taskButtons}</div>${doorButton}<button class="play-study" data-page="practice">Заработать очки ★</button><small class="play-school-progress">Вся школа: ${all}/${room1.length+room2.length} ${all===room1.length+room2.length?'· Восстановлена!':''}</small></div></details><button class="play-icon play-camera" data-world-camera aria-label="Вид сверху" title="Вид сверху">${svg('camera')}<span>Сверху</span></button><button class="play-icon" data-world-sound aria-label="Звук" title="Звук">${svg('sound')}</button><button class="play-icon" data-world-fullscreen aria-label="На весь экран" title="На весь экран">${svg('full')}</button></div>`:''}
  </header>`;

 if(game.profile){
   const roomProgress=[{name:'Кабинет 214',items:room1,open:true},{name:'Медиакабинет 215',items:room2,open:opened}];
   const restored=roomProgress.filter(r=>r.items.every(done)).length;
   const outfits=data.itemsCatalog.filter(item=>item.kind==='wardrobe'&&done(item.id)).length;
   const equipment=data.itemsCatalog.find(item=>item.id===data.equipped);
   const achievements=[['Первые шаги','Выбран герой',true,'✦'],['Мастер ремонта','Восстановлен первый предмет',all>0,'⚒'],['Новая дверь','Открыт кабинет 215',opened,'⌂'],['Школа мечты','Восстановлены оба кабинета',restored===2,'★'],['Свой стиль','Куплен первый образ',outfits>0,'✧']];
   return `<section class="school-world play-world play-shop play-profile">${header}<div class="play-shop-scroll profile-scroll"><div class="profile-layout"><section class="profile-hero-card"><div class="profile-overline"><span>МОЙ ГЕРОЙ</span><span class="profile-live"><i></i> В игре</span></div>${heroScene('profile',data.equipped,'мой игровой персонаж')}<div class="profile-identity"><h2>${hero}</h2><p>${equipment?html(equipment.name):'Любимый школьный образ'}</p><button class="profile-edit secondary" data-game-room="shop">${svg('shirt')} Сменить образ</button></div></section><div class="profile-main"><div class="profile-heading"><div><p class="world-kicker">ШКОЛА: ПЕРЕЗАГРУЗКА</p><h2>Мои достижения</h2></div><button class="secondary" data-game-profile="close">В игру →</button></div><section class="profile-stats" aria-label="Статистика"><article><span>★</span><strong>${data.balance}</strong><small>Очки знаний</small></article><article><span>⚒</span><strong>${all}<small>/11</small></strong><small>Предметы починены</small></article><article><span>⌂</span><strong>${opened?2:1}<small>/2</small></strong><small>Кабинеты открыты</small></article><article><span>✓</span><strong>${restored}<small>/2</small></strong><small>Кабинеты готовы</small></article><article><span>✧</span><strong>${outfits}</strong><small>Образы куплены</small></article></section><section class="profile-section"><h3>Моя школа <b>${Math.round(all/11*100)}%</b></h3>${roomProgress.map(r=>{const n=r.items.filter(done).length;return `<div class="profile-room"><div><strong>${r.name}</strong><small>${r.open?n===r.items.length?'Восстановлен':'Открыт':'Закрыт'}</small></div><progress max="${r.items.length}" value="${n}"></progress><b>${n}/${r.items.length}</b></div>`;}).join('')}</section><section class="profile-section"><h3>Коллекция достижений</h3><div class="profile-achievements">${achievements.map(([name,desc,yes,mark])=>`<div class="profile-achievement" data-earned="${yes}"><span>${mark}</span><div><strong>${name}</strong><small>${desc}</small></div><b aria-label="${yes?'Получено':'Пока закрыто'}">${yes?'✓':'🔒'}</b></div>`).join('')}</div></section><details class="play-history"><summary>История очков знаний (${(data.history||[]).length})</summary>${(data.history||[]).map(row=>`<p>${row.amount>0?'+':''}${row.amount} ★ · ${html(row.label)}</p>`).join('')||'<p class="muted">Новые начисления и покупки появятся здесь.</p>'}</details></div></div>${feedback}</div></section>`;
 }
 if(game.shop)return `<section class="school-world play-world play-shop">${header}<div class="play-shop-scroll"><section class="play-shop-feature"><div class="play-fitting"><div class="fitting-label"><span><i></i> ${game.preview?'ПРИМЕРКА':'МОЙ ГЕРОЙ'}</span><span>3D · LIVE</span></div>${heroScene('wardrobe',game.preview||data.equipped,'примерка одежды')}<span class="fitting-tip">${game.preview?html(data.itemsCatalog.find(x=>x.id===game.preview)?.name||'Новый образ'):'Текущий образ'} · герой показывает наряд</span></div><div><p class="world-kicker">КОЛЛЕКЦИЯ ГЕРОЯ</p><h2>Свой стиль — своя школа</h2><p>Выбери образ для СберКота или СберКошки. Все улучшения сохраняются в твоём профиле.</p><div class="play-hero-switch"><button class="secondary" data-pet="gray">СберКот</button><button class="secondary" data-pet="ginger">СберКошка</button></div><button class="secondary" data-intro-replay>Повторить знакомство</button></div></section><h3 class="play-shop-title">Одежда и аксессуары</h3><div class="game-store world-store play-store">${data.itemsCatalog.filter(item=>item.kind==='wardrobe'&&(!item.pet||item.pet===data.pet)).map(item=>`<article>${cat(data.pet,item.id)}<strong>${html(item.name)}</strong><button class="secondary" data-preview="${item.id}">Примерить</button>${done(item.id)?`<button class="secondary" data-equip="${item.id}">${data.equipped===item.id?'Снять':'Надеть'}</button>`:`<button data-buy="${item.id}" ${data.balance<item.cost?'disabled':''}>Купить · ${item.cost} ★</button>`}</article>`).join('')}</div><details class="play-history"><summary>История очков знаний (${(data.history||[]).length})</summary>${(data.history||[]).map(row=>`<p>${row.amount>0?'+':''}${row.amount} ★ · ${html(row.label)}</p>`).join('')||'<p class="muted">Новые начисления и покупки появятся здесь.</p>'}</details>${feedback}</div></section>`;
 return `<section class="school-world play-world">${header}
    <div class="world-stage play-stage" data-world-stage tabindex="0" aria-label="Трёхмерная школа. WASD и стрелки — движение, перетаскивание — осмотр, E — действие.">
      <div class="world-canvas" data-world-canvas></div>
      <div class="world-loading" data-world-loading><span class="world-loader"></span><strong>Открываем кабинет…</strong></div>
      <button type="button" class="play-character" data-game-profile="open" aria-label="Открыть профиль героя" title="Открыть профиль"><img src="/assets/pet-${data.pet==='ginger'?'ginger':'gray'}.webp" alt=""><div><strong>${hero}</strong><small data-world-perspective>Профиль →</small></div></button>
      <div class="play-marker-layer" data-world-markers></div>
      <div class="world-reticle" aria-hidden="true"></div>
      <div class="play-toast" data-world-hint role="status">Нажми на светящийся знак, чтобы узнать задачу.</div>
      <div class="world-interaction play-object-card" data-world-interaction hidden>
        <div class="play-object-head"><small data-world-label></small><button type="button" class="play-close" data-world-close aria-label="Закрыть подсказку">${svg('close')}</button></div>
        <strong data-world-title></strong><p data-world-description></p>
        <div class="play-object-actions"><button type="button" data-world-action>Починить</button><button type="button" class="secondary" data-world-cancel hidden>Отмена</button></div>
        <i class="play-card-pointer" aria-hidden="true"></i>
      </div>
      <div class="play-joystick" data-world-joystick aria-label="Джойстик движения" role="group"><div class="play-joystick-track"><span class="play-joystick-dot top"></span><span class="play-joystick-dot right"></span><span class="play-joystick-dot bottom"></span><span class="play-joystick-dot left"></span><div class="play-joystick-knob" data-world-knob><span></span></div></div><small>ДВИЖЕНИЕ</small></div>
      <div class="play-touch-actions"><button type="button" class="play-use" data-world-use aria-label="Взаимодействие">${svg('hand')}<span>Действие</span></button><small>Проведи по экрану<br>для осмотра</small></div>
      <div class="play-keyboard-help"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> движение · мышь осмотр · <kbd>E</kbd> действие</div>
      <div class="repair-overlay" data-world-repair hidden role="status" aria-live="polite"><div class="repair-card"><div class="repair-kicker"><span>⚒</span> РЕМОНТ В ПРОЦЕССЕ</div><strong data-repair-title>Восстанавливаем предмет</strong><div class="repair-scene">${heroScene('repair',data.equipped,'герой работает инструментом')}<div class="repair-workbench" data-repair-object aria-hidden="true"><span>⚒</span></div></div><p data-repair-message>${hero} взялся за работу!</p><progress data-repair-progress max="100" value="0" aria-label="Ход анимации ремонта"></progress><small>Очки спишутся при успешном ремонте.</small></div></div>
      <div class="play-transition" data-world-transition aria-hidden="true"><div class="play-transition-inner"><span class="play-transition-icon">${svg('door')}</span><small>ПЕРЕХОД МЕЖДУ КАБИНЕТАМИ</small><strong data-world-transition-title>Кабинет</strong><span class="play-transition-line"></span></div></div>
      ${feedback}
    </div>
 </section>`;
}
