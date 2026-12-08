import { currentSchoolDate } from './gradebook-ui.js';

const reviewSkills=[['minus','Минус перед скобками'],['transfer','Знаки при переносе'],['like','Приведение подобных слагаемых'],['linear','Решение линейного уравнения']];
const states = {submitted:'На проверке',draft:'Черновик',published:'Опубликовано'};
const field = (name,options,html) => `<select name="${name}" required><option value="">Выбрать</option>${options.map(row=>`<option value="${row.id}">${html(row.name)}</option>`).join('')}</select>`;

export function worksPanel(state, scope, subjects, html) {
  if (!state.data) return '<section class="panel">Загружаем работы…</section>';
  const {works,students,mode} = state.data;
  const teacher = scope.role === 'teacher';
  if (!state.work) return `<div class="works-layout"><section class="panel">
    <h2>${teacher?'Работы на проверку':'Отправленные работы'}</h2>
    <div class="works-list">${works.map(row=>`<button type="button" class="secondary work-row" data-work-id="${row.id}">
      <span><strong>${html(row.title)}</strong><small>${teacher?html(row.name||'Ученик')+' · ':''}${html(subjects.find(item=>item.id===row.subject_id)?.name||'')}</small></span>
      <span class="work-status ${row.status}">${states[row.status]}</span></button>`).join('') || '<p class="muted">Здесь появятся загруженные работы.</p>'}</div>
    </section><section class="panel"><h2>${teacher?'Загрузить работу ученика':'Сдать работу'}</h2>
    <form data-action="works" class="work-upload">
      <label>${teacher?'Ученик':'Предмет'}${teacher?field('student_id',students,html):field('subject_id',subjects,html)}</label>
      <label>Название<input name="title" maxlength="100" placeholder="Например, раскрытие скобок" required></label>
      <label>Условие и критерии<textarea name="task" maxlength="1200" rows="3" required placeholder="Условие с доски или из учебника"></textarea></label>
      <label class="photo-upload">Фото одной страницы (в демо — без имён и личных данных)<input name="photo_file" type="file" accept="image/jpeg,image/png,image/webp" required></label>
      <button>Загрузить работу</button><p class="feedback" aria-live="polite"></p>
    </form>
    ${teacher&&mode!=='manual'&&students.length?`<form data-action="works" class="sample-work"><input type="hidden" name="student_id" value="${students[0].id}"><button type="submit" class="secondary" name="example" value="true">Открыть демо-работу</button><p class="feedback" aria-live="polite"></p></form>`:''}</section></div>`;

  const row=state.work;
  const editable=teacher && row.status!=='published';
  const index=Math.max(0,Math.min(state.index,row.findings.length-1));
  const active=row.findings[index];
  const photo=row.example?'/assets/notebook-demo.svg':row.photo?'data:image/jpeg;base64,'+row.photo:'';
  const date=new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeZone:'Europe/Moscow'}).format(new Date(row.created_at||currentSchoolDate()));
  return `<section class="panel review-shell">
    <div class="work-toolbar"><button type="button" class="secondary" data-work-back>← Работы</button><strong>${html(row.title)}</strong><span class="work-status ${row.status}">${states[row.status]}</span></div>
    <div class="review-grid">
      <div class="review-paper">
      ${photo?`<div class="notebook"><img src="${photo}" alt="Фото письменной работы">
        <svg class="notebook-overlay" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        ${row.findings.map((item,i)=>item.box?`<rect class="${i===index?'selected':''}" x="${item.box[0]*1000}" y="${item.box[1]*1000}" width="${item.box[2]*1000}" height="${item.box[3]*1000}" rx="16" vector-effect="non-scaling-stroke"/>`:'').join('')}
        ${active?.box?`<text x="${active.box[0]*1000+12}" y="${Math.max(54,active.box[1]*1000-12)}">${index+1}</text>`:''}</svg>
        ${state.marking?'<button class="mark-layer" data-work-mark-layer type="button" aria-label="Область разметки"></button>':''}
      </div>`:'<div class="paper-placeholder">Фото и комментарии появятся после публикации учителем.</div>'}
      <div class="work-meta">${html(date)} · ${html(row.task)}</div>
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
