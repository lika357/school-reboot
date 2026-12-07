const formatAverage = new Intl.NumberFormat('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1});
const formatDate = new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeZone:'UTC'});
const formatMonth = new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});
function gradeTone(value) {
  const rounded = Math.round(value * 10) / 10;
  return rounded >= 4.5 ? 'excellent' : rounded >= 3.5 ? 'good' : rounded >= 2.5 ? 'notice' : 'low';
}
const badge = (value) => `<span class="grade-badge grade-${gradeTone(value)}">${value}</span>`;
const average = (grades) => grades.length ? grades.reduce((sum,row)=>sum+row.value,0)/grades.length : null;
const dateLabel = (date) => formatDate.format(new Date(date));

export function currentSchoolDate() {
  const values = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'})
    .formatToParts(new Date());
  const parts = Object.fromEntries(values.map(({type,value})=>[type,value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}

function headingCard(title,description) {
  return `<div class="journal-head"><div><h2>${title}</h2><p class="muted">${description}</p></div></div>`;
}

export function periodSelect(grades,period,html) {
  const months = [...new Set(grades.map(item=>item.date.slice(0,7)))].sort().reverse();
  return `<label class="period-control">Период<select id="grade-period"><option value="">Все даты</option>
    ${months.map(month=>`<option value="${html(month)}" ${month===period?'selected':''}>${html(formatMonth.format(new Date(month+'-01')))}</option>`).join('')}</select></label>`;
}

function formForGrade(students,edit,html) {
  return `<section class="panel grade-entry"><h2>${edit?'Изменить отметку':'Выставить отметку'}</h2>
  ${students.length ? `<form data-action="grades" class="grade-entry-form">
    ${edit?`<input type="hidden" name="grade_id" value="${edit.id}"><input type="hidden" name="student_id" value="${edit.student_id}">`:''}
    <label>Ученик${edit?`<input value="${html(students.find(row=>row.id===edit.student_id)?.name)}" readonly>`:
      `<select name="student_id" required><option value="">Выбрать ученика</option>${students.map(row=>`<option value="${row.id}">${html(row.name)}</option>`).join('')}</select>`}</label>
    <label>Работа<input name="title" maxlength="100" required placeholder="Например, самостоятельная" value="${html(edit?.title)}"></label>
    <label>Дата<input name="date" type="date" required value="${html(edit?.date || currentSchoolDate())}"></label>
    <label>Оценка<select name="value" required><option value="">Выбрать</option>${[5,4,3,2,1].map(value=>`<option value="${value}" ${value===edit?.value?'selected':''}>${value}</option>`).join('')}</select></label>
    <div class="grade-form-actions"><button>${edit?'Сохранить изменения':'Опубликовать оценку'}</button>
    ${edit?'<button type="button" class="secondary" data-grade-cancel>Отмена</button>':''}</div>
    <p class="feedback" aria-live="polite"></p>
  </form>`:'<p class="muted">В классе пока нет учеников.</p>'}
  </section>`;
}

function gradeRows(grades,students,subjects,edit,html) {
  const studentNames=new Map(students.map(row=>[row.id,row.name]));
  const subjectNames=new Map(subjects.map(row=>[row.id,row.name]));
  return `<div class="scroll"><table class="grades-table"><thead><tr><th>Дата</th><th>Ученик</th><th>Предмет</th><th>Работа</th><th>Оценка</th>
    ${edit?'<th><span class="access-field-label">Действия</span></th>':''}</tr></thead><tbody>
    ${grades.map(row=>`<tr><td>${dateLabel(row.date)}</td><td>${html(studentNames.get(row.student_id)||'Ученик')}</td><td>${html(subjectNames.get(row.subject_id)||'Предмет')}</td><td>${html(row.title)}</td><td>${badge(row.value)}</td>
    ${edit?`<td>${row.editable?`<button class="secondary grade-edit" type="button" data-edit-grade="${row.id}" aria-label="Изменить отметку за ${html(row.title)}">Изменить</button>`:''}</td>`:''}</tr>`).join('') || `<tr><td colspan="${edit?6:5}">За этот период оценок нет.</td></tr>`}
    </tbody></table></div>`;
}

function schoolMatrix(classes,subjects,grades,html) {
  const pairs=new Map();
  for(const grade of grades){
    const key=grade.class_id+':'+grade.subject_id;
    const items=pairs.get(key)||[];
    items.push(grade);
    pairs.set(key,items);
  }
  if(!classes.length||!subjects.length) return '<p class="muted">Добавьте классы и предметы, чтобы заполнить журнал.</p>';
  return `<div class="scroll"><table class="school-matrix"><thead><tr><th scope="col">Класс</th>
    ${subjects.map(item=>`<th scope="col">${html(item.name)}</th>`).join('')}</tr></thead><tbody>
    ${classes.map(group=>`<tr><th scope="row">${html(group.name)}</th>
    ${subjects.map(subject=>{
      const list=pairs.get(group.id+':'+subject.id)||[];
      const mean=average(list);
      const label=mean===null?'Оценок нет':'Средний балл '+formatAverage.format(mean)+' · '+list.length+' оценок';
      return `<td><button class="matrix-cell grade-${mean===null?'empty':gradeTone(mean)}" type="button" data-grade-pair="${group.id}:${subject.id}" aria-label="${html(group.name+' · '+subject.name+' · '+label)}">
        <strong>${mean===null?'—':formatAverage.format(mean)}</strong>${mean===null?'':'<span>'+list.length+' оц.</span>'}
      </button></td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="matrix-legend"><span><i class="grade-excellent"></i>4,5–5,0</span><span><i class="grade-good"></i>3,5–4,4</span><span><i class="grade-notice"></i>2,5–3,4</span><span><i class="grade-low"></i>Ниже 2,5</span></p>`;
}

export function gradebookPanel(data,scope,{period,pair,editing},html) {
  if (!data) return '<section class="panel"><p>Загружаем оценки…</p></section>';
  const {classes,subjects,students}=data;
  const grades=data.grades.filter(row=>!period||row.date.startsWith(period));
  if(['director','deputy','homeroom'].includes(scope.role)){
    const selectedClass=classes.find(row=>row.id===pair?.[0]);
    const selectedSubject=subjects.find(row=>row.id===pair?.[1]);
    if(selectedClass&&selectedSubject){
      const selected=grades.filter(row=>row.class_id===selectedClass.id&&row.subject_id===selectedSubject.id);
      const mean=average(selected);
      return `<section class="panel journal-panel"><button type="button" class="secondary return-matrix" data-grade-back>К таблице</button>
        ${headingCard(html(selectedClass.name+' · '+selectedSubject.name),mean===null?'За этот период оценок нет.':'Средний балл '+formatAverage.format(mean)+' · оценок: '+selected.length)}
        ${gradeRows(selected,students,subjects,false,html)}</section>`;
    }
    return `<section class="panel journal-panel">${headingCard(scope.role==='homeroom'?'Оценки класса':'Оценки по школе','Средний балл по опубликованным отметкам. Нажмите на ячейку, чтобы открыть журнал.')}
      ${schoolMatrix(classes,subjects,grades,html)}</section>`;
  }
  if(scope.role==='teacher'){
    const edit=data.grades.find(row=>row.id===editing&&row.editable);
    return `<section class="panel journal-panel">${headingCard(html((scope.class_name||'Класс')+' · '+(scope.subject_name||'Предмет')),'Опубликованные отметки по вашему предмету.')}
      ${gradeRows(grades,students,subjects,true,html)}</section>${formForGrade(students,edit,html)}`;
  }
  const groups=subjects.map(subject=>({...subject,marks:grades.filter(row=>row.subject_id===subject.id)})).filter(group=>group.marks.length);
  return `<div class="student-marks">${groups.map(group=>`<section class="panel mark-card">
    <div class="mark-card-title"><h2>${html(group.name)}</h2><span class="pill">Средний ${formatAverage.format(average(group.marks))}</span></div>
    <ul>${group.marks.map(row=>`<li><div><strong>${html(row.title)}</strong><small>${dateLabel(row.date)}</small></div>${badge(row.value)}</li>`).join('')}</ul></section>`).join('') || '<section class="panel">За этот период оценок нет.</section>'}</div>`;
}
