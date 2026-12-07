export function gameSchool(data,html,game) {
  const cat=(id,gear)=> {
    const outfit=['hat','glasses','scarf'].includes(gear)||id==='ginger'&&['bag','sport'].includes(gear);
    return `<span class="game-cat"><img src="/assets/pet-${id}${outfit?'-'+gear:''}.webp" alt="${id==='gray'?'СберКот':'СберКошка'}"></span>`;
  };
  const message='<p class="feedback" data-practice-feedback aria-live="polite"></p>';
  if(!data.petChosen) return `<section class="panel game-school game-selection"><h2>С кем восстановим школу?</h2><p>Выбери героя, который отправится с тобой в кабинет 214.</p><div class="game-choose">${[['gray','СберКот'],['ginger','СберКошка']].map(([id,name])=>`<button class="secondary" data-pet="${id}">${cat(id)}<strong>${name}</strong></button>`).join('')}</div>${message}</section>`;
  if(!data.introDone) {
    const lines=['После Катастрофы знаний наша школа опустела. Поможешь вернуть её к жизни?','Решай задания, получай очки знаний и трать их на ремонт и наряды.','На первое знакомство дарю 25 очков. Заглянем в кабинет 214!'];
    return `<section class="panel game-school game-intro"><h2>${data.pet==='gray'?'СберКот':'СберКошка'}</h2><div class="intro-stage" data-hero="${data.pet}">${cat(data.pet)}<p class="game-speech intro-speech" role="status">${lines[game.intro]}</p></div><button class="mock-primary" ${game.intro<2?'data-intro-next':'data-intro-start'}>${game.intro<2?'Дальше':'Открыть кабинет 214'}</button>${message}</section>`;
  }
  const done=id=>data.items.includes(id), library=game.room==='library';
  const display=id=>data.itemsCatalog.find(item=>item.id===id);
  const buy=id=>`<button class="mock-primary" data-buy="${id}" ${data.balance<display(id).cost?'disabled':''}>${html(display(id).name)} · ${display(id).cost} ★</button>`;
  return `<section class="panel game-school"><div class="game-heading"><h2>${game.shop?'Магазин':library?'Библиотека':'Кабинет 214'}</h2><span class="game-coins">★ ${data.balance}</span></div>
    <div class="game-tabs" aria-label="Локации"><button class="secondary" data-game-room="classroom" aria-pressed="${!game.shop&&!library}">Кабинет 214</button><button class="secondary" data-game-room="library" aria-pressed="${!game.shop&&library}" ${done('board')?'':'disabled'}>Библиотека</button><button class="secondary" data-game-room="shop" aria-pressed="${game.shop}">Магазин</button></div>
    ${game.shop?`<div class="game-fitting">${cat(data.pet,data.equipped)}</div><div class="game-store">${data.itemsCatalog.filter(item=>item.kind==='wardrobe'&&(!item.pet||item.pet===data.pet)).map(item=>`<article>${cat(data.pet,item.id)}<strong>${html(item.name)}</strong>${done(item.id)?`<button class="secondary" data-equip="${item.id}">${data.equipped===item.id?'Снять':'Надеть'}</button>`:buy(item.id)}</article>`).join('')}</div>`:
    `<div class="game-scene ${library?'game-library':''} ${game.effect?'game-repairing':''}" data-target="${game.target||''}" aria-label="${library?'Библиотека':'Кабинет 214'}">
      <span class="game-room-label">${library?'Библиотека':'Кабинет 214'}</span>
      ${library?`<button class="secondary game-shelf ${done('books')?'filled':''}" data-inspect="books" aria-label="Осмотреть книжные полки"><span>📚　📗　📚</span><span>📘　📚　📙</span><span>📚　📕　📗</span><b class="library-tag">${done('books')?'Комплект собран':'Нажми на полки'}</b></button>`:
      `<button class="secondary game-board ${done('board')?'fixed':''}" data-inspect="board" aria-label="Осмотреть доску"><svg viewBox="0 0 160 80" aria-hidden="true"><path d="M75 0l-7 25 22 17-28 15 13 23m15-38 30-7 18 11m-70-21-26 8-20-9" fill="none" stroke="#eaf4c9" stroke-width="2"/></svg><strong>✓</strong></button>
      <button class="secondary game-desk ${done('desk')?'fixed':''}" data-inspect="desk" aria-label="Осмотреть парту"><span>✦</span></button>`}
      <div class="game-actor"><p class="game-speech" role="status">${game.effect?'Готово!':game.target?(done(game.target)?'Здесь уже всё готово!':({board:'На доске трещина. Давай её заделаем!',desk:'Эта парта шатается. Поставим новую?',books:'Книги ждут на тележке. Вернём их на три полки?'})[game.target]):library?'Нажми на полки.':'Нажми на доску или парту.'}</p>
      ${cat(data.pet,data.equipped)}<span class="game-hammer" aria-hidden="true">${game.target==='books'?'📚':'🔨'}</span></div>${library&&!done('books')?'<div class="library-cart" aria-hidden="true">📚</div>':''}<span class="game-sparks" aria-hidden="true">✦ ✧ ✦</span></div>
      <div class="game-actions">${game.target?(done(game.target)?`<strong>${game.target==='board'?'✓ Доска готова. Библиотека открыта!':game.target==='books'?'✓ Книги на полках':'✓ Новая парта на месте'}</strong>`:buy(game.target)):'<p class="muted">Выбери предмет в комнате, чтобы узнать, как его восстановить.</p>'}
      ${game.target&&!done(game.target)&&data.balance<display(game.target).cost?'<button class="secondary" data-page="practice">Заработать очки</button>':''}</div>`}
    ${done('board')||done('desk')||done('books')?'<p class="mock-achievement">🏅 Первый ремонт</p>':''}
    <details><summary>Сменить героя</summary><div class="finding-actions"><button class="secondary" data-pet="gray">СберКот</button><button class="secondary" data-pet="ginger">СберКошка</button></div></details>
    <p class="feedback" role="status">${game.effect?'Готово! Школа стала уютнее.':''}</p>${message}</section>`;
}
