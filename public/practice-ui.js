const status={pending:'На проверке у учителя',approved:'Тема закрыта',retry:'Учитель просит повторить',failed:'Попробуй ещё раз'};
export function practicePanel(page,data,progress,html) {
  if(!data) return '<section class="panel">Загружаем…</section>';
  if(page==='school') return `<section class="panel mock-school"><img src="/assets/school-room.webp" alt="Кабинет школы"><h2>★ ${data.balance} очков знаний</h2>
    <div class="mock-pet"><img src="/assets/cats.png" alt=""><p><strong>${data.pet==='gray'?'СберКот':'СберКошка'}</strong>${data.equipped?` · ${html(data.itemsCatalog.find(item=>item.id===data.equipped)?.name)}`:''}</p></div>
    <div class="finding-actions"><button class="secondary" data-pet="gray" aria-pressed="${data.pet==='gray'}">СберКот</button><button class="secondary" data-pet="ginger" aria-pressed="${data.pet==='ginger'}">СберКошка</button></div>
    ${['room','wardrobe'].map(kind=>`<h2>${kind==='room'?'Кабинеты':'Гардероб'}</h2>${data.itemsCatalog.filter(item=>item.kind===kind).map(item=>`<div class="mock-school-task"><strong>${html(item.name)}</strong>
      ${data.items.includes(item.id)?kind==='room'?'<p>✓ Восстановлено</p>':`<button data-equip="${item.id}">${data.equipped===item.id?'Снять':'Надеть'}</button>`:`<button class="mock-primary" data-buy="${item.id}" ${data.balance<item.cost?'disabled':''}>За ${item.cost} очков ★</button>`}</div>`).join('')}`).join('')}
    ${data.items.some(id=>data.itemsCatalog.some(item=>item.id===id&&item.kind==='room'))?'<p class="mock-achievement">🏅 Первый ремонт</p>':''}<p class="feedback" data-practice-feedback aria-live="polite"></p></section>`;
  if(page==='diagnosis'){
    if(data.subject!=='Алгебра') return '<section class="panel">Набор диагностики доступен в назначении по алгебре.</section>';
    const poll=data.pulse.at(-1), counts=[0,0,0];
    for(const answer of Object.values(poll?.answers||{})) counts[answer]++;
    return `<section class="panel mock-practice"><h2>Минус перед скобками</h2>
      <p>${counts[1]} из ${counts.reduce((a,b)=>a+b,0)} ответили верно · ${data.students.length} учеников в классе</p>
      ${poll?`<p>Забыли сменить знак числа — ${counts[0]}. Не поменяли знак при x — ${counts[2]}.</p>`:''}
      <button class="secondary" data-pulse>${poll?.active?'Закрыть быстрый вопрос':'Запустить быстрый вопрос'}</button>
      <form data-action="practice-assign"><label>Кому назначить<select name="student"><option value="all">Весь класс</option>${data.students.map(row=>`<option value="${row.id}">${html(row.name)}</option>`).join('')}</select></label><button>Назначить практику</button><p class="feedback"></p></form>
      <h2>Подтверждение навыка</h2>
      ${data.attempts.map(row=>`<div class="mock-school-task"><strong>${html(data.students.find(person=>person.id===row.student)?.name||'Ученик')}</strong><p>${row.score}/5 · ${status[row.status]}</p>
      ${row.status==='pending'?`<div class="finding-actions"><button data-decide="approved" data-student="${row.student}">Подтвердить</button><button class="secondary" data-decide="retry" data-student="${row.student}">На повтор</button></div>`:''}</div>`).join('')||'<p class="muted">Успешные попытки появятся здесь.</p>'}
      <p class="feedback" data-practice-feedback aria-live="polite"></p></section>`;
  }
  if(!data.available) return '<section class="panel">Практика по алгебре пока недоступна в вашем классе.</section>';
  const attempt=data.attempt, question=data.questions[progress.length];
  const options=entry=>entry.options.map((text,index)=>`<label class="mock-answer"><input type="radio" name="answer" value="${index}" required>${html(text)}</label>`).join('');
  return `${data.pulse&&!data.answered?`<section class="panel mock-practice"><h2>Быстрый вопрос учителя</h2><p class="mock-equation">${html(data.questions[0].question)}</p><form data-action="practice-pulse">${options(data.questions[0])}<button>Ответить</button><p class="feedback"></p></form></section>`:''}
    <section class="panel mock-practice"><h2>${html(data.topic)}</h2>
    ${attempt?`<p>${attempt.score}/5 · ${status[attempt.status]}</p>`:''}
    ${data.assigned?'<p class="muted">Назначено учителем</p>':''}
    ${['pending','approved'].includes(attempt?.status)?'<p>Статус темы можно посмотреть в журнале.</p>':`<p class="mock-progress">Вопрос ${progress.length+1} из ${data.questions.length}<span>Алгебра</span></p>
      <progress max="${data.questions.length}" value="${progress.length}" aria-label="Прогресс"></progress><p class="mock-equation">${html(question.question)}</p>
      <form data-action="practice-step">${options(question)}
      <details><summary>Подсказка от котика</summary><p>Поменяй знак каждого слагаемого в скобках.</p></details>
      <button class="mock-primary">${progress.length===data.questions.length-1?'Проверить':'Дальше'}</button><p class="feedback"></p></form>`}
    </section>`;
}
export function practiceStatus(data,html){
  if(!data?.attempt) return '';
  return `<section class="panel"><h2>${html(data.topic)}</h2><p>${status[data.attempt.status]} · ${data.attempt.score}/5</p></section>`;
}
