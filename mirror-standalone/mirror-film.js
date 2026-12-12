import { drawing } from './mirror-film-art.js';

export const duration = 34;
export const cuts = [0, 4, 8, 12, 19, 24, 29];
export const speakers = [0, 1, 0, 1, 0, 1, 0];
const cast = {
  archive: ['Мира', 'Вольт'], atelier: ['Принцесса', 'Мира'],
  arcade: ['Айтишник', 'Вольт'], garden: ['Мира', 'Вольт'],
};

const dialogue = {
  friend: ['Слушай, тут спор века. Тележка с грузом выиграет?', 'Погоди. Моторы-то одинаковые. Давай проверим!', 'Так, рюкзак — только сюда. Обе тележки у одной черты.', 'Три, два, один… Пуск! Следи за обеими.', 'Ого, пустая вырвалась! Я думала, будет наоборот.', 'Толчок тот же. С грузом скорость растёт медленнее.', 'А если снять груз? Идём, сама проверишь.'],
  funny: ['Ставлю печеньку: тележка с багажом победит!', 'Принимаю. Только моторы одинаковые. Турбо под запретом.', 'Рюкзак на правую. Печенье в груз не считаем.', 'Три, два, один… Поехали!', 'Кажется, печенька уже уехала на пустой тележке.', 'Груз добавил массу. При той же тяге разгон медленнее.', 'Снимешь груз? Проверим, как изменится заезд.'],
  quiet: ['Какая тележка разгонится быстрее?', 'У моторов одинаковая тяга.', 'Груз только справа. Старт общий.', 'Три, два, один. Пуск.', 'Левая ушла дальше за те же две секунды.', 'Та же тяга. Больше масса — медленнее разгон.', 'Сними груз. Проверь ещё раз.'],
  warm: ['Как думаешь, груз поможет тележке выиграть?', 'Давай разберёмся вместе. Моторы тянут одинаково.', 'Кладём рюкзак справа. Обе начинают с одной черты.', 'Три, два, один… Посмотри, как они стартуют.', 'Левая ушла дальше. Видишь разницу?', 'Тяга та же. Тележке с грузом труднее набирать скорость.', 'Давай проверим, что изменится, если убрать груз.'],
  science: ['Гипотеза: груз поможет тележке разогнаться. Проверим?', 'Держим силу одинаковой. Меняем только массу.', 'Груз справа. Обе тележки стартуют из покоя.', 'Три, два, один. Замеряем первые две секунды.', 'При том же времени правая прошла меньшее расстояние.', 'При одинаковой силе большая масса даёт меньшее ускорение.', 'Снимешь груз? Предскажи результат повторного опыта.'],
  hero: ['Срочная миссия! Какая тележка доставит груз быстрее?', 'Включаем два одинаковых мотора. Условия честные.', 'Припасы справа. Обе тележки на линии старта.', 'Три, два, один… Начали!', 'Есть улика! За две секунды лёгкая ушла вперёд.', 'Сила та же. С грузом скорость набирается медленнее.', 'Твой ход. Сними груз и проверь свою версию.'],
};

const clamp = (value, max = 1) => Math.max(0, Math.min(max, value));
const clock = seconds => `0:${String(Math.floor(seconds)).padStart(2, '0')}`;

export function filmTracks(time, { force, mass, weight }) {
  const simTime = clamp((time - 14) / 2.5, 2);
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

export function openPhysicsFilm({ plan, school, tone, answer, voice, onContinue }) {
  const panel = document.createElement('dialog');
  panel.className = 'physics-film';
  panel.setAttribute('aria-label', 'Мини-фильм «Спор двух тележек»');
  panel.innerHTML = `<div class="film-inner"><header class="film-head"><h2>Спор двух тележек</h2><button type="button" class="film-button" data-film="exit">К опыту</button></header>
    <figure class="film-frame">${drawing}<div class="film-balloon" data-speaker="0"><b data-film="speaker"></b><span data-film="caption"></span></div></figure>
    <div class="film-timeline"><button type="button" class="film-button" data-film="play">Пауза</button><input type="range" min="0" max="${duration}" step=".1" value="0" aria-label="Перемотка фильма"><span data-film="time">0:00 / 0:34</span><button type="button" class="film-button" data-film="audio" aria-pressed="false">Включить звук</button></div>
    <div class="film-footer"><button type="button" class="film-button" data-film="again">Сначала</button><button type="button" class="film-button film-primary" data-film="continue" hidden>Проверить в 3D →</button></div></div>`;
  document.body.append(panel);
  const q = key => panel.querySelector(`[data-film="${key}"]`);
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
  const soundURL = '/assets/mirror-film/' + soundtrackKey(tone, answer) + '.mp3';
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
    const t = reduced && elapsed >= 14 && elapsed < 19 ? 14 : elapsed;
    const { left, right, simTime } = filmTracks(t, plan);
    const closeup = shot < 2;
    const reaction = !reduced && shot === 4 ? Math.sin(clamp((elapsed - 19) * 2) * Math.PI) * 20 : 0;
    const loading = reduced ? Number(elapsed >= 10) : clamp((elapsed - 8) / 2.8);
    const talking = playing && elapsed - cuts[shot] < 3.2;
    const sway = reduced ? 0 : Math.sin(elapsed * 5) * 5;
    const stride = reduced ? 0 : Math.sin(elapsed * 11) * (shot === 2 ? 12 : 3);
    const gesture = person => speakers[shot] === person ? 14 + sway : 1;
    if (closeup) {
      pose(0, 147, 329, 2, sway, 0, gesture(0), talking && speakers[shot] === 0);
      pose(1, 506, 326, 2, -sway, 0, gesture(1), talking && speakers[shot] === 1);
      set('first', 'transform', 'translate(204 363) scale(.8)');
      set('second', 'transform', 'translate(332 363) scale(.8)');
      set('cargo', 'transform', 'translate(0 0)');
      show('cargo', true);
    } else {
      pose(0, 124, 220 - reaction, .83, sway, stride, gesture(0) + reaction, talking && speakers[shot] === 0);
      pose(1, 124 + loading * 13, 332 - reaction * .5, .82, -sway, stride, gesture(1), talking && speakers[shot] === 1);
      set('first', 'transform', `translate(${166 + left} 239)`);
      set('second', 'transform', `translate(${166 + right} 346)`);
      set('cargo', 'transform', `translate(${-90 * (1 - loading)} ${-52 * Math.sin(Math.PI * loading)})`);
      show('cargo', true);
    }
    show('track', !closeup);
    show('forces', shot >= 2 && shot < 4);
    set('arrow-one', 'd', `M${184 + left} 178h75`);
    set('arrow-two', 'd', `M${184 + right} 282h75`);
    show('speed', !reduced && shot === 3 && elapsed > 14 && elapsed < 19);
    set('dash-one','d',`M${151 + left} 212h-25m5 7h-13`);
    set('dash-two','d',`M${152 + right} 320h-15m2 6h-8`);
    show('comparison', shot >= 4);
    set('line-one', 'd', `M166 251H${166 + left}`);
    set('line-two', 'd', `M166 358H${166 + right}`);
    set('flag', 'd', `M${200 + left} 238v-47h30v22h-30`);
    art.insight.textContent = ['КТО БЫСТРЕЕ?', 'ОДИН ЗАЕЗД', 'ОДИНАКОВАЯ ТЯГА', elapsed < 14 ? 'ОБЩИЙ СТАРТ' : `t = ${simTime.toFixed(1).replace('.', ',')} с`, 'ОДИНАКОВОЕ ВРЕМЯ · 2 С', 'ГРУЗ МЕНЯЕТ РАЗГОН', 'ТЕПЕРЬ ТВОЙ ХОД'][shot];
    art.count.textContent = shot === 3 && elapsed < 14 ? String(Math.max(1, 3 - Math.floor((elapsed - 12) * 1.5))) : '';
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
