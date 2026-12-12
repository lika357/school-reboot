import { assignmentTopics, assignmentURL, recognizeTopic } from './mirror-assignment.js';

const view = document.querySelector('#view');
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let draft = '';

function node(tag, label = '', props = {}) {
  const element = document.createElement(tag);
  element.textContent = label;
  for (const [key, value] of Object.entries(props)) element.setAttribute(key, value);
  return element;
}

function button(text, handler, secondary = false, type = 'button') {
  const element = node('button', text, { type, class: secondary ? 'lab-secondary' : 'lab-action' });
  if (handler) element.onclick = handler;
  return element;
}

function screen(title, ...children) {
  const panel = node('section', '', { class: 'lab-paper teacher-card' });
  const heading = node('h1', title, { tabindex: '-1' });
  panel.append(heading, ...children);
  view.replaceChildren(panel);
  heading.focus({ preventScroll: true });
}

function enterTopic() {
  const form = node('form', '', { class: 'lab-form' });
  const label = node('label', 'Тема урока');
  const field = node('input', '', { name: 'topic', maxlength: 120, placeholder: 'Например, второй закон Ньютона', required: '' });
  field.value = draft;
  label.append(field);
  const hint = node('p', '', { role: 'status' });
  form.append(label);
  if (Recognition) {
    const mic = button('Продиктовать тему', () => {
      try {
        const recognition = new Recognition();
        recognition.lang = 'ru-RU';
        mic.disabled = true;
        hint.textContent = 'Слушаю…';
        recognition.onresult = event => {
          field.value = event.results[0][0].transcript.slice(0, 120);
          hint.textContent = 'Проверь распознанную тему.';
        };
        recognition.onerror = () => { hint.textContent = 'Не удалось распознать речь. Можно ввести тему вручную.'; };
        recognition.onend = () => { mic.disabled = false; if (hint.textContent === 'Слушаю…') hint.textContent = ''; };
        recognition.start();
      } catch {
        mic.disabled = false;
        hint.textContent = 'Микрофон недоступен. Можно ввести тему вручную.';
      }
    }, true);
    form.append(mic);
  }
  form.append(button('Далее', null, false, 'submit'), hint);
  form.addEventListener('submit', event => {
    event.preventDefault();
    draft = field.value.trim();
    const match = recognizeTopic(draft);
    if (match) preview(match);
    else hint.textContent = 'Для этой темы ещё нет установки. Попробуй «Сила, масса и разгон» или «Почему силы уравновешиваются».';
  });
  const examples = node('div', '', { class: 'lab-choices' });
  for (const [id, topic] of Object.entries(assignmentTopics)) {
    examples.append(button(topic.title, () => { draft = topic.title; preview(id); }, true));
  }
  screen('Задание для класса', form, examples);
}

function preview(id) {
  const topic = assignmentTopics[id];
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] & 0xffffff;
  const content = node('div', '', { class: 'lab-checkpoint' });
  content.append(node('h2', topic.title), node('p', topic.setup), node('p', topic.task));
  screen('Что увидит класс', content, button('ОК, получить ссылку', () => share(id, seed)), button('← Изменить тему', enterTopic, true));
}

function share(topic, seed) {
  const url = assignmentURL(topic, seed);
  const label = node('label', 'Ссылка для учеников');
  const field = node('input', '', { readonly: '', type: 'url' });
  field.value = url.href;
  field.onclick = () => field.select();
  label.append(field);
  const note = node('p', '', { role: 'status' });
  const form = node('div', '', { class: 'lab-form' });
  form.append(label, button('Скопировать ссылку', async () => {
    try { await navigator.clipboard.writeText(url.href); note.textContent = 'Ссылка скопирована.'; }
    catch { field.select(); note.textContent = 'Ссылка выделена. Скопируй её вручную.'; }
  }), node('a', 'Открыть как ученик', { href: url.href }), note);
  screen('Задание готово', node('p', 'Каждый ученик откроет ссылку и выберет одну из четырёх школ.'), form, button('Создать другое задание', enterTopic, true));
}

enterTopic();
