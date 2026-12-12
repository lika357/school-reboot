import { drawing } from './mirror-film-art.js?v=15';
import { calculate, predictions } from './mirror-lesson.js';
import { comprehensionQuestion } from './mirror-opening-check.js';
import { mountQuickWorld } from './mirror-quick-world.js?v=15';

const choice = (label, action, value='') =>
  `<button type="button" class="quick-button" data-quick="${action}" data-value="${value}">${label}</button>`;
const number = value => value.toLocaleString('ru',{maximumFractionDigits:2});
const equation = (force,mass) => {
  const {acceleration:a} = calculate({force,mass});
  return `${force} ÷ ${mass} ${Number(a.toFixed(2)) === a ? '=' : '≈'} ${number(a)} м/с²`;
};

export function showQuickExperiment(view,{school,plan,entry,seed,onSchools,onRedo,onLab}) {
  const {mass,weight,force}=plan;
  const base={mass,force};
  const light=calculate(base);
  const heavy=calculate({mass:mass+weight,force});
  const transfer=comprehensionQuestion(seed+1);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let phase='predict', prediction='', feedback='', world, frame, sim=0, cargo=0, disposed=false;
  view.innerHTML=`<section class="quick-lesson" aria-label="Мини-опыт в 3D">
    <figure class="quick-scene">${drawing}<div class="quick-3d" hidden></div></figure>
    <div class="quick-instruments" aria-label="Условия опыта"><span>Тяга <b>${force} Н у обеих</b></span><span>Масса <b data-quick-mass>${mass} / ${mass+weight} кг</b></span></div>
    <div class="quick-controls">
      <div class="quick-stage" data-quick-stage></div>
      <nav class="quick-nav" aria-label="Режим исследования">${choice('Школы','schools')}${choice('Заново','redo')}${choice('Полная 3D-лаборатория','lab')}</nav>
    </div>
    <dialog class="quick-note" aria-labelledby="quick-note-title">
      <h2 id="quick-note-title">Почему так?</h2>
      <p>При одинаковой тяге груз уменьшает ускорение.</p>
      <strong class="quick-formula">a = F / m</strong>
      <p>a — ускорение, F — результирующая сила, m — масса.</p>
      <p>С грузом: <b>${equation(force,mass+weight)}</b><br>Без груза: <b>${equation(force,mass)}</b></p>
      <form class="quick-calc"><label>10 Н и 5 кг. Какое ускорение?<input name="acceleration" inputmode="decimal" maxlength="12" placeholder="м/с²" required></label>
      <button type="submit" class="quick-button">Проверить расчёт</button><p role="status"></p></form>
      ${choice('Вернуться','hide-note')}
    </dialog>
  </section>`;
  const root=view.querySelector('.quick-lesson');
  const note=root.querySelector('dialog');
  const stage=root.querySelector('[data-quick-stage]');
  const art=Object.fromEntries([...root.querySelectorAll('[data-art]')].map(node=>[node.dataset.art,node]));
  const host=root.querySelector('.quick-3d');
  const sketch=root.querySelector('svg');
  art.track.setAttribute('opacity','1');
  art.forces.setAttribute('opacity','1');
  art['first-person'].setAttribute('display','none');
  art['second-person'].setAttribute('display','none');
  art.cargo.classList.add('quick-cargo');
  art.cargo.addEventListener('click',unload);

  function draw(clock=0) {
    if (world) {
      world.frame({sim,phase,cargo,time:clock,canTouch:phase==='unload'});
      return;
    }
    const shift=sim ** 2 * 57;
    art.first.setAttribute('transform',`translate(${166+shift} 239)`);
    art.second.setAttribute('transform',`translate(${166+shift} 346)`);
    art.cargo.setAttribute('opacity',String(1-cargo));
    art['arrow-one'].setAttribute('d',`M${268+shift} 202h65`);
    art['arrow-two'].setAttribute('d',`M${268+shift} 309h65`);
  }

  function render(focus=false) {
    const guess=entry.answer==='unsure'?'Пока не понимаю':predictions[entry.answer];
    const screens={
      predict:`<h1>Снимем груз. Будет ничья?</h1><div class="quick-actions">${choice('Да','predict','same')}${choice('Правая отстанет','predict','slower')}</div>`,
      unload:`<h1>Тронь бутылки</h1><div class="quick-actions">${choice('Снять бутылки','unload')}</div>`,
      ready:`<h1>Массы одинаковые</h1><div class="quick-actions">${choice('Пуск','run')}</div>`,
      running:'<h1>Общий старт</h1><p role="status">Смотри на обе тележки.</p>',
      result:`<h1>Зеркало</h1><p><b>Первая догадка:</b> ${guess}.<br><b>Твой заезд:</b> обе разогнались одинаково.</p>
        <p>Без груза правая набрала ${number(light.acceleration*2)} м/с за 2 с. С грузом было ${number(heavy.acceleration*2)} м/с.</p>
        ${prediction==='same'?'<p>Ты предсказал этот результат.</p>':''}
        <div class="quick-actions">${choice('Почему так?','show-note')}${choice('Проверить себя','check')}</div>`,
      check:`<h1>А в жизни?</h1><p>${transfer.question}</p>${feedback?`<p role="status">${feedback}</p>`:''}
        <div class="quick-actions">${Object.entries(transfer.options).filter(([id])=>id!=='unknown').map(([id,label])=>choice(label,'answer',id)).join('')}</div>`,
      done:`<h1>Ты сам это проверил</h1><p>Та же тяга + меньше массы → быстрее разгон.</p><div class="quick-actions">${choice('В полную лабораторию','lab')}</div>`,
    };
    stage.innerHTML=screens[phase];
    root.dataset.step=phase;
    draw();
    if (focus) {
      const heading=stage.querySelector('h1');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
  }

  function animate(seconds,update,finish) {
    const started=performance.now();
    function tick(now) {
      if (disposed||!root.isConnected) return;
      const fraction=reduced?1:Math.min(1,(now-started)/(seconds*1000));
      update(fraction);
      draw((now-started)/1000);
      if (fraction<1) frame=requestAnimationFrame(tick);
      else finish();
    }
    frame=requestAnimationFrame(tick);
  }
  function unload() {
    if (phase!=='unload') return;
    phase='ready';
    root.querySelector('[data-quick-mass]').textContent=`${mass} / ${mass} кг`;
    render(true);
    animate(.4,fraction=>{cargo=fraction;},()=>{});
  }
  function run() {
    cancelAnimationFrame(frame);
    cargo=1;
    phase='running';
    render(true);
    animate(1.7,fraction=>{sim=fraction*2;},()=>{phase='result';render(true);});
  }

  function leave(callback) {
    disposed=true;
    cancelAnimationFrame(frame);
    world?.dispose();
    callback();
  }
  root.addEventListener('click',event=>{
    const {quick:action,value}=event.target.closest('button[data-quick]')?.dataset || {};
    if (action==='schools') leave(onSchools);
    if (action==='redo') leave(onRedo);
    if (action==='lab') leave(onLab);
    if (action==='show-note') note.showModal();
    if (action==='hide-note') note.close();
    if (action==='predict'&&phase==='predict') {prediction=value;phase='unload';render(true);}
    if (action==='unload') unload();
    if (action==='run'&&phase==='ready') run();
    if (action==='check'&&phase==='result') {phase='check';render(true);}
    if (action==='answer'&&phase==='check') {
      if (value==='mass') phase='done';
      else feedback='Тяга одинаковая. Какой предмет легче?';
      render(true);
    }
  });
  root.addEventListener('submit',event=>{
    if (!event.target.matches('.quick-calc')) return;
    event.preventDefault();
    const raw=String(new FormData(event.target).get('acceleration')).trim().replace(',','.');
    event.target.querySelector('[role=status]').textContent=/^\d+(?:\.\d+)?$/.test(raw)&&Number(raw)===2
      ? 'Верно! 10 Н ÷ 5 кг = 2 м/с².' : 'Раздели 10 Н на 5 кг.';
  });
  render(true);
  try {
    host.hidden=false;
    world=mountQuickWorld(host,{school,plan,onCargo:unload});
    sketch.setAttribute('hidden','');
    draw();
  } catch {host.hidden=true;}
}
