const room1=['board','desk','window','cabinet','study'];
const room2=['books','media-desk','pc1','pc2','pc3','reading'];
export function gameSchool(data,html,game) {
 const cat=(id,gear)=> {
   const outfit=['hat','glasses','scarf'].includes(gear)||id==='ginger'&&['bag','sport'].includes(gear);
   return `<span class="game-cat"><img src="/assets/pet-${id}${outfit?'-'+gear:''}.webp" alt="${id==='gray'?'СберКот':'СберКошка'}"></span>`;
 };
 const hero=data.pet==='ginger'?'СберКошка':'СберКот';
 const feedback='<p class="feedback" data-practice-feedback aria-live="polite"></p>';
 if(!data.petChosen)return `<section class="panel game-school game-selection"><h2>С кем восстановим школу?</h2><p>Выбери героя для путешествия по школе.</p><div class="game-choose">${[['gray','СберКот'],['ginger','СберКошка']].map(([id,name])=>`<button class="secondary" data-pet="${id}">${cat(id)}<strong>${name}</strong></button>`).join('')}</div>${feedback}</section>`;
 if(!data.introDone||game.replay){
   const lines=[
    ['Привет! Давай восстановим школу вместе.','Я очень хочу вернуть нашей школе уют. Заглянем в кабинет 214: там сломаны доска, парта, окно и шкаф.'],
    ['Смотри на школу моими глазами.','Осмотрись, перемещаясь стрелками или WASD. Нажми на светящийся значок предмета — я подскажу, что нужно починить. Можно также включить вид сверху.'],
    ['За знаниями — и за ремонтом!',data.introDone?'Выполняй учебные задания, зарабатывай очки и восстанавливай кабинет. Когда всё будет готово, откроется следующая дверь.':'Мы начнём с 25 очков знаний. Выполняй учебные задания, зарабатывай новые очки и восстанавливай кабинет. Когда всё будет готово, откроется следующая дверь.']
   ];
   const step=Math.min(2,Math.max(0,game.intro||0));
   return `<section class="panel game-school game-intro"><div class="intro-heading"><span class="world-kicker">НАША ИСТОРИЯ · ${step+1}/3</span><h2>Знакомство с героем</h2></div><div class="intro-stage" data-hero="${data.pet}"><div class="intro-portrait">${cat(data.pet)}<span class="intro-portrait-caption">Твой проводник · ${hero}</span></div><div class="intro-dialogue" role="status"><span class="intro-speaker"><i></i>${hero}</span><h3>${lines[step][0]}</h3><p>${lines[step][1]}</p><div class="intro-footer"><span class="intro-steps" aria-label="Шаг ${step+1} из 3">${lines.map((_,i)=>`<i class="${i===step?'active':''}"></i>`).join('')}</span><button class="mock-primary" ${step<2?'data-intro-next':'data-intro-start'}>${step<2?'Дальше →':'Войти в кабинет →'}</button></div></div></div>${feedback}</section>`;

 }
 const done=id=>data.items.includes(id), opened=room1.every(done);
 const room=opened&&data.room==='library'?'library':'classroom';
 const tasks=(room==='classroom'?room1:room2).map(id=>data.itemsCatalog.find(x=>x.id===id)).filter(Boolean);
 const all=[...room1,...room2].filter(done).length;
 const taskButtons=tasks.map(item=>`<button class="world-task secondary" data-world-target="${item.id}"><span class="world-status ${done(item.id)?'complete':''}">${done(item.id)?'✓':'○'}</span><span><strong>${html(item.name)}</strong><small>${done(item.id)?'Готово':'Подойти к предмету'}</small></span><b>${done(item.id)?'✓':item.cost+' ★'}</b></button>`).join('');
 const doorButton=`<button class="world-door secondary" data-world-target="door">${room==='classroom'?(opened?'Дверь в кабинет 215 открыта →':'🔒 Дверь откроется после всех 5 улучшений'):'← Вернуться в кабинет 214'}</button>`;
 return `<section class="school-world panel">
  <div class="world-header"><div><p class="world-kicker">ШКОЛА: ПЕРЕЗАГРУЗКА · 3D</p><h2>${game.shop?'Гардероб':room==='classroom'?'Кабинет 214':'Медиакабинет 215'}</h2><p class="muted">${game.shop?'Выбери образ героя':room==='classroom'?'Обычный школьный класс · восстановление':'Библиотека и компьютерная зона'}</p></div><span class="world-wallet">★ <strong>${data.balance}</strong><small>очки знаний</small></span></div>
  <div class="world-topline"><span>Вся школа · ${all}/${room1.length+room2.length}</span><progress max="${room1.length+room2.length}" value="${all}"></progress><button class="secondary" data-game-room="${game.shop?'classroom':'shop'}">${game.shop?'← В кабинет':'Гардероб'}</button></div>
  ${game.shop?`<div class="game-fitting">${cat(data.pet,game.preview||data.equipped)}<p>${game.preview?'Примерка':'Твой образ'}</p></div><div class="game-store world-store">${data.itemsCatalog.filter(item=>item.kind==='wardrobe'&&(!item.pet||item.pet===data.pet)).map(item=>`<article>${cat(data.pet,item.id)}<strong>${html(item.name)}</strong><button class="secondary" data-preview="${item.id}">Примерить</button>${done(item.id)?`<button class="secondary" data-equip="${item.id}">${data.equipped===item.id?'Снять':'Надеть'}</button>`:`<button data-buy="${item.id}" ${data.balance<item.cost?'disabled':''}>Купить · ${item.cost} ★</button>`}</article>`).join('')}</div>`:
  `<div class="world-stage" data-world-stage tabindex="0" aria-label="Трёхмерная школа. WASD и стрелки — движение, перетаскивание — осмотр, E — взаимодействие.">
      <div class="world-canvas" data-world-canvas></div>
      <div class="world-loading" data-world-loading><span class="world-loader"></span><strong>Открываем кабинет…</strong></div>
      <div class="world-overlay-top"><div class="world-location"><span class="world-location-dot"></span><span>${room==='classroom'?'214 · КЛАСС':'215 · МЕДИА'}</span><span class="world-hud-balance">★ ${data.balance}</span></div><div class="world-view-buttons"><button type="button" class="world-icon" data-world-sound aria-label="Звук">♪</button><button type="button" class="world-icon world-camera-btn" data-world-camera aria-label="Вид сверху">▧ <span>Сверху</span></button><button type="button" class="world-icon" data-world-fullscreen aria-label="На весь экран" title="На весь экран">⛶</button></div></div>
      <div class="world-hero-hud"><img src="/assets/pet-${data.pet==='ginger'?'ginger':'gray'}.webp" alt=""><div><strong>${hero}</strong><small data-world-perspective>Моими глазами</small></div></div>
      <details class="world-journal"><summary>Задачи · ${tasks.filter(x=>done(x.id)).length}/${tasks.length}</summary><div class="world-journal-content">${taskButtons}${doorButton}<button class="secondary world-study-link" data-page="practice">Заработать очки →</button></div></details>
      <div class="world-reticle" aria-hidden="true"></div>
      <div class="world-hint" data-world-hint>Потяни экран, чтобы осмотреться. Нажми на предмет, чтобы подойти.</div>
      <div class="world-interaction" data-world-interaction hidden><div class="world-interact-text"><small data-world-label></small><strong data-world-title></strong><span data-world-description></span></div><button type="button" data-world-action>Починить</button></div>
      <div class="world-controls">
        <div class="world-dpad"><button type="button" data-world-key="KeyW" aria-label="Вперёд">▲</button><button type="button" data-world-key="KeyA" aria-label="Влево">◀︎</button><button type="button" data-world-key="KeyS" aria-label="Назад">▼</button><button type="button" data-world-key="KeyD" aria-label="Вправо">▶︎</button></div>
        <div class="world-help"><b>W A S D</b> / стрелки · движение<br><b>Мышь</b> · осмотр · <b>E</b> действие</div><div class="world-rotate"><button type="button" data-world-key="KeyQ" aria-label="Камера влево">↶</button><button type="button" data-world-key="KeyR" aria-label="Камера вправо">↷</button></div>
      </div>
    </div>
    <div class="world-below"><div class="world-missions"><div class="world-section-title"><div><small>МИССИЯ</small><h3>Восстанови кабинет</h3></div><span>${tasks.filter(x=>done(x.id)).length}/${tasks.length}</span></div>
    <div class="world-task-list">${taskButtons}</div>
    ${doorButton}</div>
    <div class="world-side-card"><img src="/assets/pet-${data.pet==='ginger'?'ginger':'gray'}.webp" alt=""><h3>Очки знаний — сила ремонта!</h3><p>Решай учебные задания, получай звёзды и восстанавливай школу.</p><button class="mock-primary" data-page="practice">Заработать очки</button>${all===room1.length+room2.length?'<p class="mock-achievement">🏅 Школа восстановлена!</p>':''}</div></div>`}
  <details><summary>История очков знаний (${(data.history||[]).length})</summary>${(data.history||[]).map(row=>`<p>${row.amount>0?'+':''}${row.amount} ★ · ${html(row.label)}</p>`).join('')||'<p class="muted">Новые начисления и покупки появятся здесь.</p>'}</details>
  <div class="finding-actions"><button class="secondary" data-intro-replay>Повторить знакомство</button><button class="secondary" data-pet="gray">СберКот</button><button class="secondary" data-pet="ginger">СберКошка</button></div>${feedback}
 </section>`;
}
