import { drawing } from './mirror-film-art.js?v=11';

export const duration = 34;
export const cuts = [0, 4, 8, 12, 18, 23, 29];
export const speakers = [0, 1, 0, 1, 0, 1, 0];
const cast = {
  archive: ['Тим', 'Макс'], atelier: ['Лёша', 'Тим'],
  arcade: ['Макс', 'Ян'], garden: ['Тим', 'Лёша'],
};

const dialogue = {
  friend: ['Слушай, спор века! Моя с грузом обгонит твою.', 'Серьёзно? Смотри. Стрелки равны: моторы тянут одинаково.', 'Ладно. Бутылки справа, больше ничего не меняем.', 'Три, два, один… Пуск! Смотри на колёса.', 'Ого! Тяга та же, а пустая быстрее набирает скорость!', 'Вот что такое разгон. При той же тяге большую массу труднее разогнать.', 'А если снять груз? Твой ход. Предскажи и проверь.'],
  funny: ['Ставлю печеньку: тележка с бутылками победит!', 'Принимаю! Стрелки равны. Секретных турбомоторов нет.', 'Бутылки справа. Печенье грузом не считаем.', 'Три, два, один… Поехали!', 'Моя печенька уехала на пустой тележке. Она разогналась быстрее!', 'Вот и физика. При одинаковой тяге большая масса даёт меньший разгон.', 'Снимешь бутылки? Устрой новый заезд и проверь версию.'],
  quiet: ['Какая тележка разгонится быстрее?', 'Стрелки показывают одинаковую силу тяги.', 'Бутылки добавляют массу справа. Старт общий.', 'Три, два, один. Пуск.', 'Левая набрала скорость быстрее. Время одинаковое.', 'При одинаковой силе тяжёлая тележка медленнее набирает скорость.', 'Сними груз. Предскажи и проверь.'],
  warm: ['Как думаешь, груз поможет тележке выиграть?', 'Давай проверим. Обе стрелки показывают одинаковую тягу.', 'Я ставлю бутылки справа. Меняется только масса.', 'Три, два, один… Посмотри, как они стартуют.', 'Левая ушла дальше. Она быстрее набрала скорость.', 'При той же тяге тележке с грузом труднее набирать скорость.', 'Теперь твоя очередь. Убери груз и проверь свою догадку.'],
  science: ['Гипотеза: груз поможет разогнаться. Проверим?', 'Одинаковые стрелки — одна и та же сила тяги.', 'Бутылки добавляют массу справа. Обе тележки стоят.', 'Три, два, один. Замеряем первые две секунды.', 'Правая набрала за то же время меньше скорости.', 'Ускорение показывает изменение скорости. При той же силе большая масса даёт меньшее ускорение.', 'Снимешь груз? Предскажи и проверь результат на установке.'],
  hero: ['Срочная миссия! Какая тележка довезёт припасы первой?', 'У моторов одинаковая тяга. Следи за стрелками.', 'Вода справа. Остальное одинаково. Выходим на старт!', 'Три, два, один… Начали!', 'Есть улика! Пустая тележка набирает скорость быстрее.', 'Сила та же. Дополнительная масса мешает набрать скорость так же быстро.', 'Твой ход. Сними груз и проверь свою версию.'],
};

const clamp = (value, max = 1) => Math.max(0, Math.min(max, value));
const clock = seconds => `0:${String(Math.floor(seconds)).padStart(2, '0')}`;

export function filmTracks(time, { force, mass, weight }) {
  const simTime = clamp((time - 13.5) / 2.25, 2);
  const scale = 136 / (force / mass);
  return {
    left: .5 * force / mass * simTime ** 2 * scale,
    right: .5 * force / (mass + weight) * simTime ** 2 * scale,
    simTime,
  };
}

export function getLines(tone, answer) {
  const lines = [...(dialogue[tone] || dialogue.warm)];
  if (answer === 'same' && tone === 'friend') lines[0] = 'Слушай, спор века: они правда поедут одинаково?';
  if (answer === 'same' && tone === 'quiet') lines[0] = 'Одинаковый разгон? Сейчас проверим.';
  if (answer === 'same' && !['friend','quiet'].includes(tone)) lines[0] = 'Ты ставишь на ничью? Посмотрим, что изменит груз.';
  if (answer === 'faster' && tone === 'friend') lines[0] = 'Сплетня дня: груз якобы ускоряет тележку. Проверим?';
  return lines;
}

export function soundtrackKey(tone, answer) {
  const selected = Object.hasOwn(dialogue, tone) ? tone : 'warm';
  return selected + (answer === 'same' ? '-same' : answer === 'faster' && selected === 'friend' ? '-faster' : '');
}

export function openPhysicsFilm({ plan, school, tone, answer, voice, onContinue, exitLabel='К опыту', styles, onStyleChange }) {
  const panel = document.createElement('dialog');
  panel.className = 'physics-film';
  panel.setAttribute('aria-label', 'Мини-фильм «Спор двух тележек»');
  panel.innerHTML = `<div class="film-inner"><header class="film-head"><h2>Спор двух тележек</h2><button type="button" class="film-button" data-film="exit">К опыту</button></header>
    <figure class="film-frame">${drawing}<div class="film-balloon" data-speaker="0"><b data-film="speaker"></b><span data-film="caption"></span></div></figure>
    <div class="film-timeline"><button type="button" class="film-button" data-film="play">Пауза</button><input type="range" min="0" max="${duration}" step=".1" value="0" aria-label="Перемотка фильма"><span data-film="time">0:00 / 0:34</span><button type="button" class="film-button" data-film="audio" aria-pressed="false">Включить звук</button></div>
    <div class="film-footer"><button type="button" class="film-button" data-film="again">Сначала</button><button type="button" class="film-button film-primary" data-film="continue" hidden>Проверить в 3D →</button></div></div>`;
  document.body.append(panel);
  const q = key => panel.querySelector(`[data-film="${key}"]`);
  q('exit').textContent = exitLabel;
  const stage = panel.querySelector('.film-frame');
  const balloon = panel.querySelector('.film-balloon');
  const art = Object.fromEntries([...panel.querySelectorAll('[data-art]')].map(element => [element.dataset.art, element]));
  const slider = panel.querySelector('input');
  const lines = getLines(tone, answer);
  const characters = cast[school] || cast.archive;
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const soundtrack = new Audio();
  soundtrack.preload = 'auto';
  const soundURL = '/assets/mirror-film/' + soundtrackKey(tone, answer) + '.mp3?v=11';
  let audioFailed = !soundtrack.canPlayType('audio/mpeg');
  let audio = Boolean(voice);
  let playing = false, elapsed = 0, last = null, frame, shot = -1;
  let disposed = false;
  const soundController = new AbortController();
  let audioObjectURL;
  const soundReady = audioFailed ? Promise.resolve() : fetch(soundURL, { signal:soundController.signal })
    .then(response => {
      if (!response.ok) throw new Error('Soundtrack unavailable');
      return response.blob();
    })
    .then(blob => {
      if (disposed) return;
      audioObjectURL = URL.createObjectURL(blob);
      soundtrack.src = audioObjectURL;
    })
    .catch(() => { if (!disposed) audioFailed = true; });
  q('audio').hidden = audioFailed && !canSpeak;

  function soundButton() {
    q('audio').textContent = audio ? 'Выключить звук' : 'Включить звук';
    q('audio').setAttribute('aria-pressed', String(audio));
  }
  function hush() {
    soundtrack.pause();
    if (canSpeak && audioFailed) speechSynthesis.cancel();
  }
  function playSoundtrack() {
    if (!audio || !playing || elapsed >= duration) return;
    if (audioFailed) { narrate(shot); return; }
    soundtrack.currentTime = elapsed;
    soundtrack.play().catch(error => {
      if (disposed || !playing || !audio || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        audio = false;
        soundButton();
      } else {
        audioFailed = true;
        narrate(shot);
      }
    });
  }
  function startAudio() {
    if (audioObjectURL || audioFailed) playSoundtrack();
    else soundReady.then(playSoundtrack);
  }
  function narrate(index) {
    if (!audio || !audioFailed || !canSpeak || !playing || index < 0 || elapsed >= duration) return;
    speechSynthesis.cancel();
    const person = speakers[index];
    const voice = new SpeechSynthesisUtterance(lines[index]);
    voice.lang = 'ru-RU';
    const available = speechSynthesis.getVoices().filter(v => /^ru(?:-|_)/i.test(v.lang));
    if (available.length) voice.voice = available[person % available.length];
    voice.pitch = person ? .86 : tone === 'hero' ? 1.02 : 1.13;
    voice.rate = tone === 'quiet' ? 1 : tone === 'friend' ? 1.14 : 1.08;
    speechSynthesis.speak(voice);
  }
  const set = (key, attr, value) => art[key].setAttribute(attr, value);
  const show = (key, visible) => set(key, 'opacity', visible ? 1 : 0);

  function pose(person, x, y, scale, angle, step, gesture, talking) {
    const first = person === 0;
    const suffix = first ? 'a' : 'b';
    set(`${first ? 'first' : 'second'}-person`, 'transform', `translate(${x} ${y}) scale(${scale}) rotate(${angle} 0 -43)`);
    set(`leg-${first ? 'a' : 'c'}`, 'd', `M0-5 ${-10 + step / 2} 7 ${-11 + step} 20`);
    set(`leg-${first ? 'b' : 'd'}`, 'd', `M0-5 ${10 - step / 2} 7 ${11 - step} 20`);
    const direction = first ? 1 : -1;
    set('arm-' + suffix, 'd', `M0-42 ${direction * 17} ${-25 - gesture * .3} ${direction * (29 + gesture * .24)} ${-31 - gesture}`);
    set('face-' + suffix, 'transform', `rotate(${angle / 2} 0 -56)`);
    const blink = !reduced && elapsed % (first ? 4.7 : 5.2) > 4.55 && elapsed % 5.2 < 4.8;
    set('eyes-' + suffix, 'transform', blink ? 'translate(0 -5) scale(1 .92)' : '');
    set('mouth-' + suffix, 'ry', talking ? 1.4 + (reduced ? 1 : 2.4 * Math.abs(Math.sin(elapsed * 15))) : 1.25);
  }
  function draw() {
    const index = Math.max(0, cuts.findLastIndex(cut => cut <= elapsed));
    if (shot !== index) {
      shot = index;
      stage.dataset.shot = String(index);
      balloon.dataset.speaker = String(speakers[index]);
      q('speaker').textContent = characters[speakers[index]];
      q('caption').textContent = lines[index];
      narrate(index);
    }
    const t = reduced && elapsed >= 13.5 && elapsed < 18 ? 13.5 : elapsed;
    const { left, right, simTime } = filmTracks(t, plan);
    const closeup = shot < 2;
    const reaction = !reduced && shot === 4 ? Math.sin(clamp((elapsed - 18) * 2.8) * Math.PI) * 29 : 0;
    const loading = reduced ? Number(elapsed >= 10) : clamp((elapsed - 8) / 2.8);
    const talking = playing && elapsed - cuts[shot] < 3.2;
    const sway = reduced ? 0 : Math.sin(elapsed * 7) * (closeup ? 7 : 4);
    const stride = reduced ? 0 : Math.sin(elapsed * 14) * (shot === 2 || shot === 3 ? 15 : 5);
    const gesture = person => speakers[shot] === person ? 22 + sway : -2;
    if (closeup) {
      const stepIn = reduced ? 1 : clamp((elapsed - cuts[shot]) * 2.7);
      pose(0, 147 - (1-stepIn)*31, 329 - Math.abs(stride), 2, sway + 7, stride, gesture(0), talking && speakers[shot] === 0);
      pose(1, 506 + (1-stepIn)*31, 326 - Math.abs(stride), 2, -sway - 7, -stride, gesture(1), talking && speakers[shot] === 1);
      set('first', 'transform', 'translate(204 363) scale(.8)');
      set('second', 'transform', 'translate(332 363) scale(.8)');
      set('cargo', 'transform', 'translate(0 0)');
      show('cargo', true);
    } else {
      pose(0, 124, 220 - reaction, .83, sway, stride, gesture(0) + reaction, talking && speakers[shot] === 0);
      pose(1, 109 + loading * 27, 332 - reaction * .5, .82, -sway, stride, gesture(1), talking && speakers[shot] === 1);
      set('first', 'transform', `translate(${166 + left} 239)`);
      set('second', 'transform', `translate(${166 + right} 346)`);
      set('cargo', 'transform', `translate(${-90 * (1 - loading)} ${-52 * Math.sin(Math.PI * loading)})`);
      show('cargo', true);
    }
    show('track', !closeup);
    show('forces', shot >= 2 && shot < 4);
    set('arrow-one', 'd', `M${184 + left} 178h75`);
    set('arrow-two', 'd', `M${184 + right} 282h75`);
    show('speed', !reduced && shot === 3 && elapsed > 13.5 && elapsed < 18);
    set('dash-one','d',`M${151 + left} 212h-25m5 7h-13`);
    set('dash-two','d',`M${152 + right} 320h-15m2 6h-8`);
    show('comparison', shot >= 4);
    set('line-one', 'd', `M166 251H${166 + left}`);
    set('line-two', 'd', `M166 358H${166 + right}`);
    set('flag', 'd', `M${200 + left} 238v-47h30v22h-30`);
    art.insight.textContent = ['КТО БЫСТРЕЕ?', 'СИЛА — ТЯГА МОТОРОВ', 'БУТЫЛКИ ДОБАВЛЯЮТ МАССУ', elapsed < 13.5 ? 'ОБЩИЙ СТАРТ' : `t = ${simTime.toFixed(1).replace('.', ',')} с`, elapsed < 21 ? 'ДВЕ СЕКУНДЫ У ОБЕИХ' : 'РАЗГОН — КАК БЫСТРО РАСТЁТ СКОРОСТЬ', 'БОЛЬШЕ МАССА → МЕДЛЕННЕЕ РАЗГОН', 'ТЕПЕРЬ ТВОЙ ХОД'][shot];
    art.count.textContent = shot === 3 && elapsed < 13.5 ? String(Math.max(1, 3 - Math.floor((elapsed - 12) * 2))) : '';
    slider.value = String(elapsed);
    q('time').textContent = `${clock(elapsed)} / 0:34`;
    q('continue').hidden = elapsed < duration;
  }
  function update(now) {
    if (!playing || disposed) return;
    if (audio && !soundtrack.paused && soundtrack.currentTime > 0) {
      elapsed = clamp(soundtrack.currentTime, duration);
    } else if (last !== null) elapsed = clamp(elapsed + (now - last) / 1000, duration);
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
    shot = -1;
    last = null;
    q('play').textContent = 'Пауза';
    draw();
    if (audio && !audioFailed) startAudio();
    frame = requestAnimationFrame(update);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    pause();
    soundController.abort();
    if (audioObjectURL) {
      soundtrack.removeAttribute('src');
      soundtrack.load();
      URL.revokeObjectURL(audioObjectURL);
    }
    panel.close();
    panel.remove();
  }
  function finish() { dispose(); onContinue(); }
  panel.addEventListener('cancel', event => { event.preventDefault(); finish(); });
  q('exit').onclick = q('continue').onclick = finish;
  q('play').onclick = () => playing ? pause() : play();
  q('again').onclick = () => { pause(); elapsed = 0; play(); };
  if (styles && onStyleChange) {
    const label = document.createElement('label');
    const select = document.createElement('select');
    label.className = 'film-style';
    label.append('Стиль общения', select);
    for (const [value, title] of Object.entries(styles)) select.add(new Option(title, value, false, value === tone));
    panel.querySelector('.film-timeline').after(label);
    select.onchange = () => {
      if (!Object.hasOwn(styles, select.value)) return;
      dispose();
      onStyleChange(select.value, audio);
      document.querySelector('.physics-film .film-style select')?.focus({preventScroll:true});
    };
  }
  q('audio').onclick = () => {
    if (audio) { hush(); audio = false; }
    else {
      audio = true;
      startAudio();
    }
    soundButton();
  };
  slider.oninput = () => { pause(); elapsed = Number(slider.value); draw(); };
  soundButton();
  panel.showModal();
  play();
  return dispose;
}
