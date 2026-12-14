import { drawing } from './mirror-film-art.js?v=15';
import { shortCuts, shortDuration, shortSpeakers, shortStories } from './mirror-short-film.js?v=15';
import { mountQuickWorld } from './mirror-quick-world.js?v=15';
import { filmTiming } from './mirror-film-timing.js?v=16';

export const duration = 59;
export const cuts = [0, 4, 8, 12, 17, 22, 27, 33, 39, 45, 50, 55];
export const speakers = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1];
const cast = {
  archive: ['Тим', 'Макс'], atelier: ['Лёша', 'Тим'],
  arcade: ['Макс', 'Ян'], garden: ['Тим', 'Лёша'],
};

const dialogue = {
  friend: ['Слушай, спор века! Моя с грузом обгонит твою.', 'Серьёзно? Смотри. Стрелки равны: моторы тянут одинаково.', 'Ладно. Бутылки справа, больше ничего не меняем.', 'Три, два, один… Пуск! Смотри на колёса.'],
  funny: ['Ставлю печеньку: тележка с бутылками победит!', 'Принимаю! Стрелки равны. Секретных турбомоторов нет.', 'Бутылки справа. Печенье грузом не считаем.', 'Три, два, один… Поехали!'],
  quiet: ['Какая тележка разгонится быстрее?', 'Стрелки показывают одинаковую силу тяги.', 'Бутылки добавляют массу справа. Старт общий.', 'Три, два, один. Пуск.'],
  warm: ['Как думаешь, груз поможет тележке выиграть?', 'Давай проверим. Обе стрелки показывают одинаковую тягу.', 'Я ставлю бутылки справа. Меняется только масса.', 'Три, два, один… Посмотри, как они стартуют.'],
  science: ['Гипотеза: груз поможет разогнаться. Проверим?', 'Одинаковые стрелки — одна и та же сила тяги.', 'Бутылки добавляют массу справа. Обе тележки стоят.', 'Три, два, один. Замеряем первые две секунды.'],
  hero: ['Срочная миссия! Какая тележка довезёт припасы первой?', 'У моторов одинаковая тяга. Следи за стрелками.', 'Вода справа. Остальное одинаково. Выходим на старт!', 'Три, два, один… Начали!'],
};

const clamp = (value, max = 1) => Math.max(0, Math.min(max, value));
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, '0')}`;
const number = value => value.toLocaleString('ru', { maximumFractionDigits:2 });
const lesson = [
  'Секундомер общий. На табло видно, кто сильнее прибавил скорость.',
  'Скорость — как быстро едешь. Ускорение — сколько скорости прибавилось за секунду.',
  'Ладно, профессор. Как получить эти цифры без секундомера?',
  'Ускорение равно общей силе, делённой на массу. Одинаковую силу делим на разные массы.',
  'Дубль два! Снимаю бутылки. Массы равны. Справа прибавляю тягу.',
  'Смотри на табло. Теперь справа ускорение больше. Вот что изменила сила.',
  'Сначала поменяли массу, потом силу. Теперь есть два доказательства!',
  'Твой ход. Шкаф с грузом подсвечен. Собери опыт!',
];

export function filmTracks(time, { force, mass, weight, stronger }) {
  const second = time >= 39;
  const simTime = clamp((time - (second ? 41 : 13.5)) / (second ? 1.65 : 1.5), 2);
  const leftAcceleration = force / mass;
  const rightAcceleration = second ? stronger / mass : force / (mass + weight);
  const scale = 136 / (Math.max(force, stronger) / mass);
  return {
    left: .5 * leftAcceleration * simTime ** 2 * scale,
    right: .5 * rightAcceleration * simTime ** 2 * scale,
    simTime,
  };
}

export function getLines(tone, answer) {
  const lines = [...(dialogue[tone] || dialogue.warm).slice(0,4), ...lesson];
  if (answer === 'same' && tone === 'friend') lines[0] = 'Слушай, спор века: они правда поедут одинаково?';
  if (answer === 'same' && tone === 'quiet') lines[0] = 'Одинаковый разгон? Сейчас проверим.';
  if (answer === 'same' && !['friend','quiet'].includes(tone)) lines[0] = 'Ты ставишь на ничью? Посмотрим, что изменит груз.';
  if (answer === 'faster' && tone === 'friend') lines[0] = 'Сплетня дня: груз якобы ускоряет тележку. Проверим?';
  if (tone === 'funny') lines[6] = 'У меня калькулятор в тапке. Что на нём делить?';
  if (tone === 'friend') lines[10] = 'Слушай, какая развязка! Сначала всё решил груз, а потом сила.';
  if (tone === 'science') lines[6] = 'Вызываю отдел занудства. А как рассчитать ускорение?';
  if (tone === 'hero') lines[10] = 'Две улики добыты! Мы проверили влияние массы и силы по отдельности.';
  return lines;
}

export function soundtrackKey(tone, answer) {
  const selected = Object.hasOwn(dialogue, tone) ? tone : 'warm';
  return selected + (answer === 'same' ? '-same' : answer === 'faster' && selected === 'friend' ? '-faster' : '');
}

export function openPhysicsFilm({ plan, school, tone, answer, voice, onContinue, exitLabel='К опыту', branch }) {
  const story = shortStories[branch];
  const masterCuts = story ? shortCuts : cuts;
  const masterDuration = story ? shortDuration : duration;
  const trackKey = story ? 'short-' + branch : soundtrackKey(tone, answer);
  const timing = filmTiming[trackKey];
  const runTime = timing?.duration ?? masterDuration;
  const edit = timing?.cuts ?? masterCuts;
  const castOrder = story ? shortSpeakers : speakers;
  const panel = document.createElement('dialog');
  panel.className = 'physics-film';
  panel.setAttribute('aria-label', 'Мини-фильм «Спор двух тележек»');
  panel.innerHTML = `<div class="film-inner"><header class="film-head"><h2>Спор двух тележек</h2><button type="button" class="film-button" data-film="exit">К опыту</button></header>
    <figure class="film-frame"><div class="film-dialogue"><div class="film-balloon" data-speaker="0"><b data-film="speaker"></b><span data-film="caption"></span></div></div>${drawing}<div class="film-readout" data-film="readout" hidden></div></figure>
    <div class="film-timeline"><button type="button" class="film-button" data-film="play">Пауза</button><input type="range" min="0" max="${runTime}" step=".01" value="0" aria-label="Перемотка фильма"><span data-film="time">0:00 / ${clock(runTime)}</span><button type="button" class="film-button" data-film="audio" aria-pressed="false">Включить звук</button></div>
    <div class="film-footer"><button type="button" class="film-button" data-film="again">Сначала</button><button type="button" class="film-button film-primary" data-film="continue" hidden>Проверить в 3D →</button></div></div>`;
  document.body.append(panel);
  const q = key => panel.querySelector(`[data-film="${key}"]`);
  q('exit').textContent = exitLabel;
  if (story) {
    panel.querySelector('h2').textContent = story.title;
    panel.setAttribute('aria-label', story.title);
    q('continue').textContent = 'К мини-опыту';
  }
  const stage = panel.querySelector('.film-frame');
  const balloon = panel.querySelector('.film-balloon');
  const art = Object.fromEntries([...panel.querySelectorAll('[data-art]')].map(element => [element.dataset.art, element]));
  const slider = panel.querySelector('input');
  const lines = story ? story.lines : getLines(tone, answer);
  const characters = cast[school] || cast.archive;
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const soundtrack = new Audio();
  soundtrack.preload = 'auto';
  const soundURL = `/assets/mirror-film/${trackKey}.mp3?v=16`;
  const mouthTrack = timing?.mouth;
  let audioFailed = !soundtrack.canPlayType('audio/mpeg');
  let audio = Boolean(voice);
  let playing = false, elapsed = 0, last = null, frame, shot = -1;
  let disposed = false;
  let cinema, cinemaHost;
  if (story) {
    cinemaHost=document.createElement('div');
    cinemaHost.className='film-sketch film-3d';
    stage.querySelector('svg').after(cinemaHost);
    try {
      cinema=mountQuickWorld(cinemaHost,{school,plan,cinema:true});
      stage.querySelector('svg').setAttribute('hidden','');
    } catch {cinemaHost.remove();}
  }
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
    if (!audio || !playing || elapsed >= runTime) return;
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
    if (!audio || !audioFailed || !canSpeak || !playing || index < 0 || elapsed >= runTime) return;
    speechSynthesis.cancel();
    const person = castOrder[index];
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
    const motion = mouthMotion();
    set('mouth-' + suffix, 'ry', talking ? 1.25 + 3.2 * motion : 1.15);
  }

  function mouthMotion() {
    return audio && !audioFailed && mouthTrack
      ? Number(mouthTrack[Math.floor(elapsed * 30)] || 0) / 9
      : .35 + .65 * Math.abs(Math.sin(elapsed * 15));
  }

  function visualTime() {
    const from = masterCuts[shot];
    const to = masterCuts[shot + 1] ?? masterDuration;
    const length = (edit[shot + 1] ?? runTime) - edit[shot];
    return from + (to - from) * clamp((elapsed - edit[shot]) / length);
  }

  function drawShort() {
    const elapsed = visualTime();
    const { mass, weight } = plan;
    const simTime = reduced ? (shot < 3 ? 0 : 2) : clamp((elapsed - 10.4) / 1.6, 2);
    const distance = 55 * simTime ** 2;
    const left = distance;
    const right = distance * mass / (mass + weight);
    const closeup = shot === 0;
    const wave = reduced ? 0 : Math.sin(elapsed * 9) * 5;
    const reaction = !reduced && shot === 3 ? Math.sin(clamp((elapsed - 12) / .64) * Math.PI) * 24 : 0;
    const removing = shot === 5 && !reduced ? clamp((elapsed - 25.25) / .7) : 0;
    const talking = playing && elapsed - shortCuts[shot] > .02;
    const speaking = person => talking && castOrder[shot] === person;
    const gesture = person => speaking(person) ? 27 + wave : -3;
    if (cinema) {
      cinema.frame({sim:simTime,shot,branch,cargo:removing*.34,speaker:talking?castOrder[shot]:-1,mouth:mouthMotion(),time:elapsed});
      return;
    }
    show('branch-prop', closeup);
    art['prop-label'].textContent = {same:'ДВЕ МЕДАЛИ', faster:'СТАВКА: ПЕЧЕНЬКА', unsure:'УЛИКА: БУТЫЛКИ', ready:'ПРОВЕРИМ ГРУЗ'}[branch];
    set('branch-prop','transform',`translate(0 ${closeup && !reduced ? -30 * (1-clamp(elapsed * 4)) : 0}) rotate(${branch === 'faster' ? -5 : branch === 'same' ? 4 : 0} 320 66)`);
    if (closeup) {
      pose(0, 157, 326 - Math.abs(wave), 1.85, wave - 5, wave, gesture(0), speaking(0));
      pose(1, 494, 329, 1.9, -wave + 6, -wave, gesture(1), speaking(1));
      set('first', 'transform', 'translate(216 357) scale(.8)');
      set('second', 'transform', 'translate(334 357) scale(.8)');
    } else {
      pose(0, 116, 218 - reaction, .9, wave + reaction / 2, wave, gesture(0), speaking(0));
      pose(1, 117, 327 - reaction / 2, .88, -wave, -wave, gesture(1), speaking(1));
      set('first', 'transform', `translate(${166 + left} 239)`);
      set('second', 'transform', `translate(${166 + right} 346)`);
    }
    set('cargo', 'transform', `translate(${removing * 31} ${-removing * 12})`);
    show('track', !closeup);
    show('forces', shot === 1 || (shot === 2 && elapsed < 10.4) || (branch === 'same' && shot === 4));
    set('arrow-one', 'd', `M${268 + left} 196h64`);
    set('arrow-two', 'd', `M${268 + right} 303h64`);
    show('speed', !reduced && simTime > 0 && shot < 4);
    set('dash-one','d',`M${151 + left} 212h-25m5 7h-13`);
    set('dash-two','d',`M${152 + right} 320h-15m2 6h-8`);
    show('comparison', shot === 4 || shot === 5);
    set('line-one', 'd', `M166 251H${166 + left}`);
    set('line-two', 'd', `M166 358H${166 + right}`);
    set('flag', 'd', `M${200 + left} 238v-47h30v22h-30`);
    art.insight.textContent = [
      {same:'БУДЕТ НИЧЬЯ?', faster:'КТО ВЫИГРАЕТ?', unsure:'УЛИКА: ДВЕ БУТЫЛКИ', ready:'ДЕЛО О БУТЫЛКАХ'}[branch],
      'ОДИНАКОВАЯ ТЯГА',
      elapsed < 10.4 ? 'ОБЩИЙ СТАРТ' : `t = ${number(simTime)} с`,
      'ОДНО И ТО ЖЕ ВРЕМЯ',
      branch === 'faster' ? 'ГРУЗ ДОБАВИЛ МАССУ' : 'ПУСТАЯ РАЗОГНАЛАСЬ БЫСТРЕЕ',
      'ТВОЙ ХОД: СНИМИ ГРУЗ',
    ][shot];
    art.count.textContent = shot === 2 && elapsed < 10.4 ? String(Math.max(1, 3 - Math.floor((elapsed - 8.5) * 1.5))) : '';
  }

  function draw() {
    const index = Math.max(0, edit.findLastIndex(cut => cut <= elapsed));
    if (shot !== index) {
      shot = index;
      stage.dataset.shot = String(index);
      balloon.dataset.speaker = String(castOrder[index]);
      q('speaker').textContent = characters[castOrder[index]];
      q('caption').textContent = lines[index];
      const readout = q('readout');
      const { force, mass, weight, stronger } = plan;
      const equalForce = `<span>Левая · <b>${number(force / mass * 2)} м/с</b></span><span>Правая · <b>${number(force / (mass + weight) * 2)} м/с</b></span>`;
      const sameMass = `<span>Левая · <b>${number(force / mass)} м/с²</b></span><span>Правая · <b>${number(stronger / mass)} м/с²</b></span>`;
      readout.innerHTML = (story ? {} : {
        4: '<strong>СКОРОСТЬ ЧЕРЕЗ 2 СЕКУНДЫ</strong>' + equalForce,
        5: `<strong>СКОЛЬКО ПРИБАВЛЯЕТСЯ ЗА 1 С</strong><span>Левая · <b>+${number(force / mass)} м/с</b></span><span>Правая · <b>+${number(force / (mass + weight))} м/с</b></span>`,
        6: '<strong class="film-formula">a = F / m</strong><span>F · общая сила<br>m · масса тележки</span>',
        7: `<strong>ОДНА СИЛА · ДВЕ МАССЫ</strong><span>${force} ÷ ${mass} ≈ <b>${number(force / mass)} м/с²</b></span><span>${force} ÷ ${mass + weight} ≈ <b>${number(force / (mass + weight))} м/с²</b></span>`,
        9: '<strong>ОДНА МАССА · РАЗНАЯ ТЯГА</strong>' + sameMass,
        10: '<strong>МЕНЯЙ ПО ОДНОМУ ПАРАМЕТРУ</strong><span>Больше масса → меньше разгон</span><span>Больше сила → больше разгон</span>',
      })[index] || '';
      readout.hidden = !readout.innerHTML;
      narrate(index);
    }
    if (story) drawShort();
    else drawFull();
    slider.value = String(elapsed);
    q('time').textContent = `${clock(elapsed)} / ${clock(runTime)}`;
    q('continue').hidden = elapsed < runTime;
  }

  function drawFull() {
    const elapsed = visualTime();
    const t = reduced && shot === 3 ? 17 : reduced && shot === 8 ? 45 : elapsed;
    const { left, right, simTime } = filmTracks(t, plan);
    const closeup = shot < 2;
    const reaction = !reduced && shot === 4 ? Math.sin(clamp((elapsed - 18) * 2.8) * Math.PI) * 29 : 0;
    const loading = reduced ? Number(elapsed >= 10) : clamp((elapsed - 8) / 2.8);
    const unloading = shot === 8 ? (reduced ? 1 : clamp((elapsed - 39) / 1.8)) : 0;
    const talking = playing;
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
      pose(1, 109 + loading * 27 - unloading * 28, 332 - reaction * .5, .82, -sway, stride, gesture(1), talking && speakers[shot] === 1);
      set('first', 'transform', `translate(${166 + left} 239)`);
      set('second', 'transform', `translate(${166 + right} 346)`);
      const crateX = -90 * (1 - loading) - 80 * unloading;
      const crateY = -52 * Math.sin(Math.PI * loading) - 36 * Math.sin(Math.PI * unloading);
      set('cargo', 'transform', `translate(${crateX} ${crateY})`);
      show('cargo', shot < 8 || shot === 8 && unloading < 1);
    }
    show('track', !closeup);
    show('forces', shot >= 2 && shot < 4 || shot === 8);
    set('arrow-one', 'd', `M${184 + left} 178h75`);
    const addedThrust = shot === 8 ? clamp((elapsed - 40) / .55) : 0;
    set('arrow-two', 'd', `M${184 + right} 282h${75 + 25 * addedThrust}`);
    show('speed', !reduced && (shot === 3 && elapsed > 13.5 || shot === 8 && elapsed > 41));
    set('dash-one','d',`M${151 + left} 212h-25m5 7h-13`);
    set('dash-two','d',`M${152 + right} 320h-15m2 6h-8`);
    show('comparison', shot >= 4 && shot !== 8);
    set('line-one', 'd', `M166 251H${166 + left}`);
    set('line-two', 'd', `M166 358H${166 + right}`);
    set('flag', 'd', shot >= 9 ? `M${200 + right} 346v-47h30v22h-30` : `M${200 + left} 238v-47h30v22h-30`);
    art.insight.textContent = ['КТО БЫСТРЕЕ?', 'СИЛА — ТЯГА МОТОРОВ', 'БУТЫЛКИ ДОБАВЛЯЮТ МАССУ', elapsed < 13.5 ? 'ОБЩИЙ СТАРТ' : `t = ${simTime.toFixed(1).replace('.', ',')} с`, '', '', '', '', elapsed < 41 ? 'ГРУЗ СНЯТ · БОЛЬШЕ ТЯГИ СПРАВА' : `t = ${number(simTime)} с`, '', '', 'ТЕПЕРЬ ТВОЙ ХОД'][shot];
    art.count.textContent = shot === 3 && elapsed < 13.5 ? String(Math.max(1, 3 - Math.floor((elapsed - 12) * 2))) : '';
  }
  function update(now) {
    if (!playing || disposed) return;
    if (audio && !soundtrack.paused && soundtrack.currentTime > 0) {
      elapsed = clamp(soundtrack.currentTime, runTime);
    } else if (last !== null) elapsed = clamp(elapsed + (now - last) / 1000, runTime);
    last = now;
    draw();
    if (elapsed < runTime) frame = requestAnimationFrame(update);
    else pause();
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    last = null;
    q('play').textContent = elapsed >= runTime ? 'Повторить' : 'Продолжить';
    hush();
    if (!disposed) draw();
  }
  function play() {
    if (elapsed >= runTime) elapsed = 0;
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
    cinema?.dispose();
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
  slider.oninput = () => { elapsed = Number(slider.value); pause(); };
  soundButton();
  panel.showModal();
  play();
  return dispose;
}
