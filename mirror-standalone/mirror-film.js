// One film, rendered from the current quest parameters. Positions and captions share a timeline.
export const duration = 34;
const cuts = [0, 6, 12, 19, 26, duration];
const chapters = ['Две тележки', 'Одинаковая тяга', 'Старт', 'Сравнение', 'Твой ход'];
const tones = {
  quiet: ['Две тележки стоят. На правой — груз.', 'Моторы тянут одинаково. Обе стартуют одновременно.', 'Левая быстрее набирает скорость.', 'За одинаковые две секунды левая проехала дальше.', 'При той же тяге груз замедляет разгон. Проверь на стенде.'],
  funny: ['Две тележки на старте. Правая взяла с собой багаж.', 'У обеих одинаковая тяга. Никаких секретных турбомоторов.', 'Старт! Тележка с багажом набирает скорость медленнее.', 'Две секунды прошли для обеих. У лёгкой уже отрыв.', 'Чемодан добавил массу. Теперь устрой свой заезд.'],
  friend: ['Слушай, тут такой спор. Все думают, что тележки поедут одинаково. А у одной груз.', 'Фишка в том, что моторы тянут одинаково. Смотри на стрелки.', 'Обе стартовали. Видишь, без груза тележка быстрее набирает скорость?', 'Прошло всего две секунды. Лёгкая уже дальше, хотя тяга была одинаковой.', 'Вот где был подвох: груз изменил разгон. Теперь давай проверим это в школе.'],
  warm: ['Посмотри на две тележки. Они одинаковые, но в правую положили груз.', 'Стрелки одинаковые. Это значит, что моторы тянут с одинаковой силой.', 'Обе стартуют вместе. Заметь, какая быстрее прибавляет скорость.', 'Через две секунды лёгкая дальше. Груз помог нам увидеть разницу.', 'При той же тяге тяжёлая разгоняется медленнее. Теперь проверь это сам.'],
  science: ['Сравним две тележки. У правой из-за груза больше масса.', 'Равнодействующая одинакова. Начальная скорость у обеих нулевая.', 'Запускаем. Когда сила одна и та же, большая масса даёт меньшее ускорение.', 'За две секунды тележка с меньшим ускорением прошла меньший путь.', 'Ускорение равно равнодействующей, делённой на массу. Проверь на установке.'],
  hero: ['На старте две тележки. Правая везёт запас припасов.', 'Одинаковая тяга, одинаковый старт. Следи за стрелками.', 'Пуск! Лёгкая тележка быстрее набирает скорость.', 'Время вышло. Отрыв показывает, как груз повлиял на разгон.', 'Теперь твоя миссия: собрать установку и проверить открытие.'],
};

const sketch = `<svg class="film-sketch" viewBox="0 0 640 314" role="img" aria-labelledby="film-image-title">
  <title id="film-image-title">Две тележки, левая без груза и правая с грузом, стартуют с одной линии</title>
  <defs>
    <pattern id="film-grid" width="21" height="21" patternUnits="userSpaceOnUse"><path d="M21 0H0V21" fill="none" stroke="#262620" opacity=".085"/></pattern>
    <marker id="film-arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5 0 10z" fill="#22221d"/></marker>
    <g id="film-cart-shape">
      <path d="M6-41h87l-7 27H15z" fill="#f3f0e5" stroke="#20201b" stroke-width="4" stroke-linejoin="round"/>
      <path d="M20-32h58" stroke="#20201b" stroke-width="2" opacity=".5"/>
      <circle cx="23" cy="-7" r="7" fill="#20201b"/><circle cx="76" cy="-7" r="7" fill="#20201b"/>
    </g>
    <g id="film-person-shape" fill="none" stroke="#22221d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19-52Q12-33 19-25L31-18 25-2M19-25 7-14 3-2M19-48 32-37 47-37"/>
      <circle cx="21" cy="-66" r="13" fill="#f3f0e5"/>
      <path d="M14-77q6-8 15 0M26-68h1M27-60q4 1 4-2" stroke-width="2.5"/>
    </g>
  </defs>
  <rect x="15" y="12" width="610" height="286" rx="14" fill="#f3f0e5" stroke="#252520" stroke-width="2"/>
  <rect x="16" y="13" width="608" height="284" rx="13" fill="url(#film-grid)"/>
  <g stroke="#252520" fill="none">
    <path d="M86 132H587M86 261H587" stroke-width="2.5"/>
    <path d="M164 77v195" stroke-dasharray="5 6" opacity=".45"/>
    <path d="M207 132v7m68-7v7m68-7v7m68-7v7m68-7v7m68-7v7M207 261v7m68-7v7m68-7v7m68-7v7m68-7v7m68-7v7" opacity=".55"/>
  </g>
  <g class="film-drawing-labels"><text x="35" y="47">Левая</text><text x="35" y="177">Правая</text><text x="156" y="288">Старт</text></g>
  <g data-art="first-person"><use href="#film-person-shape"/><path d="M7-76q8-11 20-6" fill="none" stroke="#22221d" stroke-width="4" stroke-linecap="round"/></g>
  <g data-art="second-person"><use href="#film-person-shape"/><path d="M4-69q0-18 16-17 17 2 17 13" fill="none" stroke="#22221d" stroke-width="4" stroke-linecap="round"/></g>
  <g data-art="first"><use href="#film-cart-shape"/></g>
  <g data-art="second"><use href="#film-cart-shape"/><g data-art="cargo"><path d="M24-72h49v31H24z" fill="#f3f0e5" stroke="#22221d" stroke-width="3"/><path d="M28-68l40 23m-40 0 40-23" stroke="#22221d" stroke-width="2" opacity=".45"/><path d="M39-72q0-11 10-11t10 11" fill="none" stroke="#22221d" stroke-width="3"/></g></g>
  <g data-art="forces" fill="none" stroke="#22221d" stroke-width="3"><path data-art="arrow-one" marker-end="url(#film-arrowhead)"/><path data-art="arrow-two" marker-end="url(#film-arrowhead)"/></g>
  <g data-art="comparison" fill="none" stroke="#22221d" stroke-dasharray="4 5"><path data-art="line-one"/><path data-art="line-two"/></g>
  <text data-art="insight" class="film-drawing-labels" x="579" y="287" text-anchor="end"></text>
</svg>`;

const clamp = (value, max = 1) => Math.max(0, Math.min(max, value));
const clock = seconds => `0:${String(Math.floor(seconds)).padStart(2, '0')}`;

export function filmTracks(time, { force, mass, weight }) {
  const simTime = clamp((time - 12) / 3.5, 2);
  const scale = 136 / (force / mass);
  const left = .5 * force / mass * simTime ** 2 * scale;
  const right = .5 * force / (mass + weight) * simTime ** 2 * scale;
  return { left, right, simTime };
}

export function openPhysicsFilm({ plan, tone, answer, voice, onContinue }) {
  const panel = document.createElement('dialog');
  panel.className = 'physics-film';
  panel.setAttribute('aria-label', 'Мини-фильм «Две тележки»');
  panel.innerHTML = `<div class="film-inner"><header class="film-head"><div><small>ПОДСКАЗКА К ОПЫТУ</small><h2>Две тележки</h2></div><button type="button" class="film-button" data-film="exit">К опыту</button></header>
    <div class="film-frame">${sketch}</div><div class="film-caption"><strong data-film="chapter"></strong><p data-film="caption"></p></div>
    <div class="film-timeline"><button type="button" class="film-button" data-film="play">Пауза</button><input type="range" min="0" max="${duration}" step=".1" value="0" aria-label="Перемотка фильма"><span data-film="time">0:00 / 0:34</span><button type="button" class="film-button" data-film="audio" aria-pressed="false">Звук</button></div>
    <div class="film-footer"><button type="button" class="film-button" data-film="again">Сначала</button><button type="button" class="film-button film-primary" data-film="continue" hidden>Проверить в 3D →</button></div></div>`;
  document.body.append(panel);
  const q = key => panel.querySelector(`[data-film="${key}"]`);
  const art = key => panel.querySelector(`[data-art="${key}"]`);
  const slider = panel.querySelector('input');
  const lines = [...(tones[tone] || tones.warm)];
  if (answer === 'same' && tone === 'friend') lines[0] = 'Слушай, а вдруг они и правда поедут одинаково? Давай положим груз и посмотрим.';
  if (answer === 'same' && tone !== 'friend') lines[0] = 'Ты предположил одинаковый разгон. Посмотрим, что изменит груз.';
  if (answer === 'faster') lines[0] = tone === 'friend' ? 'Ты думаешь, груз её ускорит? Смотри, что сейчас случится.' : 'Ты предположил, что с грузом тележка разгонится быстрее. Проверим.';
  const speechAvailable = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let audio = Boolean(voice && speechAvailable), playing = true, elapsed = 0, last = null, frame, chapter = -1;
  let disposed = false;
  const leftCart = art('first'), rightCart = art('second');
  const firstPerson = art('first-person'), secondPerson = art('second-person');
  const forces = art('forces'), comparison = art('comparison'), cargo = art('cargo');
  const arrowOne = art('arrow-one'), arrowTwo = art('arrow-two'), lineOne = art('line-one'), lineTwo = art('line-two');
  const insight = art('insight');
  q('audio').hidden = !speechAvailable;
  q('audio').setAttribute('aria-pressed', String(audio));

  function hush() { if (speechAvailable) speechSynthesis.cancel(); }
  function narrate() {
    if (!audio || !playing || chapter < 0 || elapsed >= duration) return;
    hush();
    const utterance = new SpeechSynthesisUtterance(lines[chapter]);
    utterance.lang = 'ru-RU';
    utterance.pitch = tone === 'friend' ? 1.15 : tone === 'hero' ? .86 : 1;
    utterance.rate = tone === 'quiet' ? .91 : 1.03;
    speechSynthesis.speak(utterance);
  }
  function draw() {
    const next = Math.min(chapters.length - 1, cuts.findLastIndex(cut => cut <= elapsed));
    if (chapter !== next) {
      chapter = next;
      q('chapter').textContent = chapters[chapter];
      q('caption').textContent = lines[chapter];
      narrate();
    }
    const t = reduced && elapsed >= 12 && elapsed < 19 ? 12 : elapsed;
    const { left, right, simTime } = filmTracks(t, plan);
    leftCart.setAttribute('transform', `translate(${164 + left} 132)`);
    rightCart.setAttribute('transform', `translate(${164 + right} 261)`);
    const approach = reduced ? 1 : clamp(elapsed / 1.7);
    const steps = reduced || approach >= 1 ? 0 : Math.abs(Math.sin(elapsed * 8)) * 4;
    const lean = reduced || elapsed >= 12 ? 0 : Math.sin(elapsed * 3) * 4;
    firstPerson.setAttribute('transform', `translate(${79 + approach * 35} ${131 - steps}) rotate(${lean} 19 -25)`);
    secondPerson.setAttribute('transform', `translate(${83 + approach * 31} ${260 - steps}) rotate(${-lean} 19 -25)`);
    const loadProgress = reduced ? Number(elapsed >= 4) : clamp((elapsed - 1) / 3);
    cargo.setAttribute('transform', `translate(0 ${-38 * (1 - loadProgress)})`);
    cargo.style.opacity = String(loadProgress);
    forces.style.opacity = elapsed >= 6 && elapsed < 19 ? '1' : '0';
    arrowOne.setAttribute('d', `M${177 + left} 66h82`);
    arrowTwo.setAttribute('d', `M${177 + right} 194h82`);
    comparison.style.opacity = elapsed >= 19 ? '1' : '0';
    lineOne.setAttribute('d', `M164 145H${164 + left}`);
    lineTwo.setAttribute('d', `M164 274H${164 + right}`);
    const label = elapsed < 6 ? 'Правая с грузом' : elapsed < 12 ? 'Тяга одинаковая' :
      elapsed < 19 ? `t = ${simTime.toFixed(1).replace('.', ',')} с` : 'Через 2 секунды';
    insight.textContent = label;
    slider.value = String(elapsed);
    q('time').textContent = `${clock(elapsed)} / 0:34`;
    q('continue').hidden = elapsed < duration;
  }
  function update(now) {
    if (!playing || disposed) return;
    if (last !== null) elapsed = clamp(elapsed + (now - last) / 1000, duration);
    last = now;
    draw();
    if (elapsed < duration) frame = requestAnimationFrame(update);
    else pause();
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    last = null;
    q('play').textContent = elapsed >= duration ? 'Сначала' : 'Продолжить';
    hush();
  }
  function play() {
    if (elapsed >= duration) elapsed = 0;
    playing = true;
    chapter = -1;
    last = null;
    q('play').textContent = 'Пауза';
    draw();
    frame = requestAnimationFrame(update);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    pause();
    panel.close();
    panel.remove();
  }
  function finish() { dispose(); onContinue(); }
  panel.addEventListener('cancel', event => { event.preventDefault(); finish(); });
  q('exit').onclick = q('continue').onclick = finish;
  q('play').onclick = () => playing ? pause() : play();
  q('again').onclick = () => { pause(); elapsed = 0; play(); };
  q('audio').onclick = () => {
    audio = !audio;
    q('audio').setAttribute('aria-pressed', String(audio));
    if (audio) narrate(); else hush();
  };
  slider.oninput = () => { pause(); elapsed = Number(slider.value); draw(); };
  panel.showModal();
  play();
  return dispose;
}
