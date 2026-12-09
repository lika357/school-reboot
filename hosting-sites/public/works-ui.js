import { currentSchoolDate } from './gradebook-ui.js';

const linearDemoTask="1. Реши уравнение: x + 7 = 12.\n2. Реши уравнение: 3x + 4 = 19.\n3. Реши уравнение: 2(x − 3) = 10.\n4. Реши уравнение: −(x − 4) = 9.";
const linearDemoCriteria="Каждое полностью верное решение — 1 балл. 4 балла — 5; 3 — 4; 2 — 3; 0–1 — 2. Учитывать эквивалентные преобразования. Правильные корни: №1 x=5; №2 x=5; №3 x=8; №4 x=−5.";
const isLinearDemo=a=>a?.task?.trim()===linearDemoTask&&!a.task_photo&&(!a.criteria||a.criteria===linearDemoCriteria);
const canUseLinear=(a,subjects,teacherAlgebra=false)=>a?subjects.find(s=>s.id===a.subject_id)?.name==='Алгебра'&&isLinearDemo(a):teacherAlgebra;
const safeText=str=>String(str??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reviewSkills=[['minus','Минус перед скобками'],['transfer','Знаки при переносе'],['like','Приведение подобных слагаемых'],['linear','Решение линейного уравнения']];
const states = {submitted:'На проверке',draft:'Черновик проверки',published:'Проверено',returned:'На доработке'};
const typeLabel = row => ({homework:'Домашняя работа',control:'Контрольная'}[row.work_type]||'Работа');
const workRow=(row,teacher,subjects,html)=>`<button type="button" class="secondary work-row" data-work-id="${row.id}">
    <span><strong>${html(teacher&&row.assessment_id?(row.name||'Ученик'):row.title)}</strong><small>${teacher&&!row.assessment_id?html(row.name||'Ученик')+' · ':''}${html(subjects.find(item=>item.id===row.subject_id)?.name||'')}</small><small><b class="work-type ${row.work_type==='control'?'control':'homework'}">${typeLabel(row)}</b>${teacher&&row.source_role==='student'?' · От ученика':''}</small></span>
    <span class="work-status ${row.status}">${teacher&&row.status==='draft'?'Черновик':states[row.status]}${row.status==='published'&&row.value?' · '+row.value:''}</span></button>`;
export function workListMarkup(data,teacher,subjects,html,view='submitted',assessmentId=null){
  const works=data.works||[];
  if(!teacher)return works.map(w=>workRow(w,false,subjects,html)).join('')||'<p class="muted">Здесь появятся загруженные работы.</p>';
  const selected=works.filter(w=>w.status===view&&(assessmentId===null||String(w.assessment_id||'single')===String(assessmentId)));
  const groups=new Map();
  for(const w of selected){const key=w.assessment_id||'single';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(w);}
  return [...groups].map(([id,rows])=>`<details class="work-group work-folder" ${groups.size===1?'open':''}><summary><span><strong>${id==='single'?'Отдельные работы':html(rows[0].title)}</strong><small>${rows.length} работ</small></span><i>⌄</i></summary><div class="work-folder-body">${rows.map(w=>workRow(w,true,subjects,html)).join('')}</div></details>`).join('')||`<div class="teacher-empty"><strong>${view==='submitted'?'Все новые работы разобраны':view==='draft'?'Нет черновиков':view==='returned'?'Никто не ожидает доработки':'Нет проверенных работ'}</strong><p>Здесь появятся работы с выбранным статусом.</p></div>`;
}
export function assessmentOptions(data,teacher,subjects,html,selected){
 const rows=(data.assessments||[]).filter(a=>!a.closed_at&&(teacher||a.work_type==='homework'||a.student_upload===true));
 return `<option value="">${teacher?'Отдельная работа':'Выберите работу из списка'}</option>`+rows.map(a=>`<option value="${a.id}" ${String(a.id)===String(selected)?'selected':''} ${!teacher&&a.submitted_count?'disabled':''}>${html(subjects.find(s=>s.id===a.subject_id)?.name||'')} · ${html(a.title)}${teacher?' · '+typeLabel(a)+' · '+a.submitted_count+'/'+a.student_count+' сдано':a.submission_status==='returned'?' · на доработке':a.submission_status?' · '+(states[a.submission_status]||'сдано'):' · не сдано'}</option>`).join('');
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
  const student=form.querySelector('select[name=student_id]');
  const statuses=Array.isArray(assessment?.submission_status)?assessment.submission_status:[];
  if(student)for(const opt of student.options){if(!opt.value)continue;const status=statuses.find(w=>String(w.student_id)===opt.value)?.status;opt.dataset.baseLabel||=opt.textContent;opt.textContent=opt.dataset.baseLabel+(status?' · '+(states[status]||status):'');opt.disabled=Boolean(status&&status!=='returned');}
  if(student?.selectedOptions[0]?.disabled)student.value='';
  if(submit&&form.querySelector('[data-shared-assessment]')?.required)submit.disabled=!assessment||Boolean(assessment.submitted_count);
  const reason=form.querySelector('[data-shared-preview]');if(reason&&assessment?.submission_status==='returned')reason.insertAdjacentHTML('beforeend','<small>Работа возвращена. Можно отправить исправление.</small>');
  const samples=form.querySelector('[data-linear-examples]');if(samples){samples.hidden=!canUseLinear(assessment,subjects,samples.dataset.teacherAlgebra==='true');const select=samples.querySelector('select');select.disabled=samples.hidden;select.value='';form.querySelector('[name=photo_file]').required=true;const img=samples.querySelector('img');if(img){img.hidden=true;img.removeAttribute('src');}}
}
function sharedCard(a,subjects,html,students=[]){
 const pending=a.submitted_count-a.published_count;
 return `<article class="shared-card teacher-assessment"><header><span class="work-type ${a.work_type}">${typeLabel(a)}</span><span class="work-status ${a.closed_at?'published':'submitted'}">${a.closed_at?'В архиве':a.has_conditions?'Открыта':'Без условий'}</span></header>
 <h3>${html(a.title)}</h3><div class="assessment-progress"><span>Сдано <b>${a.submitted_count}/${a.student_count}</b></span><span>Проверено <b>${a.published_count}</b></span>${a.returned_count?`<span>На доработке <b>${a.returned_count}</b></span>`:''}</div><progress max="${Math.max(1,a.student_count)}" value="${a.submitted_count}"></progress>
 <details class="assessment-roster"><summary>Статусы учеников</summary>${students.map(p=>{const state=(a.submission_status||[]).find(w=>w.student_id===p.id)?.status;return `<div class="assessment-student"><span>${html(p.name)}</span><small class="work-status ${state||'empty'}">${state?states[state]:'Не сдано'}</small></div>`;}).join('')}</details><div class="assessment-actions"><button type="button" class="secondary" data-assessment-open="${a.id}" data-assessment-status="${pending?((a.submission_status||[]).some(w=>w.status==='submitted')?'submitted':'draft'):'published'}">Работы · ${a.submitted_count}</button>${!a.closed_at?`<button type="button" class="secondary" data-assessment-pick="${a.id}">Загрузить решение</button>`:''}</div>
 ${!a.closed_at&&!a.published_count?`<details class="assessment-edit"><summary>Изменить условия</summary><form data-action="assessment-update" class="work-upload"><input type="hidden" name="assessment_id" value="${a.id}">${taskFields(a,false)}<label>Критерии проверки<textarea name="criteria" maxlength="1600" rows="2">${html(a.criteria||'')}</textarea></label><button>Сохранить</button><p class="feedback" aria-live="polite"></p></form></details>`:''}
 <button type="button" class="secondary teacher-subtle" data-assessment-close="${a.id}" data-closed="${Boolean(a.closed_at)}">${a.closed_at?'Вернуть в активные':'Закрыть и архивировать'}</button></article>`;
}
export function assessmentCards(data,subjects,html,archived=false){return (data.assessments||[]).filter(a=>Boolean(a.closed_at)===archived).map(a=>sharedCard(a,subjects,html,data.students||[])).join('')||'<div class="teacher-empty"><strong>Пока нет карточек</strong><p>Карточки объединяют условия и работы учеников.</p></div>';}
export function teacherDestinations(roles,scope){
 return (roles||[scope]).filter(r=>r.role==='teacher'&&r.class_id&&r.subject_id);
}
export function destinationSubjects(roles,classId,html,selected){
 return roles.filter(r=>String(r.class_id)===String(classId)).map(r=>`<option value="${r.id}" ${String(r.id)===String(selected)?'selected':''}>${html(r.subject_name||'Предмет')}</option>`).join('');
}
function destinationFields(roles,scope,html){
 const destinations=teacherDestinations(roles,scope);
 const classes=[...new Map(destinations.map(r=>[r.class_id,r.class_name])).entries()];
 return `<fieldset class="work-destination"><legend>Кому отправить работу</legend><div class="work-destination-fields"><label>Класс<select name="destination_class" data-destination-class required>${classes.map(([id,name])=>`<option value="${id}" ${id===scope.class_id?'selected':''}>${html(name||'Класс')}</option>`).join('')}</select></label><label>Предмет<select name="destination_scope" data-destination-scope required>${destinationSubjects(destinations,scope.class_id,html,scope.id)}</select></label></div><div data-multi-targets><p class="muted">Дополнительно отправить этим классам по тому же предмету:</p>${destinations.filter(r=>r.subject_id===scope.subject_id&&r.class_id!==scope.class_id).map(r=>`<label class="work-confirm"><input type="checkbox" name="extra_scope" value="${r.id}">${html(r.class_name)} · ${html(r.subject_name)}</label>`).join('')}</div></fieldset>`;
}
export function worksPanel(state, scope, subjects, html, roles=[scope]) {
  if (!state.data) return '<section class="panel">Загружаем работы…</section>';
  const {works,students,mode,assessments=[]} = state.data;
  const teacher = scope.role === 'teacher';
  const shared=assessments.find(a=>!a.closed_at&&String(a.id)===String(state.assessmentId)&&(teacher||!a.submitted_count));
  if(!state.work){
    const upload=`<section class="panel work-submit-panel teacher-upload"><h2>${teacher?'Загрузить решение ученика':'Отправить решение'}</h2>
    <p class="muted">${teacher?'Выберите общую работу или добавьте отдельную.':'Выберите работу от учителя и прикрепите фото своего решения.'}</p>
    <form data-action="works" class="work-upload">
      <label>${teacher?'Карточка работы':'Какая это работа?'}<select name="assessment_id" data-shared-assessment ${teacher?'':'required'}>${assessmentOptions(state.data,teacher,subjects,html,shared?.id)}</select></label>
      <div data-shared-preview>${sharedPreview(shared,html,subjects)}</div>
      ${teacher?`<label>Ученик${field('student_id',students,html)}</label><fieldset class="work-manual" data-work-manual ${shared?'hidden disabled':''}><label>Тип работы<select name="work_type"><option value="control">Контрольная</option><option value="homework">Домашняя работа</option></select></label><label>Название<input name="title" maxlength="100" placeholder="Например, раскрытие скобок" required></label>${taskFields(null,false)}</fieldset>`:''}
      <fieldset data-linear-examples data-teacher-algebra="${teacher&&scope.subject_name==='Алгебра'}" ${canUseLinear(shared,subjects,teacher&&scope.subject_name==='Алгебра')?'':'hidden'}><legend>Банк готовых работ · без GigaChat</legend><label>Готовое фото<select name="linear_example" ${canUseLinear(shared,subjects,teacher&&scope.subject_name==='Алгебра')?'':'disabled'}><option value="">Загрузить своё фото</option><option value="linear_no_errors">Образец 1 · без ошибок</option><option value="linear_one_error">Образец 2 · одна ошибка</option><option value="linear_many_errors">Образец 3 · несколько ошибок</option></select></label><img data-linear-preview alt="Предпросмотр готового решения" hidden style="max-width:240px;width:100%;margin:12px auto;border-radius:8px"><small>Три вымышленных решения одного варианта. Проверка по ключу доступна без интернета и ИИ. Для отдельной работы условия заполняются автоматически.</small></fieldset><label class="photo-upload">Файл решения<input name="photo_file" type="file" accept="image/jpeg,image/png,image/webp" required><small>Одна страница · JPG, PNG или WebP · до 15 МБ. Без имён и личных данных.</small></label>
      <button data-submit-work ${!teacher&&!shared?'disabled':''}>${teacher?'Загрузить работу':'Отправить учителю'}</button><p class="feedback" aria-live="polite"></p>
    </form>
    ${!teacher&&!assessments.some(a=>!a.closed_at&&!a.submitted_count)?'<p class="muted">Нет новых работ для сдачи. Учитель создаст карточку, и она появится в списке.</p>':''}
</section>`;
    if(!teacher)return `<div class="works-layout student-works">${upload}<section class="panel works-queue"><div class="work-queue-head"><h2>Мои работы</h2><button class="secondary" data-work-refresh>Обновить</button></div><div class="works-list" data-works-live>${workListMarkup(state.data,false,subjects,html)}</div></section></div>`;
    const view=state.view||'cards', queue=state.queue||'submitted', archived=state.archived||false;
    const tabs=[['cards','Карточки',assessments.filter(a=>!a.closed_at).length],['queue','Проверка',works.filter(w=>w.status!=='published').length],['upload','Загрузить']];
    const nav=`<div class="teacher-segments" aria-label="Разделы работ">${tabs.map(([id,label,n])=>`<button type="button" class="${view===id?'active':'secondary'}" data-work-view="${id}" aria-pressed="${view===id}">${label}${n===undefined?'':` <b>${n}</b>`}</button>`).join('')}</div>`;
    const create=`<section class="panel teacher-create-card"><div class="teacher-section-heading"><div><p class="pupil-kicker">НОВАЯ РАБОТА</p><h2>Создать карточку</h2><p class="muted">Условия задаются один раз. Можно отправить работу нескольким классам.</p></div><button type="button" class="secondary" data-work-view="cards">← Назад</button></div><form data-action="assessment" class="work-upload">${destinationFields(roles,scope,html)}<div class="teacher-form-pair"><label>Тип работы<select name="work_type"><option value="homework">Домашняя работа</option><option value="control">Контрольная</option></select></label><label>Название работы<input name="title" maxlength="100" required placeholder="ДЗ № 12 · Уравнения"></label></div><label class="work-confirm" data-control-online><input type="checkbox" name="student_upload" checked> Ученики сами загружают решения (для контрольной можно отключить)</label><button type="button" class="secondary" data-linear-fill data-task="${safeText(linearDemoTask)}" data-criteria="${safeText(linearDemoCriteria)}" ${scope.subject_name==='Алгебра'?'':'hidden'}>Взять готовую работу: линейные уравнения</button>${taskFields()}<label>Критерии и ключ ответов (только учителю)<textarea name="criteria" maxlength="1600" rows="3" placeholder="Например, 5 минус число ошибок"></textarea></label><button>Отправить выбранным классам</button><p class="feedback" aria-live="polite"></p></form></section>`;
    const cards=`<section class="panel shared-works-panel teacher-cards"><div class="teacher-section-heading"><div><p class="pupil-kicker">КАРТОЧКИ РАБОТ</p><h2>${html(scope.class_name||'Класс')} · ${html(scope.subject_name||'Предмет')}</h2></div><button data-work-view="create">＋ Новая карточка</button></div><div class="teacher-segments compact"><button class="${!archived?'active':'secondary'}" data-work-archive="active">Активные · ${assessments.filter(a=>!a.closed_at).length}</button><button class="${archived?'active':'secondary'}" data-work-archive="archived">Архив · ${assessments.filter(a=>a.closed_at).length}</button></div><p class="feedback" data-assessment-feedback aria-live="polite"></p><div class="shared-assessment-list teacher-card-grid" data-assessment-cards>${assessmentCards(state.data,subjects,html,archived)}</div></section>`;
    const qtabs=[['submitted','Новые'],['draft','Черновики'],['returned','На доработке'],['published','Проверенные']];
    const qcard=assessments.find(a=>String(a.id)===String(state.queueAssessment));
    const queuePanel=`<section class="panel works-queue teacher-queue"><div class="teacher-section-heading"><div><p class="pupil-kicker">ПРОВЕРКА РЕШЕНИЙ</p><h2>${qcard?html(qcard.title):'Работы учеников'}</h2></div><button class="secondary" data-work-refresh>Обновить</button></div>${qcard?'<button class="secondary" data-queue-clear>← Все карточки</button>':''}<div class="teacher-segments" aria-label="Статус проверки">${qtabs.map(([id,label])=>`<button class="${queue===id?'active':'secondary'}" data-work-queue="${id}" aria-pressed="${queue===id}">${label} <b>${works.filter(w=>w.status===id&&(!qcard||w.assessment_id===qcard.id)).length}</b></button>`).join('')}</div><div class="works-list" data-works-live>${workListMarkup(state.data,true,subjects,html,queue,qcard?.id||null)}</div></section>`;
    return `<div class="teacher-work-space">${nav}${view==='create'?create:view==='upload'?upload:view==='queue'?queuePanel:cards}</div>`;
  }

  const row=state.work;
  const editable=teacher && ['submitted','draft'].includes(row.status);
  const index=Math.max(0,Math.min(state.index,row.findings.length-1));
  const active=row.findings[index];
  const photo=row.catalog_id?'/assets/'+(row.catalog_id.startsWith('linear_')?'linear-demo/':'demo-works/')+encodeURIComponent(row.catalog_id)+'.jpg':row.example?'/assets/notebook-demo.svg':row.photo?'data:image/jpeg;base64,'+row.photo:'';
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
      ${teacher&&row.versions?.length?`<details class="task-photo-preview"><summary>Предыдущие версии (${row.versions.length})</summary>${row.versions.map(v=>`<article><p>${html(v.created_at||'')} · ${html(v.return_reason||'Возвращено')}</p>${v.photo?`<img src="data:image/jpeg;base64,${v.photo}" alt="Предыдущая версия решения">`:v.catalog_id?`<img src="/assets/${v.catalog_id.startsWith('linear_')?'linear-demo/':'demo-works/'}${encodeURIComponent(v.catalog_id)}.jpg" alt="Предыдущий учебный образец">`:''}</article>`).join('')}</details>`:''}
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
        :row.model==='gigachat'?'<div class="catalog-review-note"><strong>GigaChat завершил анализ, но не нашёл замечаний.</strong><small>Это не гарантирует, что ошибок нет. Сверьте каждое решение с условиями, повторите анализ или добавьте замечание вручную.</small></div>':row.model==='catalog'?'<div class="catalog-review-note"><strong>По результатам текущей сверки замечаний нет.</strong><small>Учитель подтверждает итоговую отметку.</small></div>':'<p class="muted">Замечаний пока нет.</p>'}
      ${state.marking?'<p class="mark-hint" role="status">Зажмите мышь или приложите палец к одному углу ошибки и протяните рамку до противоположного угла.</p>':''}
      ${row.status==='returned'?`<div class="return-notice"><strong>На доработке</strong><p>${html(row.return_reason||'Исправьте решение')}</p>${!teacher?`<button type="button" data-assessment-pick="${row.assessment_id}">Загрузить исправление</button>`:''}</div>`:''}
      ${editable?`<div class="finding-actions review-primary-actions">
        ${row.assessment_id?'<button type="button" class="secondary" data-return-work>Вернуть на доработку</button>':''}
        ${row.key_available?'<button type="button" data-work-analyze>Сверить по ключу</button>':''}${mode==='gigachat'&&!row.example?'<button type="button" class="secondary" data-work-analyze data-review-mode="gigachat">Разобрать с GigaChat</button>':''}
        <button type="button" class="secondary" data-work-add ${row.findings.length>=12?'disabled':''}>Добавить замечание</button>
        </div>
      <p class="feedback review-live-status" data-work-status role="status" aria-live="polite"></p>

      <details class="ai-review-info"><summary>Как работает проверка</summary><p>ИИ предлагает замечания по распознанному тексту или изображению. Учитель сверяет их с работой, отмечает ошибки на фото и выставляет итоговую отметку. При необходимости можно проверить работу вручную.</p></details>
      <form data-work-publish class="work-publish">
        ${row.model==='gigachat'&&row.grade_advice?`<div class="grade-advice"><div class="grade-advice-heading"><span>РЕКОМЕНДАЦИЯ ПО РАЗБОРУ GIGACHAT</span>${row.grade_advice.value?'<strong>'+row.grade_advice.value+'</strong>':'<strong>—</strong>'}</div><p>${html(row.grade_advice.reason)}</p>${row.grade_advice.value?`<button type="button" class="secondary" data-use-suggested-grade="${row.grade_advice.value}">Использовать рекомендацию</button>`:''}${row.review_checks?.length?`<details class="grade-evidence" open><summary>Ответ ученика и верный ответ</summary>${row.review_checks.map(c=>`<article><strong>№ ${html(c.task)} · ${c.status==='correct'?'Верно':c.status==='error'?'Есть ошибка':'Нужно проверить'}</strong><p>На фото: ${html(c.actual||'Не удалось прочитать')}</p><p>Ожидается: ${html(c.expected||'Не определено')}</p></article>`).join('')}</details>`:''}<small>Окончательная отметка — решение учителя.</small></div>`:''}
        <label>Итоговая отметка<select name="value" required><option value="">Выбрать</option>${[5,4,3,2,1].map(n=>`<option value="${n}" ${row.model!=='gigachat'&&row.suggested_value===n?'selected':''}>${n}</option>`).join('')}</select></label>
        <label class="work-confirm"><input type="checkbox" name="confirm" required>Я сверил(а) решения, замечания и итоговую отметку</label>
        <button>Опубликовать</button><p class="feedback" aria-live="polite"></p>
      </form>`:row.status==='published'?`<p class="work-value">Отметка <strong>${row.value}</strong></p>${teacher&&row.recommendations?.length?`<section class="work-recommendations"><h3>Следующий шаг · индивидуальная практика</h3><p class="muted">Рекомендации по подтверждённым ошибкам в последних работах ученика. Сложность и число вопросов рассчитаны по повторяемости ошибок и предыдущим тестам по теме. GigaChat подготовит черновик, который можно изменить перед отправкой.</p>${row.recommendations.map((r,i)=>`<article><strong>${html(r.topic)}</strong><small>${html(r.reason||'')} · ${r.count||5} вопросов</small> ${!r.assigned?`<div class="teacher-form-pair"><label>Вопросов<select data-recommend-count>${Array.from({length:10},(_,i)=>i+1).map(n=>`<option ${n===(r.count||5)?'selected':''}>${n}</option>`).join('')}</select></label><label>Сложность<select data-recommend-level><option value="basic" ${r.difficulty==='basic'?'selected':''}>Базовая</option><option value="medium" ${r.difficulty==='medium'?'selected':''}>Средняя</option><option value="advanced" ${r.difficulty==='advanced'?'selected':''}>Повышенная</option></select></label></div>`:''}<button type="button" class="secondary" data-work-recommend="${i}" ${r.assigned?'disabled':''}>${r.completed?'Исправлено':r.assigned?'Тест уже назначен':'Просмотреть и отправить тест'}</button></article>`).join('')}</section>`:''}`:'<p class="muted">Учитель ещё проверяет работу.</p>'}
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
