import { assess, base, challenge, changes, predictions, runExperiment } from './mirror-lesson.js';
import { objectives, levels, remediation, nextRemediation } from './mirror-quest.js';
import { schools, tones } from './mirror-content.js';

const view = document.querySelector('#view');
const voice = document.querySelector('#voice');
const announcement = document.querySelector('#announcement');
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
let phase = 'guide';
let level = 'practice';
let panel = null;
let change = null;
let prediction = null;
let result = null;

let tests = 0;
let lens = false;
let trial;

let boardNote = '';

let previousAttempt = null;
let mood = 'curious';
let message = '';
let walkFloor = 1;
let room;
let coached = false;
let diagnostic = false;
let remediationDone = false;
let remediationTried = false;
let writtenAnswer = {};
let runTimer;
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
    <div class="opening"><div>
      <p class="kicker"><i></i> MIRROR · Школа открытий</p>
      <h1 id="school-heading">Здесь гипотезы <em>проверяют сами.</em></h1>
      <p class="opening-note">Зайди в одну из четырёх школ, найди проводника и проверь свою догадку настоящим игровым опытом.</p>
    </div><div class="opening-portal" aria-hidden="true"><div class="portal-ring"><span>◇</span></div></div></div>
    <h2 class="school-question">В какой школе тебе было бы интереснее учиться?</h2>
    <div class="school-grid">${Object.entries(schools).map(([id, s]) => `<button type="button" data-do="school:${id}" class="school-card school-${id}">
      <span class="school-art"></span><span class="school-shade"></span>
      <img class="school-hero" src="${s.portrait}" alt="">
      <span class="school-label"><small>${s.theme}</small><strong>${s.name}</strong><span>Войти в школу <b aria-hidden="true">↗</b></span></span>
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
  return `<section class="instrument ${phase === 'running' ? 'is-running' : showing ? 'is-revealed' : ''}" aria-label="Зеркало опыта">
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

function upstairs() {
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
    ${school === 'garden' ? `<section class="workbench" aria-label="Карта экспедиций"><div><p class="label">Карта экспедиций</p><h2>Куда отправится Мира</h2></div><ul class="parts"><li>Тайны зелёного леса · лупа</li><li>Затерянный остров · компас</li><li>Мир внутри капли · микроскоп</li><li>Выше облаков · метеостанция</li><li>За горизонтом Земли · телескоп</li></ul><div>${placed.has('garden') ? btn('Открыть виды из экспедиции', 'window', 'secondary') : 'Собери первое изобретение, чтобы открыть лес.'}</div></section>` : ''}
    ${placed.has(school) ? `<p class="museum-quote">«${current().craftLine}»</p>` : ''}
  </section>`;
}

function walk() {
  return `<section class="walk stage-surface" aria-label="Школа от первого лица">
    <div class="walk-world">
      <div class="quest-hud">
        <p class="quest-location"><strong id="walk-floor">1 этаж</strong> <span>·</span> ${current().theme}</p>
        <div class="quest-objective"><span id="quest-arrow" aria-hidden="true">↑</span><p id="walk-goal" role="status"></p></div>
        <p id="walk-distance" aria-hidden="true"></p>
        <p id="walk-bag" hidden></p>
      </div>
      <div class="quest-toolbar">
        <button type="button" class="quest-tool" data-do="help" aria-label="Управление и подсказка">?</button>
        <button type="button" class="quest-tool" data-do="avatar" aria-label="Сменить спутника"><img alt="" src="/assets/avatar-${avatar}.webp"></button>
        ${btn('Выбрать школу', 'schools', 'quest-tool')}
      </div>
      <p id="walk-help">WASD или кнопки · Потяни, чтобы оглядеться · E, чтобы взаимодействовать</p>
      <div class="walk-controls" aria-label="Управление движением">
        <button type="button" data-move="ArrowLeft" aria-label="Повернуть влево">↺</button>
        <button type="button" data-move="KeyW" aria-label="Идти вперёд">↑</button>
        <button type="button" data-move="ArrowRight" aria-label="Повернуть вправо">↻</button>
        <button type="button" data-move="KeyA" aria-label="Идти влево">←</button>
        <button type="button" data-move="KeyS" aria-label="Идти назад">↓</button>
        <button type="button" data-move="KeyD" aria-label="Идти вправо">→</button>
      </div>
      <div id="walk-fallback" hidden></div>
      <dialog class="quest-dialog" aria-label="Карточка взаимодействия"><div id="quest-panel"></div></dialog>
    </div>
  </section>`;
}

function assessment() {
  return `<div class="step"><p class="kicker">${diagnostic ? 'Проверка уровня' : 'Новое дело'}</p><h1>${diagnostic ? 'Сразу к задаче' : 'Новая тележка'}</h1>
    <p>Масса тележки — <strong>${trial.mass} кг</strong>. Моторы тянут с силой <strong>${trial.right} Н вправо</strong> и <strong>${trial.left} Н влево</strong>. Тележка пока стоит.</p>
    ${coached || level === 'practice' && !diagnostic ? '<p class="inline-feedback">Сначала найди разность сил. Затем раздели её на массу. Ускорение направлено в сторону большей силы.</p>' : ''}
    <form id="assessment"><div class="fields">
      <label>Модуль равнодействующей, Н<input name="force" inputmode="decimal" autocomplete="off" required value="${escape(writtenAnswer.force ?? '')}"></label>
      <label>Модуль ускорения, м/с²<input name="acceleration" inputmode="decimal" autocomplete="off" required value="${escape(writtenAnswer.acceleration ?? '')}"></label>
      <label>Куда направлено ускорение?<select name="direction" required><option value="">Выбери направление</option><option value="right" ${writtenAnswer.direction === 'right' ? 'selected' : ''}>Вправо</option><option value="left" ${writtenAnswer.direction === 'left' ? 'selected' : ''}>Влево</option></select></label>
    </div><button class="primary" type="submit">Проверить решение</button></form></div>`;
}

function panelContent() {
  switch (panel) {
    case 'guide': return `<div class="step"><h1>Одна сила, две тележки</h1>
      <p>У дверей мастерской спорят. Правда ли, что при одинаковой тяге обе тележки разгонятся одинаково, даже с разным грузом? Помоги проверить.</p>
      <div class="choices">${btn('Начать с подсказками', 'begin:practice')}${btn('Пройти самостоятельно', 'begin:independent', 'choice')}${btn('Сразу решить задачу', 'diagnose', 'secondary')}</div></div>`;
    case 'prediction': return `<div class="step"><h1>Твой прогноз</h1>
      <p>Оба мотора тянут с силой 12 Н. Левая тележка весит 4 кг, правая с грузом — 8 кг. Как разгонится правая по сравнению с левой?</p>
      <div class="choices">${Object.entries(predictions).map(([id, label]) => btn(label, 'predict:' + id, 'choice')).join('')}</div>
      <form class="claim-form" id="claim"><label for="claim-text">Хочу предложить свою версию</label><div><input id="claim-text" name="claim" maxlength="160" placeholder="Например, сила всегда равна массе на ускорение?"><button class="secondary" type="submit">Обсудить</button></div></form>
      <p id="claim-feedback" class="inline-feedback" aria-live="polite"></p></div>`;
    case 'reflection': return `${mirror()}<div class="step"><h1>Что показало зеркало?</h1>
      <div class="feedback-grid">
        <div><span class="label">Что ты сделал верно</span><p>Ты поменял только массу. Тяга осталась 12 Н у обеих тележек.</p></div>
        <div><span class="label">Прогноз и опыт</span><p>${result.matches === null ? 'Теперь у тебя есть измерения.' : result.matches ? 'Твой прогноз совпал с опытом.' : 'Твой прогноз разошёлся с опытом.'} За каждую секунду скорость левой росла на 3 м/с, а правой — на 1,5 м/с.</p></div>
        <div><span class="label">Твой следующий ход</span><p>Объясни на доске, почему при той же тяге груз изменил разгон.</p></div>
      </div>${btn('Идти к доске', 'board-walk')}</div>`;
    case 'board': return `<div class="step"><h1>Запись на доске</h1>
      <p>При одинаковой силе более тяжёлая тележка…</p>
      <label for="chalk">Твоя заметка</label><textarea id="chalk" rows="2" maxlength="170" placeholder="Что изменилось и что осталось прежним?">${escape(boardNote)}</textarea>
      <div class="choices">${btn('Разгоняется медленнее', 'reason:mass', 'choice')}${btn('Разгоняется так же', 'reason:same', 'choice')}</div>
      ${coached ? '<p class="inline-feedback">В зеркале у тележки без груза было 3 м/с². У тележки с грузом — 1,5 м/с². Какое число меньше?</p>' : ''}</div>`;
    case 'assessment': return assessment();
    case 'remediation': {
      const step = remediation[nextRemediation(previousAttempt)];
      const correct = ['force', 'direction', 'acceleration'].filter(key => previousAttempt[key]).length;
      return `<div class="step"><p class="kicker">Твой дополнительный мини-квест</p><h1>Проверим один шаг</h1>
        <p>${correct ? `Верных частей в прошлой попытке: ${correct} из 3.` : 'Начни с короткого опыта на других числах.'}</p>
        <p>${step.question}</p>
        <div class="choices">${remediationDone ? btn('Вернуться к своей задаче', 'retry') : step.options.map((label, index) => btn(label, 'remedy:' + index, 'choice')).join('')}</div>
        ${remediationTried || remediationDone ? `<p class="inline-feedback">${step.explain}</p>` : ''}</div>`;
    }
    case 'passed': return `<div class="step"><h1>${diagnostic ? 'Проверка уровня пройдена' : current().reward}</h1>
      <p>${diagnostic ? 'Ключ проверки уже у тебя. За две оставшиеся детали можно провести опыт в школе и собрать артефакт.' : current().letter + ' Поднимись по лестнице и осмотри стол мастерской.'}</p>
      ${btn(diagnostic ? 'Пойти к шкафу' : 'Идти к лестнице', 'close')}</div>`;
    case 'museum': return upstairs();
    case 'help': return `<div class="step"><h1>Как исследовать школу</h1>
      <p>Ходи клавишами WASD или кнопками внизу. Потяни мышью или пальцем по комнате, чтобы оглядеться. Подойди к предмету и нажми его метку или клавишу E.</p>
      <p>Прозрачная стрелка показывает следующий шаг. По лестнице справа можно подняться в музей в любой момент.</p>
      ${btn('Продолжить', 'close')}</div>`;
    default: return '';
  }
}

function render(focus = false) {
  document.documentElement.dataset.school = school;
  document.documentElement.dataset.screen = page;
  if (page !== 'game') {
    room?.dispose();
    room = null;
    view.innerHTML = page === 'schools' ? schoolPicker() : tonePicker();
    if (focus) {
      const heading = view.querySelector('h1');
      heading.tabIndex = -1;
      heading.focus();
    }
    return;
  }
  if (!view.querySelector('.walk-world')) {
    view.innerHTML = walk();
    const host = view.querySelector('.walk-world');
    const dialog = host.querySelector('dialog');
    dialog.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
    import('./mirror-walk.js').then(({ enterRoom }) => {
      if (!host.isConnected) return;
      room = enterRoom(host, school, onObject, floor => {
        walkFloor = floor;
        refreshWorld();
      }, { hero: current(), repaired: collection.has(school), exhibited: placed.has(school) });
      refreshWorld();
      host.querySelector('canvas').focus({ preventScroll: true });
    }).catch(() => {
      if (!host.isConnected) return;
      host.dataset.fallback = '';
      host.querySelector('#walk-help').textContent = '3D недоступно на этом устройстве. Тот же квест можно пройти с кнопками ниже.';
      refreshWorld();
    });
  }
  refreshWorld();
  const dialog = view.querySelector('dialog');
  if (panel) {
    const talks = ['guide', 'prediction', 'reflection', 'board', 'assessment', 'remediation', 'passed'].includes(panel);
    dialog.classList.toggle('museum-dialog', panel === 'museum');
    dialog.querySelector('#quest-panel').innerHTML = `${btn('Закрыть', 'close', 'dialog-close')}${talks ? speaker() : ''}${panelContent()}`;
    if (!dialog.open) dialog.showModal();
    const heading = dialog.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  } else if (dialog.open) {
    dialog.close();
    view.querySelector('canvas')?.focus({ preventScroll: true });
  }
}

function refreshWorld() {
  const host = view.querySelector('.walk-world');
  if (!host) return;
  const [target, instruction] = walkFloor === 2 ? ['museum', 'Осмотри витрины или спустись, чтобы продолжить дело.'] :
    phase === 'complete' && placed.has(school) ? [null, 'Артефакт выставлен. Можешь исследовать школу.'] : objectives[phase];
  const goal = host.querySelector('#walk-goal');
  if (goal.textContent !== instruction) goal.textContent = instruction;
  host.querySelector('#walk-floor').textContent = walkFloor + ' этаж';
  const bag = host.querySelector('#walk-bag');
  const inventory = [...(phase === 'carry' ? ['Груз 4 кг'] : []), ...(lens ? [artifacts[Object.keys(schools).indexOf(lens)][0]] : [])];
  bag.hidden = !inventory.length;
  bag.textContent = inventory.length ? 'Рюкзак · ' + inventory.join(' · ') : '';
  host.querySelector('.quest-toolbar img').src = `/assets/avatar-${avatar}.webp`;
  const active = { guide: true, cabinet: phase === 'cabinet', weight: phase === 'weight',
    bench: phase === 'carry' || panel === 'prediction' || phase === 'prediction',
    switch: phase === 'power', mirror: phase === 'reflection' || ['boardWalk','challengeWalk','complete'].includes(phase),
    board: ['boardWalk','challengeWalk'].includes(phase), museum: true, ascend: true, descend: true, window: true };
  room?.update({ target, active, phase, result, hasCargo: change === 'mass', exhibited: placed.has(school), level });
  if ('fallback' in host.dataset) {
    const labels = { guide: 'Поговорить с проводником', cabinet: 'Открыть шкаф', weight: 'Взять груз', bench: 'Правая тележка', switch: 'Запустить тележки', mirror: 'Посмотреть в зеркало', board: 'Доска', ascend: 'Подняться в музей', descend: 'Спуститься на первый этаж', museum: 'Осмотреть витрины' };
    const actions = walkFloor === 1 ? [target, 'ascend'] : ['museum', 'descend'];
    const fallback = host.querySelector('#walk-fallback');
    fallback.hidden = false;
    fallback.innerHTML = [...new Set(actions)].filter(key => key && active[key]).map(id => btn(labels[id], 'object:' + id)).join('');
  }
}

function closePanel() {
  if (panel === 'board') boardNote = view.querySelector('#chalk')?.value ?? boardNote;
  if (panel === 'assessment') writtenAnswer = Object.fromEntries(new FormData(view.querySelector('#assessment')));
  panel = null;
  render();
}

function showPanel(name, line, emotion = 'curious') {
  panel = name;
  if (line) say(line, emotion);
  else render();
}

function startTask(isDiagnostic) {
  diagnostic = isDiagnostic;
  coached = false;
  trial = challenge(tests++);
  writtenAnswer = {};
  showPanel('assessment', isDiagnostic ? 'Попробуй решить самостоятельно. По ответу я подберу следующий шаг.' : 'Те же принципы, новые условия. Что получится?');
}

function run() {
  phase = 'running';
  result = runExperiment(change, prediction);
  closePanel();
  runTimer = setTimeout(() => {
    phase = 'reflection';
    earn('prism');
    refreshWorld();
  }, 2000);
}

function onObject(id) {
  if (id === 'guide') {
    if (phase === 'guide') showPanel('guide', current().intro);
    else showPanel('help');
  }
  if (id === 'cabinet' && phase === 'cabinet') phase = 'weight';
  if (id === 'weight' && phase === 'weight') phase = 'carry';
  if (id === 'bench' && ['carry', 'prediction'].includes(phase)) {
    phase = 'prediction';
    change = 'mass';
    showPanel('prediction', tones[tone].forecast);
  }
  if (id === 'switch' && phase === 'power') run();
  if (id === 'mirror' && result && phase !== 'running') {
    const line = result.matches === null ? 'Теперь у тебя есть наблюдение. Что изменилось у правой тележки?' :
      tones[tone][result.matches ? 'match' : 'mismatch'];
    showPanel('reflection', line, result.matches ? 'happy' : 'thoughtful');
  }
  if (id === 'board') {
    if (phase === 'boardWalk') showPanel('board', 'Закончи фразу по результату опыта. Можно добавить свои слова.');
    if (phase === 'challengeWalk' && !trial) startTask(false);
    else if (phase === 'challengeWalk' && previousAttempt && !previousAttempt.passed && !remediationDone) showPanel('remediation');
    else if (phase === 'challengeWalk') showPanel('assessment');
  }
  if (id === 'museum' && walkFloor === 2) showPanel('museum');
  if (id === 'ascend' || id === 'descend') walkFloor = id === 'ascend' ? 2 : 1;
  refreshWorld();
}

view.addEventListener('click', event => {
  const action = event.target.closest('button[data-do]')?.dataset.do;
  if (!action) return;
  const [type, arg] = action.split(':');
  if (type === 'school' && own(schools, arg)) {
    clearTimeout(runTimer);
    school = arg;
    page = 'tone';
    phase = 'guide';
    panel = null;
    level = 'practice';
    walkFloor = 1;
    change = prediction = result = trial = previousAttempt = null;
    diagnostic = coached = remediationDone = false;
    boardNote = '';
    say('Как тебе было бы комфортнее общаться?');
    view.querySelector('h1').tabIndex = -1;
    view.querySelector('h1').focus();
  }
  if (type === 'tone' && own(tones, arg)) {
    tone = arg;
    page = 'game';
    if (speakingSupported) speechSynthesis.cancel();
    render();
  }
  if (type === 'schools') {
    if (speakingSupported) speechSynthesis.cancel();
    clearTimeout(runTimer);
    page = 'schools';
    render(true);
  }
  if (type === 'help') showPanel('help');
  if (type === 'object') onObject(arg);
  if (type === 'close') closePanel();
  if (type === 'repeat') say(message, mood, false);
  if (type === 'avatar') {
    avatar = avatar === 'ginger' ? 'gray' : 'ginger';
    save();
    refreshWorld();
  }
  if (type === 'begin' && own(levels, arg)) {
    level = arg;
    phase = 'cabinet';
    closePanel();
  }
  if (type === 'diagnose') {
    phase = 'challengeWalk';
    level = 'independent';
    startTask(true);
  }
  if (type === 'predict' && own(predictions, arg)) {
    prediction = arg;
    phase = 'power';
    closePanel();
  }
  if (type === 'board-walk') {
    if (phase === 'reflection') phase = 'boardWalk';
    closePanel();
  }
  if (type === 'reason') {
    boardNote = view.querySelector('#chalk').value;
    if (arg === 'mass') {
      earn('seal');
      phase = 'challengeWalk';
      startTask(false);
    } else {
      coached = true;
      say('Сравни числа из зеркала. Какую тележку было труднее разогнать?', 'thoughtful');
    }
  }
  if (type === 'remedy') {
    const step = remediation[nextRemediation(previousAttempt)];
    remediationTried = true;
    remediationDone = Number(arg) === step.correct;
    say(remediationDone ? 'Верно. Теперь примени этот ход в своей задаче.' : 'Разберём этот ход на коротком примере.', remediationDone ? 'happy' : 'thoughtful');
  }
  if (type === 'retry') showPanel('assessment', 'Верные ответы сохранены. Попробуй поправить остальные.');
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
    closePanel();
  }
});

view.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));
  if (form.id === 'claim') {
    if (!data.claim?.trim()) return;
    const reply = /не\s*равно|≠/.test(data.claim) ?
      'Ты говоришь про одну приложенную силу или про сумму всех сил? В этом опыте мы сравниваем равнодействующие. Какой прогноз следует из твоей версии?' :
      'Что мы увидим, если твоя версия верна? Выбери прогноз и проверь его запуском.';
    view.querySelector('#claim-feedback').textContent = reply;
    return;
  }
  if (form.id !== 'assessment') return;
  previousAttempt = assess(trial, data);
  if (!previousAttempt.passed) {
    writtenAnswer = Object.fromEntries(Object.entries(data).filter(([key]) => previousAttempt[key]));
    remediationTried = remediationDone = false;
    coached = true;
    showPanel('remediation', 'Я подобрал короткое задание по тому шагу, который стоит проверить.', 'thoughtful');
    return;
  }
  earn('key');
  if (diagnostic) {
    phase = 'cabinet';
  } else {
    collection.add(school);
    phase = 'complete';
  }
  save();
  showPanel('passed', tones[tone].success, 'happy');
});

if (!speakingSupported) voice.hidden = true;
voice.addEventListener('click', () => {
  voiceOn = !voiceOn;
  voice.textContent = voiceOn ? 'Голос вкл.' : 'Голос выкл.';
  voice.setAttribute('aria-pressed', String(voiceOn));
  if (voiceOn && view.querySelector('.character')) say(message, mood, false);
  else if (speakingSupported) speechSynthesis.cancel();
});

render();
