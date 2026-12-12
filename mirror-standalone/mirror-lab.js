import { makeLesson, schools } from './mirror-lab-model.js';
import { availableAI, generateRecipe } from './mirror-local-ai.js';
import { readAssignment } from './mirror-assignment.js';

const view = document.querySelector('#view');
const voiceControl = document.querySelector('#voice');
const params = new URLSearchParams(location.search);
const assignment = readAssignment();
let school = Object.hasOwn(schools, params.get('school')) ? params.get('school') : 'archive';
let voice = false;
let lesson;
let topic;
let showMath;
let variant;
let trialIndex;
let stage;
let prediction;
let generation;
const progressKey = 'mirror-lab-recall-v1';
const topics = { motion: 'Сила, масса и разгон', balance: 'Почему две силы могут уравновеситься' };

function node(tag, label = '', props = {}) {
  const element = document.createElement(tag);
  element.textContent = label;
  for (const [key, value] of Object.entries(props)) element.setAttribute(key, value);
  return element;
}

function button(text, onClick, secondary = false) {
  const element = node('button', text, { type: 'button', class: secondary ? 'lab-secondary' : 'lab-action' });
  element.onclick = onClick;
  return element;
}

function select(label, options, value) {
  const field = node('label', label);
  const input = node('select');
  for (const [id, title] of Object.entries(options)) input.add(node('option', title, { value: id }));
  input.value = value;
  field.append(input);
  return { field, input };
}

function recall() {
  try { return JSON.parse(localStorage.getItem(progressKey) || 'null'); } catch { return null; }
}

function home() {
  voiceStop();
  const form = node('form', '', { class: 'lab-form' });
  const schoolPicker = select('Школа', Object.fromEntries(Object.entries(schools).map(([id, [name]]) => [id, name])), school);
  const topicPicker = select('Что исследуем?', topics, topic ?? 'motion');
  const level = select('Как объяснять?', { simple: 'С нуля · без формул', numbers: 'С формулой и числами' }, showMath ? 'numbers' : 'simple');
  const start = node('button', 'Создать исследование', { type: 'submit', class: 'lab-action' });
  form.append(schoolPicker.field, topicPicker.field, level.field, start);
  const status = node('p', '', { role: 'status', class: 'lab-feedback' });
  form.onsubmit = event => {
    event.preventDefault();
    generation?.abort();
    school = schoolPicker.input.value;
    startLesson(topicPicker.input.value, level.input.value === 'numbers');
  };
  const card = node('section', '', { class: 'lab-paper' });
  card.append(node('h1', 'Мастерская экспериментов'), node('p', 'Собери установку, запиши догадку и проверь её. Тема, школа и способ объяснения задают новое расследование.'), form);
  const past = recall();
  if (past && Object.hasOwn(topics, past.topic) && Number.isFinite(past.when) && Date.now() >= past.when) {
    card.append(button('Вспомнить открытие на новом примере', () => {
      startLesson(past.topic, Boolean(past.math), Number.isInteger(past.variant) ? (past.variant + 1) % 3 : undefined);
      stage = 'transfer';
      render();
    }, true));
  }
  view.replaceChildren(shell(card));
  availableAI().then(mode => {
    if (!mode || !form.isConnected) return;
    const ai = button('Создать исследование с ИИ', async () => {
      const request = new AbortController();
      generation = request;
      const timeout = setTimeout(() => request.abort(), mode === 'browser' ? 20000 : 150000);
      ai.disabled = true;
      const selection = { school: schoolPicker.input.value, topic: topicPicker.input.value, numbers: level.input.value === 'numbers' };
      status.textContent = 'Придумываю вариант опыта…';
      try {
        const recipe = await generateRecipe(mode, {
          ...selection,
          seed: crypto.getRandomValues(new Uint32Array(1))[0] % 1000,
        }, progress => {
          if (progress >= 0 && progress < 1) status.textContent = `Загрузка модели · ${Math.round(progress * 100)}%`;
        }, request.signal);
        if (!form.isConnected || request.signal.aborted) return;
        school = selection.school;
        startLesson(selection.topic, selection.numbers, undefined, recipe);
      } catch {
        if (form.isConnected) status.textContent = 'Модель не ответила. Можно создать проверенный вариант кнопкой выше.';
      } finally {
        clearTimeout(timeout);
        if (generation === request) generation = undefined;
        ai.disabled = false;
      }
    }, true);
    if (mode === 'download') {
      const details = node('details');
      details.append(node('summary', 'ИИ на этом устройстве'), node('p','При первом запуске браузер загрузит модель размером в несколько сотен мегабайт. Удобнее запускать по Wi‑Fi.'), ai, status);
      form.append(details);
    } else {
      form.append(ai, status);
    }
  });
}

function shell(content) {
  document.documentElement.dataset.school = school;
  const layout = node('div', '', { class: 'lab-shell' });
  const room = node('aside', '', { class: 'lab-room' });
  room.style.setProperty('--school-art', `url('/assets/mirror-${school}.webp')`);
  room.append(node('strong', schools[school][0]), node('span', schools[school][1]));
  layout.append(room, content);
  return layout;
}

function startLesson(selected, numbers, chosenVariant, recipe) {
  topic = selected;
  showMath = numbers;
  variant = chosenVariant ?? recipe?.scene ?? crypto.getRandomValues(new Uint32Array(1))[0] % 3;
  lesson = makeLesson(school, topic, variant, recipe);
  trialIndex = 0;
  prediction = null;
  stage = 'intro';
  render();
}

function voiceStop() { window.speechSynthesis?.cancel(); }

function speak(text, speaker = 0) {
  if (!voice || !window.speechSynthesis) return;
  voiceStop();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = 'ru-RU';
  line.rate = .94;
  line.pitch = speaker ? 1.07 : .89;
  speechSynthesis.speak(line);
}

function setVoice(enabled) {
  voice = enabled;
  voiceControl.textContent = enabled ? 'Голос вкл.' : 'Голос выкл.';
  voiceControl.setAttribute('aria-pressed', String(enabled));
  if (!enabled) voiceStop();
}

voiceControl.hidden = !window.speechSynthesis;
voiceControl.onclick = () => {
  setVoice(!voice);
  if (voice) {
    const line = view.querySelector('.lab-voice p');
    if (line) speak(line.textContent);
  }
};

function say(card, line, speaker = 0) {
  const bubble = node('div', '', { class: 'lab-voice' });
  bubble.append(node('strong', speaker ? school === 'garden' ? 'Профессор Вольт' : 'Мира' : lesson.guide), node('p', line));
  if (window.speechSynthesis) bubble.append(button('▶ Послушать', () => { setVoice(true); speak(line, speaker); }, true));
  card.append(bubble);
}

function choices(card, options, choose) {
  const group = node('div', '', { class: 'lab-choices' });
  options.forEach((value, index) => group.append(button(value, () => choose(index), true)));
  card.append(group);
}

function stand(card, values, show) {
  const colors = ['#acd5ff', '#ffd39a'];
  const track = node('div', '', { class: 'lab-track', 'aria-label': 'Две тележки в одинаковый момент времени' });
  values.forEach((speed, i) => {
    const lane = node('div', '', { class: 'lab-lane' });
    const name = i ? 'Правая' : 'Левая';
    const label = !show ? 'На старте' : showMath ? `${speed} м/с²` : speed === 0 ? 'Осталась на месте' :
      speed > values[1 - i] ? 'Уехала дальше' : 'Проехала меньше';
    lane.append(node('span', `${name} · ${label}`));
    const rail = node('div', '', { class: 'lab-rail' });
    const cart = node('i', '', { class: show ? 'lab-cart lab-drive' : 'lab-cart', 'aria-hidden': 'true' });
    cart.style.setProperty('--lane-color', colors[i]);
    cart.style.setProperty('--end', `${speed / 6 * 85}%`);
    rail.append(cart);
    lane.append(rail);
    track.append(lane);
  });
  card.append(track);
}

function go(next) {
  stage = next;
  render();
}

function render() {
  const card = node('section', '', { class: 'lab-paper' });
  const trial = lesson.trials[trialIndex];
  if (assignment) {
    card.append(node('a', '← Выбрать школу', { href: '/?lesson=' + assignment.token, class: 'lab-secondary' }));
  } else {
    card.append(button('← Темы', home, true));
  }
  const title = node('h1', lesson.title, { tabindex: '-1' });
  card.append(title);
  if (stage === 'intro') {
    say(card, lesson.hook);
    say(card, topic === 'balance' ? 'Представь, что двое тянут канат в разные стороны. Если тянут одинаково, канат останется посередине. Проверим, что будет с тележкой.' : 'Представь пустую магазинную тележку и полную. Одной рукой толкать можно обе. Какую легче разогнать? Сейчас проверим на стенде.', 1);
    card.append(button('Подойти к стенду', () => go('setup')));
  }
  if (stage === 'setup') {
    card.append(node('h2', `Опыт ${trialIndex + 1} из ${lesson.trials.length}`), node('p', 'Поменяй одно условие и сравни две дорожки.'));
    stand(card, trial.measure, false);
    card.append(button(trial.setup, () => go('predict')));
  }
  if (stage === 'predict') {
    say(card, trial.before);
    card.append(node('h2', trial.question));
    choices(card, trial.options, index => { prediction = index; go('launch'); });
    card.append(button('Пока не знаю, хочу проверить', () => { prediction = null; go('launch'); }, true));
  }
  if (stage === 'launch') {
    card.append(node('p', prediction === null ? 'Посмотрим, что покажет сравнение.' : 'Твоя догадка — ' + trial.options[prediction]), button('Запустить обе тележки', () => go('observe')));
  }
  if (stage === 'observe') {
    stand(card, trial.measure, true);
    card.append(node('p', prediction === null ? 'Ты получил результат опыта.' : prediction === trial.correct ? 'Твоя догадка совпала с опытом.' : 'Опыт показал другое. Сравни, что изменилось.'));
    say(card, trial.explain, 1);
    if (showMath) card.append(node('p', trial.formula + ' Модель предполагает неизменную тягу и пренебрегает трением.', { class: 'lab-formula' }));
    const [question, answers, correct] = trial.constant;
    const checkpoint = node('section', '', { class: 'lab-checkpoint' });
    const note = node('p', '', { role: 'status', class: 'lab-feedback' });
    checkpoint.append(node('h2', question));
    choices(checkpoint, answers, answer => {
      if (answer !== correct) {
        note.textContent = trial.hint;
        return;
      }
      const nextTrial = trialIndex + 1 < lesson.trials.length;
      const next = button(nextTrial ? 'Проверить другое условие' : 'Применить открытие', () => {
        if (nextTrial) trialIndex++;
        go(nextTrial ? 'setup' : 'transfer');
      });
      checkpoint.replaceChildren(node('p', 'Теперь сравнение объясняет, почему тележки повели себя по-разному.'), next);
      next.focus({ preventScroll: true });
    });
    checkpoint.append(note);
    card.append(checkpoint);
  }
  if (stage === 'transfer') {
    const task = lesson.transfer;
    card.append(node('h2', 'Задача без стенда'), node('p', task.question));
    choices(card, task.options, index => {
      if (index === task.correct) {
        try { localStorage.setItem(progressKey, JSON.stringify({ topic, math: showMath, variant, when: Date.now() + 86400000 })); } catch {}
        go('done');
        return;
      }
      card.querySelector('.lab-feedback').textContent = 'Сверь условие: что меняется и что остаётся прежним? ' + lesson.trials[0].hint;
    });
    card.append(node('p', '', { role: 'status', class: 'lab-feedback' }));
  }
  if (stage === 'done') {
    say(card, lesson.transfer.why, 1);
    card.append(node('p', 'Завтра здесь появится короткое повторение на новом примере.'));
    card.append(node('a', 'Вернуться в 3D-школы', { href: '/', class: 'lab-action' }));
  }
  view.replaceChildren(shell(card));
  title.focus({ preventScroll: true });
}

if (assignment) startLesson(assignment.topic, false, assignment.seed % 3);
else home();
