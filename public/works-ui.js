import { currentSchoolDate } from './gradebook-ui.js';

const reviewSkills=[['minus','Минус перед скобками'],['transfer','Знаки при переносе'],['like','Приведение подобных слагаемых'],['linear','Решение линейного уравнения']];
const states = {submitted:'На проверке',draft:'На проверке',published:'Проверено'};
const typeLabel = row => ({homework:'Домашняя работа',control:'Контрольная'}[row.work_type]||'Работа');
export function workListMarkup(data,teacher,subjects,html){
  const works=data.works||[];
  return works.map(row=>`<button type="button" class="secondary work-row" data-work-id="${row.id}">
    <span><strong>${html(row.title)}</strong><small>${teacher?html(row.name||'Ученик')+' · ':''}${html(subjects.find(item=>item.id===row.subject_id)?.name||'')}</small><small><b class="work-type ${row.work_type==='control'?'control':'homework'}">${typeLabel(row)}</b>${teacher&&row.source_role==='student'?' · От ученика':''}</small></span>
    <span class="work-status ${row.status}">${teacher&&row.status==='draft'?'Черновик':states[row.status]}${row.status==='published'&&row.value?' · '+row.value:''}</span></button>`).join('') || '<p class="muted">Здесь появятся загруженные работы.</p>';
}

const field = (name,options,html) => `<select name="${name}" required><option value="">Выбрать</option>${options.map(row=>`<option value="${row.id}">${html(row.name)}</option>`).join('')}</select>`;


function taskFields(teacher=false){
  return `<fieldset class="task-source"><legend>Условия заданий</legend>
    <p class="muted">${teacher?'Введите условия текстом или прикрепите фото листа с заданиями.':'Введите условия текстом или прикрепите фото. Для ДЗ можно оставить пустым, если задания уже видны на фото решения.'}</p>
    <label>Текст условий<textarea name="task" maxlength="1200" rows="3" placeholder="Например: решить уравнения 1–5"></textarea></label>
    <label class="photo-upload">Фото условий<input name="task_photo_file" type="file" accept="image/jpeg,image/png,image/webp"><small>Без имён и личных данных.</small></label>
    </fieldset>`;
}
const sharedPreview=(a,html,subjects)=>a?`<div class="shared-preview"><strong>${html(a.title)}</strong><small>${html(subjects.find(s=>s.id===a.subject_id)?.name||'')} · условия уже сохранены</small>${a.task?`<p>${html(a.task)}</p>`:''}${a.task_photo?`<details class="task-photo-preview"><summary>Посмотреть фото заданий</summary><img src="data:image/jpeg;base64,${a.task_photo}" alt="Условия контрольной"></details>`:''}</div>`:'';
export function updateSharedWorkForm(form,assessment,subjects,html){
  const kind=form.querySelector('[data-work-type]');
  if(kind&&assessment)kind.value='control';
  if(kind)kind.disabled=Boolean(assessment);
  const manual=form.querySelector('[data-work-manual]');
  if(manual){manual.hidden=Boolean(assessment);manual.disabled=Boolean(assessment);}
  const preview=form.querySelector('[data-shared-preview]');
  if(preview)preview.innerHTML=sharedPreview(assessment,html,subjects);
}

export function worksPanel(state, scope, subjects, html) {
  if (!state.data) return '<section class="panel">Загружаем работы…</section>';
  const {works,students,mode,assessments=[]} = state.data;
  const teacher = scope.role === 'teacher';
  const shared=teacher?assessments.find(a=>String(a.id)===String(state.assessmentId)):null;
  if (!state.work) return `<div class="works-layout ${teacher?'teacher-works':'student-works'}">${teacher?`<section class="panel shared-works-panel">
    <div><p class="pupil-kicker">ОДНИ УСЛОВИЯ НА ВЕСЬ КЛАСС</p><h2>Общие контрольные</h2><p class="muted">Создайте контрольную один раз, затем прикрепите работы учеников.</p></div>
    ${assessments.map(a=>`<button class="secondary shared-assessment-card" type="button" data-assessment-pick="${a.id}"><span><strong>${html(a.title)}</strong><small>${html(subjects.find(s=>s.id===a.subject_id)?.name||'')} · ${a.has_task_photo||a.task_photo?'Фото условий':'Текст условий'}</small></span><span class="work-status ${a.published_count===a.student_count?'published':'submitted'}">${teacher?`${a.submitted_count}/${a.student_count} сдано · ${a.published_count} проверено`:a.submitted_count?'Сдано':'Можно сдать'}</span></button>`).join('')||'<p class="muted">Общих контрольных пока нет.</p>'}
    ${teacher?`<details class="create-assessment" ${assessments.length?'':'open'}><summary>＋ Создать общую контрольную</summary><form data-action="assessment" class="work-upload"><label>Название контрольной<input name="title" maxlength="100" required placeholder="Например, линейные уравнения"></label>${taskFields(true)}<label>Критерии и ключ ответов (видит только учитель)<textarea name="criteria" maxlength="1600" rows="3" placeholder="Например, по 2 балла за каждый верный ответ"></textarea></label><button>Создать для всего класса</button><p class="feedback" aria-live="polite"></p></form></details>`:''}
    </section>`:''}<section class="panel works-queue">
    <div class="work-queue-head"><div><h2>${teacher?'Работы на проверку':'Мои работы'}</h2><p class="muted">${teacher?'ДЗ, отправленные учениками, появятся здесь автоматически.':'Здесь появятся результаты ДЗ и контрольных от учителя.'}</p></div><button type="button" class="secondary" data-work-refresh>Обновить</button></div>
    <p class="muted" data-work-count aria-live="polite">${works.filter(w=>w.status!=='published').length} на проверке</p>
    <div class="works-list" data-works-live>${workListMarkup(state.data,teacher,subjects,html)}</div>
    </section><section class="panel work-submit-panel"><h2>${teacher?'Загрузить работу ученика':'Отправить домашнюю работу'}</h2>
    <p class="muted">${teacher?'Контрольную или ДЗ можно добавить за ученика.':'Выберите предмет, прикрепите фото ДЗ — оно сразу попадёт учителю.'}</p>
    <form data-action="works" class="work-upload">
      ${teacher?`<label>Тип работы<select name="work_type" data-work-type ${shared?'disabled':''}><option value="control">Контрольная</option><option value="homework">Домашняя работа</option></select></label><label>Общая контрольная<select name="assessment_id" data-shared-assessment><option value="">Разовая работа · ввести условия</option>${assessments.map(a=>`<option value="${a.id}" ${shared?.id===a.id?'selected':''}>${html(a.title)}</option>`).join('')}</select></label>`:'<input type="hidden" name="work_type" value="homework">'}
      <div data-shared-preview>${sharedPreview(shared,html,subjects)}</div>
      ${teacher?`<label>Ученик${field('student_id',students,html)}</label>`:''}
      <fieldset class="work-manual" data-work-manual ${shared?'hidden disabled':''}>
      ${teacher?'':`<label>Предмет${field('subject_id',subjects,html)}</label>`}
      <label>Название<input name="title" maxlength="100" placeholder="Например, раскрытие скобок" required></label>
      ${taskFields()}
      </fieldset>
      <label class="photo-upload">Фото решения ученика (отдельно, без имён и личных данных)<input name="photo_file" type="file" accept="image/jpeg,image/png,image/webp" required></label>
      <button>${teacher?'Загрузить работу':'Отправить учителю'}</button><p class="feedback" aria-live="polite"></p>
    </form>
    ${teacher&&mode!=='manual'&&students.length?`<form data-action="works" class="sample-work"><input type="hidden" name="student_id" value="${students[0].id}"><button type="submit" class="secondary" name="example" value="true">Открыть демо-работу</button><p class="feedback" aria-live="polite"></p></form>`:''}</section></div>`;

  const row=state.work;
  const editable=teacher && row.status!=='published';
  const index=Math.max(0,Math.min(state.index,row.findings.length-1));
  const active=row.findings[index];
  const photo=row.example?'/assets/notebook-demo.svg':row.photo?'data:image/jpeg;base64,'+row.photo:'';
  const date=new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeZone:'Europe/Moscow'}).format(new Date(row.created_at||currentSchoolDate()));
  return `<section class="panel review-shell">
    <div class="work-toolbar"><button type="button" class="secondary" data-work-back>← Работы</button><strong>${html(row.title)} · ${typeLabel(row)}</strong><span class="work-status ${row.status}">${teacher&&row.status==='draft'?'Черновик':states[row.status]}</span></div>
    <div class="review-grid">
      <div class="review-paper">
      ${photo?`<div class="notebook"><img src="${photo}" alt="Фото письменной работы">
        <svg class="notebook-overlay" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        ${row.findings.map((item,i)=>item.box?`<rect class="${i===index?'selected':''}" x="${item.box[0]*1000}" y="${item.box[1]*1000}" width="${item.box[2]*1000}" height="${item.box[3]*1000}" rx="16" vector-effect="non-scaling-stroke"/>`:'').join('')}
        ${active?.box?`<text x="${active.box[0]*1000+12}" y="${Math.max(54,active.box[1]*1000-12)}">${index+1}</text>`:''}</svg>
        ${state.marking?'<button class="mark-layer" data-work-mark-layer type="button" aria-label="Область разметки"></button>':''}
      </div>`:'<div class="paper-placeholder">Работа сохранена. Фото с комментариями появится после проверки учителем.</div>'}
      <div class="work-meta">${html(date)}${row.task?' · '+html(row.task):''}
        ${teacher&&row.criteria? `<details class="task-photo-preview"><summary>Критерии проверки</summary><p>${html(row.criteria)}</p></details>`: ''}
        ${row.task_photo? `<details class="task-photo-preview"><summary>Фото условий заданий</summary><img src="data:image/jpeg;base64,${row.task_photo}" alt="Фотография условий контрольной работы"></details>`:''}</div>
      </div>
      <div class="review-controls"><h2>${editable?'Разбор работы':'Результат проверки'}</h2>
      ${row.model==='demo'?'<p class="muted">Учебный пример с готовым разбором.</p>':row.model==='gigachat'?'<p class="muted">Черновик GigaChat. Координаты стоит сверить с фото.</p>':''}
      ${row.findings.length?`<div class="finding-tabs">${row.findings.map((_,i)=>`<button type="button" class="secondary" aria-pressed="${i===index}" data-work-finding="${i}">${i+1}</button>`).join('')}</div>
        <div class="finding-panel"><strong>${html(active.skill||'Замечание')}${active.task?' · № '+html(active.task):''}</strong>
        ${editable?`${scope.subject_name==='Алгебра'?`<label>Навык для тренировки<select data-finding-skill><option value="">Не назначать тренировку</option>${reviewSkills.map(([id,title])=>`<option value="${id}" ${active.skill_id===id?'selected':''}>${title}</option>`).join('')}</select></label>`: ''}<label>Тип замечания<select data-finding-kind><option value="error" ${active.kind==='error'?'selected':''}>Учебная ошибка</option><option value="manual" ${active.kind!=='error'?'selected':''}>Нужна ручная проверка</option></select></label><label class="finding-comment">Комментарий<textarea data-finding-comment rows="3" maxlength="700">${html(active.comment)}</textarea></label>
        <div class="finding-actions"><button type="button" class="secondary" data-work-mark>${state.marking?'Отменить выделение':'Выделить на фото'}</button>
        ${active.box?'<button type="button" class="secondary" data-work-clear>Убрать рамку</button>':''}
        <button type="button" class="secondary" data-work-remove>Удалить замечание</button></div>`:`<p>${html(active.comment)}</p>${!teacher&&row.status==='published'&&active.kind==='error'&&active.skill_id?`<button type="button" class="mock-primary" data-work-skill="${html(active.skill_id)}" data-source-work="${html(row.id)}">Работа над этой ошибкой</button>`: ''}`}</div>`
        :'<p class="muted">Замечаний пока нет.</p>'}
      ${state.marking?'<p class="mark-hint" role="status">Нажмите на верхний левый угол, затем на нижний правый угол рамки.</p>':''}
      ${editable?`<div class="finding-actions">
        <button type="button" class="secondary" data-work-add ${row.findings.length>=12?'disabled':''}>Добавить замечание</button>
        ${(mode==='gigachat'||row.example)?`<button type="button" class="secondary" data-work-analyze>${row.example?'Посмотреть учебный разбор':row.model?'Повторить разбор':'Запустить разбор GigaChat'}</button>`:'<p class="muted">Доступна ручная проверка фото.</p>'}</div>
      <form data-work-publish class="work-publish">
        <label>Итоговая отметка<select name="value" required><option value="">Выбрать</option>${[5,4,3,2,1].map(n=>`<option value="${n}">${n}</option>`).join('')}</select></label>
        <label class="work-confirm"><input type="checkbox" name="confirm" required>Я проверил(а) комментарии и рамки</label>
        <button>Опубликовать</button><p class="feedback" aria-live="polite"></p>
      </form>`:row.status==='published'?`<p class="work-value">Отметка <strong>${row.value}</strong></p>`:'<p class="muted">Учитель ещё проверяет работу.</p>'}
      <p class="feedback" data-work-status aria-live="polite"></p></div>
    </div></section>`;
}

export async function encodeNotebook(file) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>15000000) {
    throw new Error('Выберите JPG, PNG или WebP до 15 МБ.');
  }
  let image;
  try { image=await createImageBitmap(file); } catch { throw new Error('Не удалось прочитать изображение.'); }
  try {
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    for (const limit of [1600,1300,1050,800]) {
      const ratio=Math.min(1,limit/Math.max(image.width,image.height));
      canvas.width=Math.max(1,Math.round(image.width*ratio));
      canvas.height=Math.max(1,Math.round(image.height*ratio));
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const photo=canvas.toDataURL('image/jpeg',.78);
      if (photo.length<=350000) return photo;
    }
  } finally {image.close();}
  throw new Error('Файл слишком большой. Сфотографируйте одну страницу целиком.');
}
