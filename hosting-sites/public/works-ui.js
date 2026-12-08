import { currentSchoolDate } from './gradebook-ui.js';

const safeText=str=>String(str??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reviewSkills=[['minus','Минус перед скобками'],['transfer','Знаки при переносе'],['like','Приведение подобных слагаемых'],['linear','Решение линейного уравнения']];
const states = {submitted:'На проверке',draft:'На проверке',published:'Проверено'};
const typeLabel = row => ({homework:'Домашняя работа',control:'Контрольная'}[row.work_type]||'Работа');
const workRow=(row,teacher,subjects,html)=>`<button type="button" class="secondary work-row" data-work-id="${row.id}">
    <span><strong>${html(teacher&&row.assessment_id?(row.name||'Ученик'):row.title)}</strong><small>${teacher&&!row.assessment_id?html(row.name||'Ученик')+' · ':''}${html(subjects.find(item=>item.id===row.subject_id)?.name||'')}</small><small><b class="work-type ${row.work_type==='control'?'control':'homework'}">${typeLabel(row)}</b>${teacher&&row.source_role==='student'?' · От ученика':''}</small></span>
    <span class="work-status ${row.status}">${teacher&&row.status==='draft'?'Черновик':states[row.status]}${row.status==='published'&&row.value?' · '+row.value:''}</span></button>`;
export function workListMarkup(data,teacher,subjects,html){
  const works=data.works||[];
  if(!works.length)return '<p class="muted">Здесь появятся загруженные работы.</p>';
  if(!teacher)return works.map(w=>workRow(w,false,subjects,html)).join('');
  const groups=new Map();
  for(const w of works){const key=w.assessment_id||'single';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(w);}
  return [...groups].map(([id,rows])=>`<section class="work-group"><header><strong>${id==='single'?'Отдельные работы':html(rows[0].title)}</strong><small>${rows.filter(w=>w.status!=='published').length} на проверке · ${rows.length} всего</small></header>${rows.map(w=>workRow(w,true,subjects,html)).join('')}</section>`).join('');
}
export function assessmentOptions(data,teacher,subjects,html,selected){
 const rows=(data.assessments||[]).filter(a=>teacher||a.work_type==='homework');
 return `<option value="">${teacher?'Отдельная работа':'Выберите ДЗ из списка'}</option>`+rows.map(a=>`<option value="${a.id}" ${String(a.id)===String(selected)?'selected':''} ${!teacher&&a.submitted_count?'disabled':''}>${html(subjects.find(s=>s.id===a.subject_id)?.name||'')} · ${html(a.title)}${teacher?' · '+typeLabel(a):a.submitted_count?' · сдано':''}</option>`).join('');
}
const field = (name,options,html) => `<select name="${name}" required><option value="">Выбрать</option>${options.map(row=>`<option value="${row.id}">${html(row.name)}</option>`).join('')}</select>`;


function taskFields(a=null,optional=true){
  return `<fieldset class="task-source"><legend>Условия заданий${optional?' (можно добавить позже)':''}</legend>
    <label>Текст условий<textarea name="task" maxlength="1200" rows="3" placeholder="Например: решить уравнения 1–5">${safeText(a?.task)}</textarea></label>
    <label class="photo-upload">Фото условий<input name="task_photo_file" type="file" accept="image/jpeg,image/png,image/webp"><small>${a?.task_photo?'Фото уже прикреплено. Новый файл заменит его.':'Без имён и личных данных.'}</small></label>
    </fieldset>`;
}
const sharedPreview=(a,html,subjects)=>a?`<div class="shared-preview"><strong>${html(a.title)}</strong><small>${html(subjects.find(s=>s.id===a.subject_id)?.name||'')} · ${a.has_conditions?'Условия добавлены':'Учитель добавит условия позже'}</small>${a.task?`<p>${html(a.task)}</p>`:''}${a.task_photo?`<details class="task-photo-preview"><summary>Посмотреть фото задания</summary><img src="data:image/jpeg;base64,${a.task_photo}" alt="Условия работы"></details>`:''}</div>`:'';
export function updateSharedWorkForm(form,assessment,subjects,html){
  const kind=form.querySelector('select[data-work-type]');
  if(kind&&assessment)kind.value=assessment.work_type;
  if(kind)kind.disabled=Boolean(assessment);
  const manual=form.querySelector('[data-work-manual]');
  if(manual){manual.hidden=Boolean(assessment);manual.disabled=Boolean(assessment);}
  const preview=form.querySelector('[data-shared-preview]');
  if(preview)preview.innerHTML=sharedPreview(assessment,html,subjects);
  const submit=form.querySelector('[data-submit-work]');
  if(submit&&form.querySelector('[data-shared-assessment]')?.required)submit.disabled=!assessment||Boolean(assessment.submitted_count);
}
function sharedCard(a,subjects,html){
 return `<article class="shared-card"><button class="secondary shared-assessment-card" type="button" data-assessment-pick="${a.id}"><span><strong>${html(a.title)}</strong><small>${typeLabel(a)} · ${a.has_conditions?'Условия готовы':'Нужно добавить условия'}</small></span><span class="work-status ${a.published_count===a.student_count?'published':'submitted'}">${a.submitted_count}/${a.student_count} сдано · ${a.published_count} проверено</span></button>
 ${!a.published_count?`<details class="assessment-edit"><summary>${a.has_conditions?'Изменить условия':'＋ Добавить условия для проверки'}</summary><form data-action="assessment-update" class="work-upload"><input type="hidden" name="assessment_id" value="${a.id}">${taskFields(a,false)}<label>Критерии проверки (только учителю)<textarea name="criteria" maxlength="1600" rows="2">${html(a.criteria||'')}</textarea></label><button>Сохранить для всех работ</button><p class="feedback" aria-live="polite"></p></form></details>`:''}</article>`;
}
export function assessmentCards(data,subjects,html){return (data.assessments||[]).map(a=>sharedCard(a,subjects,html)).join('')||'<p class="muted">Пока нет общих работ.</p>';}

export function teacherDestinations(roles,scope){
 return (roles||[scope]).filter(r=>r.role==='teacher'&&r.class_id&&r.subject_id);
}
export function destinationSubjects(roles,classId,html,selected){
 return roles.filter(r=>String(r.class_id)===String(classId)).map(r=>`<option value="${r.id}" ${String(r.id)===String(selected)?'selected':''}>${html(r.subject_name||'Предмет')}</option>`).join('');
}
function destinationFields(roles,scope,html){
 const destinations=teacherDestinations(roles,scope);
 const classes=[...new Map(destinations.map(r=>[r.class_id,r.class_name])).entries()];
 return `<fieldset class="work-destination"><legend>Кому отправить работу</legend><div class="work-destination-fields"><label>Класс<select name="destination_class" data-destination-class required>${classes.map(([id,name])=>`<option value="${id}" ${id===scope.class_id?'selected':''}>${html(name||'Класс')}</option>`).join('')}</select></label><label>Предмет<select name="destination_scope" data-destination-scope required>${destinationSubjects(destinations,scope.class_id,html,scope.id)}</select></label></div><p class="muted">Форму увидят только ученики выбранного класса.</p></fieldset>`;
}
export function worksPanel(state, scope, subjects, html, roles=[scope]) {
  if (!state.data) return '<section class="panel">Загружаем работы…</section>';
  const {works,students,mode,assessments=[]} = state.data;
  const teacher = scope.role === 'teacher';
  const shared=assessments.find(a=>String(a.id)===String(state.assessmentId)&&(teacher||!a.submitted_count));
  if (!state.work) return `<div class="works-layout ${teacher?'teacher-works':'student-works'}">${teacher?`<section class="panel shared-works-panel">
    <div><p class="pupil-kicker">ОДНА КАРТОЧКА НА ВЕСЬ КЛАСС</p><h2>Работы класса · ${html(scope.class_name||'Класс')}</h2><p class="muted">Задайте название ДЗ или контрольной. Условия и критерии можно добавить здесь один раз для всех учеников.</p></div>
    <details class="create-assessment" ${assessments.length?'':'open'}><summary>＋ Создать карточку работы</summary><form data-action="assessment" class="work-upload">${destinationFields(roles,scope,html)}<label>Тип работы<select name="work_type"><option value="homework">Домашняя работа</option><option value="control">Контрольная</option></select></label><label>Название работы<input name="title" maxlength="100" required placeholder="Например, ДЗ № 12 · Линейные уравнения"></label>${taskFields()}<label>Критерии и ключ ответов (видит только учитель)<textarea name="criteria" maxlength="1600" rows="2"></textarea></label><button>Отправить выбранному классу</button><p class="feedback" aria-live="polite"></p></form></details>
    <p class="feedback" data-assessment-feedback aria-live="polite"></p><div class="shared-assessment-list" data-assessment-cards>${assessmentCards(state.data,subjects,html)}</div>
    </section>`:''}<section class="panel works-queue">
    <div class="work-queue-head"><div><h2>${teacher?'Работы на проверку':'Мои работы'}</h2><p class="muted">${teacher?'Решения учеников сгруппированы по карточкам работ.':'Здесь появятся результаты ДЗ и контрольных от учителя.'}</p></div><button type="button" class="secondary" data-work-refresh>Обновить</button></div>
    <p class="muted" data-work-count aria-live="polite">${works.filter(w=>w.status!=='published').length} на проверке</p>
    <div class="works-list" data-works-live>${workListMarkup(state.data,teacher,subjects,html)}</div>
    </section><section class="panel work-submit-panel"><h2>${teacher?'Загрузить решение ученика':'Отправить домашнюю работу'}</h2>
    <p class="muted">${teacher?'Выберите общую работу или добавьте отдельную.':'Выберите ДЗ, которое создал учитель, и прикрепите только фото своего решения.'}</p>
    <form data-action="works" class="work-upload">
      <label>${teacher?'Карточка работы':'Какая это работа?'}<select name="assessment_id" data-shared-assessment ${teacher?'':'required'}>${assessmentOptions(state.data,teacher,subjects,html,shared?.id)}</select></label>
      <div data-shared-preview>${sharedPreview(shared,html,subjects)}</div>
      ${teacher?`<label>Ученик${field('student_id',students,html)}</label><fieldset class="work-manual" data-work-manual ${shared?'hidden disabled':''}><label>Тип работы<select name="work_type"><option value="control">Контрольная</option><option value="homework">Домашняя работа</option></select></label><label>Название<input name="title" maxlength="100" placeholder="Например, раскрытие скобок" required></label>${taskFields(null,false)}</fieldset>`:'<input type="hidden" name="work_type" value="homework">'}
      <label class="photo-upload">Файл решения<input name="photo_file" type="file" accept="image/jpeg,image/png,image/webp" required><small>Одна страница · JPG, PNG или WebP · до 15 МБ. Без имён и личных данных.</small></label>
      <button data-submit-work ${!teacher&&!shared?'disabled':''}>${teacher?'Загрузить работу':'Отправить учителю'}</button><p class="feedback" aria-live="polite"></p>
    </form>
    ${!teacher&&!assessments.some(a=>!a.submitted_count)?'<p class="muted">Нет новых ДЗ для сдачи. Учитель создаст карточку, и она появится в списке.</p>':''}
</section></div>`;

  const row=state.work;
  const editable=teacher && row.status!=='published';
  const index=Math.max(0,Math.min(state.index,row.findings.length-1));
  const active=row.findings[index];
  const photo=row.catalog_id?'/assets/demo-works/'+encodeURIComponent(row.catalog_id)+'.jpg':row.example?'/assets/notebook-demo.svg':row.photo?'data:image/jpeg;base64,'+row.photo:'';
  const date=new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeZone:'Europe/Moscow'}).format(new Date(row.created_at||currentSchoolDate()));
  return `<section class="panel review-shell">
    <div class="work-toolbar"><button type="button" class="secondary" data-work-back>← Работы</button><strong>${html(row.title)} · ${typeLabel(row)}</strong><span class="work-status ${row.status}">${teacher&&row.status==='draft'?'Черновик':states[row.status]}</span></div>
    <div class="review-grid">
      <div class="review-paper">
      ${photo?`<div class="notebook"><img src="${photo}" alt="Фото письменной работы">
        <svg class="notebook-overlay" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        ${row.findings.map((item,i)=>item.box?`<rect class="${i===index?'selected':''}" x="${item.box[0]*1000}" y="${item.box[1]*1000}" width="${item.box[2]*1000}" height="${item.box[3]*1000}" rx="16" vector-effect="non-scaling-stroke"/>`:'').join('')}
        ${active?.box?`<text x="${active.box[0]*1000+12}" y="${Math.max(54,active.box[1]*1000-12)}">${index+1}</text>`:''}</svg>
        ${state.marking?'<div class="mark-layer" data-work-mark-layer role="region" aria-label="Протяните рамку вокруг ошибки"><span class="mark-rubberband" hidden></span></div>':''}
      </div>`:'<div class="paper-placeholder">Работа сохранена. Фото с комментариями появится после проверки учителем.</div>'}
      <div class="work-meta">${html(date)}${row.task?' · '+html(row.task):''}
        ${teacher&&row.criteria? `<details class="task-photo-preview"><summary>Критерии проверки</summary><p>${html(row.criteria)}</p></details>`: ''}
        ${row.task_photo? `<details class="task-photo-preview"><summary>Фото условий заданий</summary><img src="data:image/jpeg;base64,${row.task_photo}" alt="Фотография условий контрольной работы"></details>`:''}</div>
      </div>
      <div class="review-controls">${editable&&row.assessment_id&&!row.task&&!row.task_photo?'<p class="muted">Сначала добавьте условия в карточку общей работы (кнопка «Работы»).</p>':''}<h2>${editable?'Разбор работы':'Результат проверки'}</h2>
      ${row.model==='local-qwen'?'<div class="catalog-review-note"><strong>'+(editable?'Черновик ИИ':'Проверено учителем · помощник ИИ')+'</strong><small>'+(editable?'Проверьте замечания, сопоставьте их с фото и выберите отметку.':'Замечания и отметка подтверждены учителем.')+'</small></div>':row.model==='catalog'?'<div class="catalog-review-note"><strong>Проверка по ключу ответов</strong><small>'+(!teacher&&row.status!=='published'?'Ожидает подтверждения учителя.':editable?'Сверка с заранее проверенным ключом, без генерации ИИ. Подтвердите результат.':'Результат сверки с ключом.')+'</small></div>':row.model==='demo'?'<p class="muted">Результат проверки по ключу.</p>':row.model==='gigachat'?'<p class="muted">'+(editable?'Черновик GigaChat. Координаты стоит сверить с фото.':'Проверено учителем · помощник ИИ')+'</p>':''}
      ${row.findings.length?`<div class="finding-tabs">${row.findings.map((_,i)=>`<button type="button" class="secondary" aria-pressed="${i===index}" data-work-finding="${i}">${i+1}</button>`).join('')}</div>
        <div class="finding-panel"><strong>${html(active.skill||'Замечание')}${active.task?' · № '+html(active.task):''}</strong>
        ${editable?`${scope.subject_name==='Алгебра'?`<label>Навык для тренировки<select data-finding-skill><option value="">Не назначать тренировку</option>${reviewSkills.map(([id,title])=>`<option value="${id}" ${active.skill_id===id?'selected':''}>${title}</option>`).join('')}</select></label>`: ''}<label>Тип замечания<select data-finding-kind><option value="error" ${active.kind==='error'?'selected':''}>Учебная ошибка</option><option value="manual" ${active.kind!=='error'?'selected':''}>Нужна ручная проверка</option></select></label><label>Номер задания<input data-finding-task maxlength="20" value="${html(active.task||'')}" placeholder="Например, 3"></label><label>Тема ошибки<input data-finding-topic maxlength="100" value="${html(active.skill||'')}" placeholder="Например, дроби"></label><label class="finding-comment">Комментарий<textarea data-finding-comment rows="3" maxlength="700">${html(active.comment)}</textarea></label>
        <div class="finding-actions"><button type="button" class="secondary" data-work-mark>${state.marking?'Отменить выделение':'Выделить на фото'}</button>
        ${active.box?'<button type="button" class="secondary" data-work-clear>Убрать рамку</button>':''}
        <button type="button" class="secondary" data-work-remove>Удалить замечание</button></div>`:`<p>${html(active.comment)}</p>${!teacher&&row.status==='published'&&active.kind==='error'&&active.skill_id?`<button type="button" class="mock-primary" data-work-skill="${html(active.skill_id)}" data-source-work="${html(row.id)}">Работа над этой ошибкой</button>`: ''}`}</div>`
        :row.model==='gigachat'?'<div class="catalog-review-note"><strong>GigaChat завершил анализ, но не нашёл замечаний.</strong><small>Это не гарантирует, что ошибок нет. Сверьте каждое решение с условиями, повторите анализ или добавьте замечание вручную.</small></div>':'<p class="muted">Замечаний пока нет.</p>'}
      ${state.marking?'<p class="mark-hint" role="status">Зажмите мышь или приложите палец к одному углу ошибки и протяните рамку до противоположного угла.</p>':''}
      ${editable?`<div class="finding-actions review-primary-actions">
        ${row.key_available?'<button type="button" data-work-analyze>Сверить по ключу</button>':mode==='gigachat'&&!row.example?'<button type="button" data-work-analyze>Разобрать с GigaChat</button>':''}
        <button type="button" class="secondary" data-work-add ${row.findings.length>=12?'disabled':''}>Добавить замечание</button>
        </div>
      <p class="feedback review-live-status" data-work-status role="status" aria-live="polite"></p>

      <details class="ai-review-info"><summary>Как работает проверка</summary><p>ИИ предлагает замечания по распознанному тексту или изображению. Учитель сверяет их с работой, отмечает ошибки на фото и выставляет итоговую отметку. При необходимости можно проверить работу вручную.</p></details>
      <form data-work-publish class="work-publish">
        ${row.model==='gigachat'&&row.grade_advice?`<div class="grade-advice"><div class="grade-advice-heading"><span>РЕКОМЕНДАЦИЯ ПО РАЗБОРУ GIGACHAT</span>${row.grade_advice.value?'<strong>'+row.grade_advice.value+'</strong>':'<strong>—</strong>'}</div><p>${html(row.grade_advice.reason)}</p>${row.grade_advice.value?`<button type="button" class="secondary" data-use-suggested-grade="${row.grade_advice.value}">Использовать рекомендацию</button>`:''}${row.review_checks?.length?`<details class="grade-evidence"><summary>Посмотреть, что прочитал GigaChat</summary>${row.review_checks.map(c=>`<article><strong>№ ${html(c.task)} · ${c.status==='correct'?'Верно':c.status==='error'?'Есть ошибка':'Нужно проверить'}</strong><p>На фото: ${html(c.actual||'Не удалось прочитать')}</p><p>Ожидается: ${html(c.expected||'Не определено')}</p></article>`).join('')}</details>`:''}<small>Окончательная отметка — решение учителя.</small></div>`:''}
        <label>Итоговая отметка<select name="value" required><option value="">Выбрать</option>${[5,4,3,2,1].map(n=>`<option value="${n}" ${row.model!=='gigachat'&&row.suggested_value===n?'selected':''}>${n}</option>`).join('')}</select></label>
        <label class="work-confirm"><input type="checkbox" name="confirm" required>Я сверил(а) решения, замечания и итоговую отметку</label>
        <button>Опубликовать</button><p class="feedback" aria-live="polite"></p>
      </form>`:row.status==='published'?`<p class="work-value">Отметка <strong>${row.value}</strong></p>${teacher&&row.recommendations?.length?`<section class="work-recommendations"><h3>Следующий шаг · индивидуальная практика</h3><p class="muted">Рекомендации по подтверждённым ошибкам в последних работах ученика. GigaChat составит вопросы; решение о назначении остаётся за учителем.</p>${row.recommendations.map((r,i)=>`<article><strong>${html(r.topic)}</strong><small>${r.repeated} из ${r.reviewed} проверенных работ с этой ошибкой · ${r.difficulty==='basic'?'Базовый':'Средний'} уровень</small><button type="button" class="secondary" data-work-recommend="${i}" ${r.assigned?'disabled':''}>${r.completed?'Исправлено':r.assigned?'Тест уже назначен':'Подготовить тест с GigaChat'}</button></article>`).join('')}</section>`:''}`:'<p class="muted">Учитель ещё проверяет работу.</p>'}
      </div>
    </div></section>`;
}

export async function encodeNotebook(file) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>15000000) {
    throw new Error('Выберите JPG, PNG или WebP до 15 МБ.');
  }
  let image;
  try { image=await createImageBitmap(file); } catch { throw new Error('Не удалось прочитать изображение.'); }
  try {
    if(file.type==='image/jpeg'&&file.size===67687&&Math.max(image.width,image.height)<=2000){
      const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join('');
      if(digest==='e1ae297973f0c230cf0cc1013744264ebe4b1c6ab853707d614189df9add4d72'){
      const original=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не удалось прочитать фото.'));reader.readAsDataURL(file);});
      if(original.length<=350000&&/^data:image\/jpeg;base64,\/9j\//.test(original))return original;
      }
    }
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
