const sample = { title: 'Почему тяжёлую тележку труднее разогнать', steps: [
  { say: 'Слушай, Вольт: у меня две тележки. В одной пусто, в другой коробки. Толкну обе одинаково. Какую легче разогнать?', action: 'Поставить коробки на вторую тележку', question: 'Какая быстрее наберёт скорость?', options: ['Пустая', 'С коробками'], correct: 0, hint: 'Представь, как трогаешь с места пустую и полную магазинную тележку.', observe: 'При одинаковом толчке пустая тележка легче набирает скорость.' },
  { say: 'А теперь сделаем честную проверку. Пусть в тележках будет поровну коробок. Как проверить только силу толчка?', action: 'Разложить коробки поровну', question: 'Что будем менять?', options: ['Коробки и толчок', 'Только толчок'], correct: 1, hint: 'Если поменяешь две вещи сразу, как поймёшь, какая из них повлияла?', observe: 'Когда груз одинаков, более сильный толчок даёт большее ускорение.' },
  { say: 'Меняем декорации. Теперь у нас две игрушечные коляски: одна с куклой, другая с куклой и рюкзаком. Толкаем одинаково.', action: 'Поставить коляски на одну линию', question: 'Какая быстрее наберёт скорость?', options: ['Та, что ещё и с рюкзаком', 'Та, что только с куклой'], correct: 1, hint: 'Сравни, где меньше груза. Толчок в обоих случаях одинаков.', observe: 'Коляска с меньшим грузом разгонится легче. Ты применил правило к другой ситуации.' },
] };

function node(tag, text, attrs = {}) {
  const element = document.createElement(tag);
  element.textContent = text;
  for (const [key, val] of Object.entries(attrs)) element.setAttribute(key, val);
  return element;
}

function button(text, handle, type = 'button') {
  const control = node('button', text, { type, class: 'action' });
  if (handle) control.addEventListener('click', handle);
  return control;
}

const dialog = node('dialog', '', { class: 'mirror-studio', 'aria-label': 'Мастерская тем MIRROR' });
const toolbar = node('div', '', { class: 'studio-toolbar' });
const content = node('section', '');
let lastDraft;
try { lastDraft = JSON.parse(localStorage.getItem('mirror-studio-last-topic') || 'null'); } catch {}
toolbar.append(button('К выбору темы', editor), button('Закрыть', () => dialog.close()));
dialog.append(toolbar, content);
document.body.append(dialog);
document.querySelector('.game-hud').append(button('Мастерская тем', () => { editor(); dialog.showModal(); }));
dialog.addEventListener('close', () => window.speechSynthesis?.cancel());

function editor() {
  const topic = node('input', '', { name: 'topic', maxlength: 120, required: '', placeholder: 'Например, почему идёт дождь' });
  const grade = node('select', '', { name: 'grade' });
  for (let n = 1; n <= 11; n++) grade.add(node('option', n + ' класс', { value: n }));
  grade.value = '7';
  const topicLabel = node('label', 'Школьная тема');
  const gradeLabel = node('label', 'Для кого');
  topicLabel.append(topic);
  gradeLabel.append(grade);
  const status = node('p', '', { role: 'status' });
  const form = node('form', '');
  const generate = button('Создать с GigaChat', null, 'submit');
  form.append(topicLabel, gradeLabel, generate);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    generate.disabled = true;
    status.textContent = 'Готовлю три шага квеста…';
    try {
      const response = await fetch('/api/mirror-topics', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.value, grade: Number(grade.value) }),
      });
      const quest = await response.json();
      if (!response.ok) throw Error(quest.error);
      lastDraft = quest;
      try { localStorage.setItem('mirror-studio-last-topic', JSON.stringify(quest)); } catch {}
      if (form.isConnected && dialog.open) renderQuest(quest, 0, true);
    } catch (error) {
      status.textContent = error instanceof SyntaxError ? 'Создавать темы можно из локального запуска Start-v72-live.cmd.' : error.message;
    } finally { generate.disabled = false; }
  });
  content.replaceChildren(node('h1', 'Мастерская тем'), node('p', 'Каждая тема превращается в короткую сцену с прогнозом, проверкой и новой задачей. Для генерации укажи только школьную тему.'), form, status, button('Попробовать готовый квест', () => renderQuest(sample, 0, false)));
  if (Array.isArray(lastDraft?.steps) && lastDraft.steps.length === 3) {
    content.append(button('Открыть последнюю тему', () => renderQuest(lastDraft, 0, true)));
  }
}

function renderQuest(quest, index, generated) {
  window.speechSynthesis?.cancel();
  const step = quest.steps[index];
  if (!step) {
    content.replaceChildren(node('h1', 'Квест пройден'), node('p', 'Попробуй рассказать правило на своём примере.'), button('Выбрать тему', editor));
    return;
  }
  const speaker = index === 1 ? 'Вольт' : 'Мира';
  const portrait = node('img', '', { src: index === 1 ? '/assets/investigation-volt-v70.png' : '/assets/investigation-mira-v71.webp', alt: '', class: 'studio-portrait' });
  const scene = node('div', '', { class: 'studio-scene' });
  const tracks = node('div', '', { class: 'studio-tracks', 'aria-hidden': 'true' });
  const carts = index === 2 ? ['🛒', '🛒🎒'] : index === 1 ? ['🛒📦', '🛒📦'] : ['🛒', '🛒📦'];
  for (const cart of carts) {
    const lane = node('div', '', { class: 'studio-track' });
    lane.append(node('span', cart, { class: 'studio-cart' }));
    tracks.append(lane);
  }
  const workshop = node('div', '', { class: 'studio-choices' });
  const status = node('p', '', { role: 'status', class: 'studio-status' });
  const listen = button(index === 1 ? 'Голос Вольта' : 'Голос Миры', () => {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const voice = new SpeechSynthesisUtterance(step.say);
    voice.lang = 'ru-RU';
    voice.rate = .94;
    voice.pitch = index === 1 ? .86 : 1.05;
    speechSynthesis.speak(voice);
  });
  listen.hidden = !window.speechSynthesis;
  scene.append(portrait, node('div', speaker + ' · ' + step.say), listen);
  const action = button(step.action, () => {
    action.remove();
    workshop.classList.add('studio-active');
    const heading = node('h2', step.question, { tabindex: '-1' });
    const options = step.options.map((option, answer) => button(option, () => {
      if (answer !== step.correct) {
        options[answer].disabled = true;
        status.textContent = step.hint;
        options[1 - answer].focus();
        return;
      }
      const next = button(index === 2 ? 'Завершить' : 'Следующая сцена', () => renderQuest(quest, index + 1, generated));
      tracks.classList.add('playing');
      status.textContent = step.observe;
      workshop.replaceChildren(heading, status, next);
      next.focus();
    }));
    workshop.replaceChildren(heading, ...options, status);
    heading.focus();
  });
  workshop.append(action);
  const title = node('h1', quest.title, { tabindex: '-1' });
  content.replaceChildren(title, node('p', `Шаг ${index + 1} из 3${generated ? ' · Черновик GigaChat' : ''}`), scene, workshop);
  if (!generated) workshop.before(tracks);
  title.focus();
}
