import { assess, base, challenge, changes, predictions, runExperiment } from './mirror-lesson.js';
import { schools, tones } from './mirror-content.js';

const view = document.querySelector('#view');
const voice = document.querySelector('#voice');
const announcement = document.querySelector('#announcement');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'mirror-openings-v1';
const speakingSupported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { saved = {}; }
const own = (data, id) => typeof id === 'string' && Object.hasOwn(data, id);
const collection = new Set((Array.isArray(saved?.collection) ? saved.collection : []).filter(id => own(schools, id)));
const partNames = { prism: 'Призма опыта', seal: 'Печать вывода', key: 'Ключ проверки' };
const earned = {};
for (const id of Object.keys(schools)) {
  const ids = saved?.earned?.[id];
  earned[id] = new Set(Array.isArray(ids) ? ids.filter(key => own(partNames, key)) : []);
}
const crafted = new Set((Array.isArray(saved?.crafted) ? saved.crafted : []).filter(id => own(schools, id)));
const placed = new Set((Array.isArray(saved?.placed) ? saved.placed : []).filter(id => crafted.has(id)));
let school = 'archive';
let tone = 'warm';
let avatar = saved?.avatar === 'ginger' ? 'ginger' : 'gray';
let voiceOn = false;
let speechId = 0;
let speechTimer;
let page = 'schools';
let stage = 'workshop';
let change = null;
let prediction = null;
let result = null;
let mounted = false;
let tests = 0;
let lens = false;
let trial;
let prepared = false;
let boardNote = '';
let reason = '';
let previousAttempt = null;
let mood = 'curious';
let message = '';
let walkFloor = 1;
let releaseRoom;
const artifacts = [
  ['Линза исследователя', 'Сравнивать опыты, меняя одно условие за раз', '◈'],
  ['Королевские весы', 'Сравнивать массы платформ перед запуском', '✿'],
  ['Пульт испытателя', 'Проверять параметры роботов перед тестом', 'ϟ'],
  ['Экспедиционная лупа', 'Рассматривать снаряжение и сравнивать его массу', '✦'],
];

const btn = (label, action, style = 'primary') => `<button class="${style}" type="button" data-do="${action}">${label}</button>`;
const current = () => schools[school];
const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const units = n => new Intl.NumberFormat('ru', { maximumFractionDigits: 2 }).format(n);

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      avatar, collection: [...collection], crafted: [...crafted], placed: [...placed],
      earned: Object.fromEntries(Object.entries(earned).map(([id, parts]) => [id, [...parts]])),
    }));
  } catch {}
}

function earn(part) {
  if (earned[school].has(part)) return;
  earned[school].add(part);
  save();
  announcement.textContent = 'Новая деталь для мастерской: ' + partNames[part];
}

function say(text, nextMood = 'curious', repaint = true) {
  message = text;
  mood = nextMood;
  if (repaint) render();
  const id = ++speechId;
  clearTimeout(speechTimer);
  if (speakingSupported) speechSynthesis.cancel();
  const panel = view.querySelector('.character');
  if (!panel) return;
  const begin = () => { if (id === speechId) panel.classList.add('speaking'); };
  const end = () => { if (id === speechId) panel.classList.remove('speaking'); };
  begin();
  speechTimer = setTimeout(end, Math.min(5600, Math.max(1000, text.length * 52)));
  if (!voiceOn || !speakingSupported) return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = 'ru-RU';
  line.pitch = current().frequency;
  line.rate = tone === 'quiet' ? 0.87 : 0.96;
  line.onstart = begin;
  line.onend = end;
  line.onerror = end;
  speechSynthesis.speak(line);
}

function speaker() {
  const hero = current();
  return `<div class="character" data-mood="${mood}">
    <figure class="portrait portrait-${school}">
      <img src="${hero.portrait}" alt="${hero.hero}">
      <i class="mouth" aria-hidden="true"></i>
      <span class="reaction" aria-hidden="true">${({ curious: '✦', surprised: '!', happy: '✧', thoughtful: '…' })[mood]}</span>
    </figure>
    <div class="speech"><p class="speaker-name">${hero.hero}</p><p id="hero-line">${escape(message)}</p>
    ${btn('Повторить реплику', 'repeat', 'replay')}</div>
  </div>`;
}

function schoolPicker() {
  return `<section class="entrance" aria-labelledby="school-heading">
    <div class="opening"><p class="kicker"><i></i> Порталы MIRROR</p>
      <h1 id="school-heading">В какой школе тебе было бы <em>интереснее</em> учиться?</h1>
      <p class="opening-note">Выбери школу. Её герой встретит тебя и откроет первое дело.</p>
    </div>
    <div class="school-grid">${Object.entries(schools).map(([id, s]) => `<button type="button" data-do="school:${id}" class="school-card school-${id}">
      <span class="school-art"></span><span class="school-shade"></span>
      <img class="school-hero" src="${s.portrait}" alt="">
      <span class="school-label"><small>${s.theme}</small><strong>${s.name}</strong><span>Войти в школу</span></span>
    </button>`).join('')}</div>
  </section>`;
}

function tonePicker() {
  return `<section class="room-entry stage-surface" aria-labelledby="tone-heading">
    <div class="entry-art"><p class="kicker">${current().theme}</p><p class="entry-school">${current().name}</p>${speaker()}</div>
    <div class="entry-panel">
      <h1 id="tone-heading">Как тебе было бы комфортнее общаться?</h1>
      <div class="tone-grid">${Object.entries(tones).map(([id, style]) => `<button type="button" class="tone" data-do="tone:${id}">
        <span aria-hidden="true">${style.icon}</span><strong>${style.title}</strong><small>${style.description}</small>
      </button>`).join('')}</div>
      ${btn('Выбрать другую школу', 'schools', 'secondary')}
    </div>
  </section>`;
}

function navigation() {
  const upstairs = ['stairs', 'museum'].includes(stage);
  return `<nav class="lab-nav" aria-label="Школа">
    <span class="lab-name">${current().name}</span>
    <button class="tab" data-do="floor:workshop" type="button" aria-current="${upstairs ? 'false' : 'location'}">Первый этаж</button>
    <button class="tab" data-do="floor:stairs" type="button" aria-current="${upstairs ? 'location' : 'false'}">Лестница</button>
    <button class="tab" data-do="floor:museum" type="button">Музей <span>${collection.size} / 4</span></button>
    <button class="tab" data-do="floor:walk" type="button" aria-current="${stage === 'walk' ? 'location' : 'false'}">От первого лица</button>
    ${stage === 'walk' ? '<button class="tab" data-do="floor:window" type="button">Посмотреть из окна</button>' : ''}
    <button class="avatar" data-do="avatar" type="button"><img alt="" src="/assets/avatar-${avatar}.webp"><span>${avatar === 'ginger' ? 'СберКошка' : 'СберКот'}</span></button>
  </nav>`;
}

function car() {
  return '<span class="cart" aria-hidden="true"><i></i><b></b><small></small></span>';
}

function track(label, acceleration, distance, index, showing) {
  const value = Number.isFinite(distance) ? distance : 0;
  return `<div class="lane lane-${index}" style="--travel:${Math.min(83, value / 8 * 83)}%">
    <div class="lane-label"><strong>${label}</strong><span>${showing ? `${units(acceleration)} м/с² · ${units(distance)} м` : 'На старте'}</span></div>
    <div class="lane-stage"><div class="rail"></div>${car()}<div class="distance-pin" aria-hidden="true"></div></div>
  </div>`;
}

function mirror() {
  const showing = Boolean(result);
  const setup = change ? changes[change] : base;
  return `<section class="instrument ${stage === 'running' ? 'is-running' : showing ? 'is-revealed' : ''}" aria-label="Зеркало опыта">
    <div class="instrument-head"><div class="instrument-title"><i>◈</i><div><p class="kicker">Стенд дела</p><h2>Зеркало опыта</h2></div></div><div class="time-chip">${showing ? 't = 2 с' : 't = 0 с'}</div></div>
    <div class="compare">
      <div class="prediction"><span class="label">Мой прогноз</span>
        <strong>${prediction ? predictions[prediction] : 'Фиксируется перед пуском'}</strong>
        <div class="ghost-rails" aria-hidden="true"><div></div><div></div></div>
        <small>${prediction ? 'Версия ученика сохранена' : 'Сначала выбери, что поменять'}</small>
      </div>
      <div class="model"><span class="label">Что показала модель</span>
        ${track(`Левая · 4 кг · 12 Н`, result?.first.acceleration, result?.first.distance, 'left', showing)}
        ${track(`Правая · ${setup.mass} кг · ${setup.force} Н`, result?.second.acceleration, result?.second.distance, 'right', showing)}
      </div>
    </div>
    ${lens ? `<p class="lens-tip"><strong>◈ ${artifacts[Object.keys(schools).indexOf(lens)][0]}.</strong> ${change === 'mass' ? 'Сила одинакова. Отличается только масса.' : change === 'force' ? 'Масса одинакова. Отличается только сила.' : 'Сравни две колонки и выбери, что изменить.'}</p>` : ''}
  </section>`;
}

function notes() {
  return `<div class="notes"><div><span class="label">Записка</span><p>«Разгон зависит только от силы двигателя».</p></div><div><span class="label">Другая версия</span><p>«При той же силе масса тоже меняет ускорение».</p></div></div>`;
}

function experimentPanel() {
  if (stage === 'workshop') {
    return `<div class="step"><p class="kicker">Первое дело</p><h1>Одна сила, две тележки</h1>
      <p>Обе тележки весят 4 кг. На каждую действует 12 Н. Какой опыт рассудит спор?</p>
      <details class="lore"><summary>Зачем мы проводим опыт</summary><p>${current().lore}</p></details>
      ${notes()}
      <div class="choices">${btn('Открыть шкаф с грузами', 'cabinet', 'choice')}${btn('Усилить правый двигатель', 'choose:force', 'choice')}</div>
    </div>`;
  }
  if (stage === 'cabinet') {
    return `<div class="step"><h1>Шкаф с грузами</h1><p>На полке лежит груз на 4 кг. Возьмёшь его для правой тележки?</p><div class="weight" aria-hidden="true">4 кг</div>
    ${btn('Взять груз', 'carry')}${btn('Вернуться к стенду', 'floor:workshop', 'secondary')}</div>`;
  }
  if (stage === 'carry') {
    return `<div class="step"><h1>Груз у тебя</h1><p>Установи его на правую тележку. Двигатели будут тянуть с той же силой.</p>
    ${btn('Установить груз справа', 'choose:mass')}</div>`;
  }
  if (stage === 'prediction') {
    return `<div class="step"><h1>Что будет с правой тележкой?</h1>
      <p>${change === 'mass' ? 'Справа масса стала 8 кг. Сила 12 Н осталась прежней.' : 'Справа сила выросла до 16 Н. Масса осталась 4 кг.'}</p>
      <div class="choices">${Object.entries(predictions).map(([id, label]) => btn(label, 'predict:' + id, 'choice')).join('')}</div>
      <form class="claim-form" id="claim"><label for="claim-text">Хочу предложить свою версию</label><div><input id="claim-text" name="claim" maxlength="160" placeholder="Например, разгон зависит только от силы"><button class="secondary" type="submit">Обсудить</button></div></form>
      <p id="claim-feedback" class="inline-feedback" aria-live="polite"></p>
    </div>`;
  }
  if (stage === 'power') {
    return `<div class="step"><h1>Прогноз сохранён</h1><p>${predictions[prediction]}. Теперь запусти обе дорожки одновременно.</p>
      ${btn('Запустить опыт', 'run')}${btn('Изменить прогноз', 'back-prediction', 'secondary')}</div>`;
  }
  if (stage === 'running') return '<div class="step"><h1>Сравни дорожки</h1><p>Стенд остановится на отметке двух секунд.</p><progress aria-label="Опыт идёт"></progress></div>';
  if (stage === 'reflection') {
    const outcome = result.matches === null ? 'Ты проверил установку опытом.' : result.matches ? 'Твой прогноз совпал с показанием модели.' : 'Показание модели отличается от твоего прогноза.';
    return `<div class="step"><h1>${result.separatesClaims ? 'Что рассказало зеркало?' : 'Обе версии пока подходят'}</h1>
      <div class="feedback-grid">
        <div><span class="label">Что уже верно</span><p>Ты поменял только ${change === 'mass' ? 'массу. Сила осталась 12 Н.' : 'силу. Масса осталась 4 кг.'}</p></div>
        <div><span class="label">Что показала модель</span><p>${outcome} Слева ${units(result.first.acceleration)} м/с², справа ${units(result.second.acceleration)} м/с².</p></div>
        <div><span class="label">Что проверить сейчас</span><p>${result.separatesClaims ? 'Объясни, почему тележка с грузом разгоняется медленнее.' : 'Обе версии допускают более быстрый разгон при усилении тяги. Как их отличить? Оставь силу прежней и поменяй массу.'}</p></div>
      </div>${result.separatesClaims ? btn('Записать вывод на доске', 'board') : btn('Проверить с грузом', 'cabinet')}
      ${btn('Поставить другой опыт', 'floor:workshop', 'secondary')}
    </div>`;
  }
  if (stage === 'board') {
    return `<div class="step"><h1>Запись на доске</h1>
      <p>При одинаковой силе более тяжёлая тележка…</p>
      <div class="choices">${btn('Разгоняется медленнее', 'reason:mass', 'choice')}${btn('Разгоняется так же', 'reason:same', 'choice')}</div>
      <label for="chalk">Твоя заметка к опыту</label><textarea id="chalk" rows="2" maxlength="170" placeholder="Например, что я поменял и что оставил прежним">${escape(boardNote)}</textarea>
      ${reason === 'mass' ? `<p class="inline-feedback good">Верно. При той же силе увеличение массы уменьшает ускорение.</p>${btn('Решить новую задачу', 'challenge')}` : reason === 'same' ? '<p class="inline-feedback">Сравни показания зеркала: 3 и 1,5 м/с².</p>' : ''}
    </div>`;
  }
  if (stage === 'challenge') {
    return `<div class="step"><p class="kicker">Самостоятельная проверка</p><h1>Новая тележка</h1>
      <p>Масса <strong>${trial.mass} кг</strong>. Одна сила тянет <strong>${trial.right} Н вправо</strong>, другая — <strong>${trial.left} Н влево</strong>. Найди равнодействующую и ускорение.</p>
      <form id="assessment"><div class="fields">
      <label>Модуль равнодействующей, Н<input name="force" inputmode="decimal" autocomplete="off" required></label>
      <label>Модуль ускорения, м/с²<input name="acceleration" inputmode="decimal" autocomplete="off" required></label>
      <label>Направление ускорения<select name="direction" required><option value="">Выбери направление</option><option value="right">Вправо</option><option value="left">Влево</option></select></label>
      </div><button class="primary" type="submit">Проверить решение</button></form>
    </div>`;
  }
  if (stage === 'retry') {
    const details = [['force', 'Модуль силы'], ['acceleration', 'Модуль ускорения'], ['direction', 'Направление']].map(([key, label]) =>
      `<li><strong>${label}</strong><span>${previousAttempt?.[key] ? 'Верно' : 'Проверь этот шаг'}</span></li>`).join('');
    return `<div class="step"><h1>Разберём один шаг</h1><ul class="check-list">${details}</ul>
      <p>Возьми разность сил с учётом направлений. Ускорение направлено туда же, куда равнодействующая. Модуль равнодействующей раздели на массу.</p>
      ${btn('Попробовать другие числа', 'retry')}${btn('Посмотреть опыт', 'review', 'secondary')}</div>`;
  }
  return `<div class="step finish"><p class="kicker">Дело раскрыто</p><h1>${current().reward}</h1><p>${current().letter} В мастерской наверху можно собрать артефакт из трёх найденных деталей.</p>
    ${btn('Подняться к музею', 'floor:stairs')}${btn('Выбрать другую школу', 'schools', 'secondary')}</div>`;
}

function upstairs() {
  if (stage === 'stairs') {
    return `<div class="upstairs stage-surface"><div class="stair-graphic" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
    <section class="step"><p class="kicker">Между этажами</p><h1>Лестница школы</h1>
      <p>${collection.has(school) ? 'Свет над ступенями горит. Твоё открытие уже ждёт наверху.' : 'На втором этаже — витрины открытий. Вернись к стенду, чтобы заработать первый артефакт.'}</p>
      ${btn('Подняться на второй этаж', 'floor:museum')}${btn('Спуститься к стенду', 'floor:workshop', 'secondary')}
    </section></div>`;
  }
  return `<section class="museum stage-surface">
    <div class="museum-heading"><p class="kicker">Второй этаж · ${placed.size} из 4 на витрине</p><h1>Музей открытий</h1><p>Опыты дают детали. Собери из них предмет на столе мастерской, затем поставь его в музей.</p></div>
    <section class="workbench" aria-label="Стол мастерской">
      <div><p class="label">Мастерская · ${current().name}</p><h2>${artifacts[Object.keys(schools).indexOf(school)][0]}</h2></div>
      <ul class="parts">${Object.entries(partNames).map(([id, name]) => `<li class="${earned[school].has(id) ? 'found' : ''}">${earned[school].has(id) ? '✓' : '○'} ${name}</li>`).join('')}</ul>
      <div>${collection.has(school) && earned[school].size === 3 && !crafted.has(school) ? btn('Собрать артефакт', 'craft') : ''}
      ${crafted.has(school) && !placed.has(school) ? btn('Поставить в витрину', 'display') : ''}
      ${placed.has(school) ? '<p class="good inline-feedback">Предмет уже в музее</p>' :
        !collection.has(school) ? '<p>Заверши опыт, объяснение и новую задачу, чтобы найти все детали.</p>' : ''}
      </div>
    </section>
    <div class="display">${Object.entries(schools).map(([id, item], index) => {
      const unlocked = placed.has(id);
      const [name, skill, icon] = artifacts[index];
      return `<article class="artifact ${unlocked ? 'unlocked' : 'locked'}"><div class="artifact-icon" aria-hidden="true">${unlocked ? icon : '◇'}</div>
        <p class="label">${item.name}</p><h2>${name}</h2><p>${unlocked ? skill : crafted.has(id) ? 'Собрано. Этот предмет можно выставить в музее.' : 'Материалы для предмета можно найти в этой школе.'}</p>
        ${unlocked ? btn(lens === id ? 'Прибор уже в рюкзаке' : id === 'archive' ? 'Взять линзу к стенду' : 'Взять прибор к стенду', 'lens:' + id, 'secondary') : ''}
      </article>`;
    }).join('')}</div>
    ${school === 'garden' ? `<section class="workbench" aria-label="Карта экспедиций"><div><p class="label">Карта экспедиций</p><h2>Куда отправится Мира</h2></div><ul class="parts"><li>Тайны зелёного леса · лупа</li><li>Затерянный остров · компас</li><li>Мир внутри капли · микроскоп</li><li>Выше облаков · метеостанция</li><li>За горизонтом Земли · телескоп</li></ul><div>${placed.has('garden') ? btn('Открыть виды из экспедиции', 'floor:window', 'secondary') : 'Собери первое изобретение, чтобы открыть лес.'}</div></section>` : ''}
    ${placed.has(school) ? `<p class="museum-quote">«${current().craftLine}»</p>` : ''}
    <div class="museum-actions">${btn('Спуститься по лестнице', 'floor:stairs', 'secondary')}${btn('Выбрать другую школу', 'schools', 'secondary')}</div>
  </section>`;
}

function walk() {
  return `<section class="walk stage-surface" aria-label="Прогулка по школе">
    <div class="walk-world">
      <p class="walk-title"><strong id="walk-floor">${walkFloor} этаж</strong> · ${current().name}</p>
      <p id="walk-goal">${walkFloor === 2 ? 'Цель: открой стол мастерской или осмотри витрины.' : collection.has(school) ? 'Цель: поднимись наверх и собери прибор.' : 'Цель: возьми груз в шкафу и проверь догадку на стенде.'}</p>
      <p id="walk-help">WASD — ходить. Потяни мышью или пальцем — оглядеться. Нажми метку предмета.</p>
      <div class="walk-controls" aria-label="Управление движением">
        <button type="button" data-move="ArrowLeft" aria-label="Повернуть влево">↺</button>
        <button type="button" data-move="KeyW" aria-label="Идти вперёд">↑</button>
        <button type="button" data-move="ArrowRight" aria-label="Повернуть вправо">↻</button>
        <button type="button" data-move="KeyA" aria-label="Идти влево">←</button>
        <button type="button" data-move="KeyS" aria-label="Идти назад">↓</button>
        <button type="button" data-move="KeyD" aria-label="Идти вправо">→</button>
      </div>
    </div>
  </section>`;
}

function windowView() {
  return `<section class="window-view stage-surface" aria-label="Вид из окна">
    <div class="window-picture"></div>
    <div class="window-caption step"><p class="label">${current().name}</p><h1>За окном</h1><p>Свет падает на листву и дорожку. Когда будешь готов, вернись к делу.</p>${btn('Вернуться в школу', 'floor:walk')}</div>
  </section>`;
}

function render(focus = false) {
  releaseRoom?.();
  releaseRoom = undefined;
  document.documentElement.dataset.school = school;
  if (page === 'schools') view.innerHTML = schoolPicker();
  if (page === 'tone') view.innerHTML = tonePicker();
  if (page === 'game') {
    const upper = ['stairs', 'museum'].includes(stage);
    view.innerHTML = `${navigation()}${stage === 'walk' ? walk() : stage === 'window' ? windowView() : upper ? upstairs() :
      `<div class="laboratory stage-surface"><div class="lab-left">${mirror()}</div>
      <div class="lab-right">${speaker()}${experimentPanel()}</div></div>`}`;
  }
  if (page === 'game' && stage === 'walk') {
    const host = view.querySelector('.walk-world');
    import('./mirror-walk.js').then(({ enterRoom }) => {
      if (!host.isConnected) return;
      releaseRoom = enterRoom(host, school, action => {
        if (action === 'walk:cabinet') update('cabinet', 'На полке груз на четыре килограмма.');
        else if (action === 'walk:bench') update(result ? 'reflection' : 'workshop');
        else if (action === 'walk:museum') update('museum');
        else if (action === 'walk:window') update('window');
      }, floor => {
        walkFloor = floor;
        host.querySelector('#walk-floor').textContent = floor + ' этаж';
        host.querySelector('#walk-goal').textContent = floor === 2 ? 'Цель: открой стол мастерской или осмотри витрины.' : 'Цель: возьми груз в шкафу и проверь догадку на стенде.';
      }, { initialFloor: walkFloor, repaired: collection.has(school), exhibited: placed.has(school) });
    }).catch(() => {
      if (host.isConnected) host.querySelector('#walk-help').textContent = 'Прогулка недоступна на этом устройстве. Стенд, лестница и музей открываются кнопками вверху.';
    });
  }
  if (focus) view.querySelector('h1')?.setAttribute('tabindex', '-1');
  if (focus) view.querySelector('h1')?.focus({ preventScroll: true });
}

function update(stageName, text, state = 'curious') {
  stage = stageName;
  if (text) say(text, state);
  else render();
}

function clearRun() {
  change = null;
  prediction = null;
  result = null;
  prepared = false;
  reason = '';
}

function run() {
  if (stage !== 'power' || !prepared || !prediction) return;
  result = runExperiment(change, prediction);
  update('running');
  const active = result;
  setTimeout(() => {
    if (active !== result || stage !== 'running' || page !== 'game') return;
    const line = !result.separatesClaims ? 'Обе версии допускают такой разгон. Какой другой опыт рассудит спор?' :
      result.matches === null ? 'Теперь есть показания. Как объяснишь разницу?' :
        tones[tone][result.matches ? 'match' : 'mismatch'];
    update('reflection', line, result.matches === true ? 'happy' : 'surprised');
    announcement.textContent = `Опыт завершён. Ускорения ${units(result.first.acceleration)} и ${units(result.second.acceleration)} метра в секунду в квадрате.`;
    if (result.separatesClaims) earn('prism');
  }, reduce.matches ? 20 : 1940);
}

view.addEventListener('click', event => {
  const action = event.target.closest('button[data-do]')?.dataset.do;
  if (!action) return;
  const [type, arg] = action.split(':');
  if (type === 'school' && own(schools, arg)) {
    school = arg;
    page = 'tone';
    clearRun();
    boardNote = '';
    say('Как тебе было бы комфортнее общаться?');
    view.querySelector('h1')?.setAttribute('tabindex', '-1');
    view.querySelector('h1')?.focus();
  }
  if (type === 'tone' && own(tones, arg)) {
    tone = arg;
    page = 'game';
    stage = 'workshop';
    say(`${current().intro} ${tones[tone].start}`);
  }
  if (type === 'schools') {
    if (speakingSupported) speechSynthesis.cancel();
    page = 'schools';
    render(true);
  }
  if (type === 'repeat') say(message, mood, false);
  if (type === 'avatar') {
    avatar = avatar === 'ginger' ? 'gray' : 'ginger';
    save();
    render();
  }
  if (type === 'floor') {
    if (arg === 'workshop') {
      clearRun();
      update('workshop', lens ? 'Прибор с тобой. Подсветим параметр, который ты поменяешь.' : tones[tone].start);
    } else update(arg);
  }
  if (type === 'cabinet') { clearRun(); update('cabinet', 'На полке груз на четыре килограмма.'); }
  if (type === 'carry') update('carry', 'Груз у тебя. Поставь его на правую тележку.');
  if (type === 'choose' && own(changes, arg)) {
    change = arg;
    prediction = null;
    prepared = true;
    update('prediction', 'Установка готова. Как изменится разгон правой тележки?');
  }
  if (type === 'predict' && own(predictions, arg)) {
    prediction = arg;
    update('power', 'Версия записана. Теперь сравним её с моделью.');
  }
  if (type === 'back-prediction') update('prediction');
  if (type === 'run') run();
  if (type === 'board') update('board', 'Закончи фразу по результату опыта.');
  if (type === 'reason') {
    boardNote = view.querySelector('#chalk')?.value ?? boardNote;
    reason = arg;
    if (arg === 'mass') earn('seal');
    say(arg === 'mass' ? 'Получилось. Ты связал груз с ускорением.' : 'Давай сверимся с цифрами в зеркале.', arg === 'mass' ? 'happy' : 'thoughtful');
  }
  if (type === 'challenge' && reason === 'mass') {
    boardNote = view.querySelector('#chalk')?.value ?? boardNote;
    trial = challenge(tests++);
    update('challenge', 'Новые условия. Попробуй решить самостоятельно.');
  }
  if (type === 'retry') {
    trial = challenge(tests++);
    update('challenge', 'У тебя новый набор чисел. Попробуй ещё раз.');
  }
  if (type === 'review') update('reflection');
  if (type === 'craft' && collection.has(school) && earned[school].size === 3) {
    crafted.add(school);
    save();
    announcement.textContent = 'Артефакт собран. Его можно поставить в витрину.';
    render();
  }
  if (type === 'display' && crafted.has(school)) {
    placed.add(school);
    save();
    announcement.textContent = 'Артефакт выставлен в музее.';
    render();
  }
  if (type === 'lens' && placed.has(arg)) {
    lens = arg;
    clearRun();
    update('workshop', 'Прибор покажет, что ты изменил в установке.');
  }
});

view.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (form.id === 'claim') {
    if (!data.claim?.trim()) return;
    const reply = /не\s*равно|≠/.test(data.claim) ?
      'Ты говоришь про одну приложенную силу или про сумму всех сил? В этом опыте сила в условиях — её сумма. Какой прогноз следует из твоей версии?' :
      /равно|одинак|сил|масс/i.test(data.claim) ?
      'Какой прогноз следует из твоей версии? Выбери на стенде: быстрее, медленнее или так же.' :
      'Чтобы проверить эту мысль, уточним наблюдение: правая тележка разгонится быстрее, медленнее или так же?';
    view.querySelector('#claim-feedback').textContent = reply;
    return;
  }
  if (form.id !== 'assessment' || stage !== 'challenge') return;
  previousAttempt = assess(trial, data);
  if (!previousAttempt.passed) {
    update('retry', 'Пока не всё сошлось. Давай посмотрим, какой шаг стоит проверить.', 'thoughtful');
    return;
  }
  collection.add(school);
  earn('key');
  save();
  update('complete', tones[tone].success, 'happy');
});

if (!speakingSupported) voice.hidden = true;
voice.addEventListener('click', () => {
  voiceOn = !voiceOn;
  voice.textContent = voiceOn ? 'Голос вкл.' : 'Голос выкл.';
  voice.setAttribute('aria-pressed', String(voiceOn));
  if (voiceOn && page !== 'schools') say(message, mood, false);
  else if (speakingSupported) speechSynthesis.cancel();
});

render();
