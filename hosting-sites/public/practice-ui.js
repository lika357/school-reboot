const statuses={approved:'Пройдено',started:'В процессе',retry:'Можно повторить',failed:'Можно повторить'};
const person=(data,id)=>data.students.find(row=>row.id===id)?.name||'Ученик';
const dateText=value=>value?new Date(value).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'Ранее';
const opts=(entries,html,selected)=>entries.map(({id,title})=>`<option value="${html(id)}" ${id===selected?'selected':''}>${html(title)}</option>`).join('');
const students=(data,html)=>`<label>Кому назначить<select name="student"><option value="all">Весь класс</option>${opts(data.students.map(row=>({id:row.id,title:row.name})),html)}</select></label>`;
const skillSelect=(data,html)=>`<label>Навык<select name="skill">${opts(data.skills,html)}</select></label>`;
const feedback='<p class="feedback" aria-live="polite"></p>';
const assignmentName=(data,row)=>row.kind==='skill'?data.skills.find(s=>s.id===row.target)?.title:row.kind==='case'?data.cases.find(c=>c.id===row.target)?.title:data.homeworks.find(h=>h.id===row.target)?.title;
const renderChoices=(entry,html,name='answer',chosen=null)=>entry.options.map((text,index)=>`<label class="mock-answer"><input type="radio" name="${name}" value="${index}" ${index===chosen?'checked':''} required>${html(text)}</label>`).join('');
export function practiceAssignments(data,html){
  const pending=(data?.assignments||[]).filter(row=>!row.completed_at);
  if(!pending.length)return '';
  return `<section class="panel"><h2>Назначено учителем</h2><div class="practice-assignments">${pending.map(row=>{
    const title=assignmentName(data,row)||'Тренировка';
    return `<button class="secondary practice-assignment" data-open-${row.kind==='skill'&&data.labQuests?.some(q=>q.id==='a-'+row.id)?'quest':row.kind}="${html(row.kind==='skill'&&data.labQuests?.some(q=>q.id==='a-'+row.id)?'a-'+row.id:row.target)}"><span><strong>${html(title)}</strong><small>${row.sourceWork?'Работа над ошибками':'Назначение учителя'}</small></span><b>→</b></button>`;
  }).join('')}</div></section>`;
}
export function homeworkEditor(row,data,html){
 return `<details class="mock-school-task" open><summary>${html(row.title||'Новое домашнее задание')} · Черновик</summary><form data-action="homework-edit" data-homework="${html(row.id||'')}">
 <label>Название<input name="title" value="${html(row.title)}" maxlength="120" required></label>
 ${row.questions.map((q,i)=>`<fieldset class="practice-edit-question"><legend>Задание ${i+1}</legend><label>Вопрос<input name="q-${i}" value="${html(q.question)}" required maxlength="500"></label>${q.options.map((o,j)=>`<label>Вариант ${j+1}<input name="o-${i}-${j}" value="${html(o)}" required maxlength="240"></label>`).join('')}<label>Правильный вариант<select name="c-${i}">${[0,1,2].map(n=>`<option value="${n}" ${n===q.correct?'selected':''}>${n+1}</option>`).join('')}</select></label><label>Объяснение<input name="e-${i}" maxlength="400" value="${html(q.explanation||'')}"></label><label><input type="checkbox" name="remove-${i}"> Удалить из набора</label></fieldset>`).join('')}
 ${students(data,html)}<div class="finding-actions"><button class="secondary" name="mode" value="save">Сохранить черновик</button><button name="mode" value="publish">Проверил(а), назначить</button></div>${feedback}</form></details>`;
}
function caseEditor(row,data,html){
 return `<details class="mock-school-task" open><summary>${html(row.title)} · Черновик ИИ</summary><form data-action="case-edit" data-case="${html(row.id)}"><label>Название<input name="title" value="${html(row.title)}" maxlength="120" required></label>
 ${row.lines.map((l,i)=>`<fieldset class="practice-edit-question"><legend>Фраза ${i+1}</legend><label>Текст<textarea name="text-${i}" maxlength="400" required>${html(l.text)}</textarea></label><label>Выделяемый фрагмент<input name="target-${i}" value="${html(l.target)}" maxlength="150" required></label><label><input type="checkbox" name="wrong-${i}" ${l.wrong?'checked':''}> Содержит ошибку</label><label>Исправление и объяснение<textarea name="explanation-${i}" maxlength="500">${html(l.explanation)}</textarea></label></fieldset>`).join('')}
 <label>Проверенные источники (по одному HTTPS-адресу в строке)<textarea name="sources" rows="3">${html(row.sources.join('\n'))}</textarea></label><p class="muted">Ссылки, предложенные моделью, ещё не проверены.</p>${students(data,html)}<label><input type="checkbox" name="confirm"> Сверил(а) факты и источники</label><div class="finding-actions"><button class="secondary" name="mode" value="save">Сохранить</button><button name="mode" value="publish">Опубликовать и назначить</button></div>${feedback}</form></details>`;
}
function diagnosis(data,html,filter,manualDraft){
 const poll=data.pulse.at(-1),math=data.subject==='Алгебра';
 const counts=poll?poll.question[1].map((_,i)=>Object.values(poll.answers).filter(n=>n===i).length):[];
 const total=counts.reduce((sum,n)=>sum+n,0), correct=poll?.question[2];
 const roster=data.students.filter(row=>!filter||String(row.id)===String(filter));
 return `<section class="panel mock-practice"><h2>Быстрый вопрос для класса</h2>
 ${poll?`<p class="mock-equation">${html(poll.question[0])}</p><p><strong>${counts[correct]} из ${total}</strong> ответили верно · ${data.students.length} учеников в классе · ${total?Math.round(counts[correct]/total*100):0}% от ответивших</p><p class="muted">${html(dateText(poll.created_at))} · ${poll.active?'Приём ответов открыт':'Вопрос закрыт'}</p>
 ${counts.map((n,i)=>`<div class="mock-school-task"><strong>${html(poll.question[1][i])} · ${n}</strong><progress max="${Math.max(total,1)}" value="${n}"></progress><p>${i===correct?'Верный ответ':html(poll.question[3]?.[i]||'Неверный вариант')}</p>${math&&poll.skill&&i!==correct&&n?`<button class="secondary" data-poll-assign="${html(poll.id)}" data-group="${i}">Назначить этим ученикам</button>`:''}</div>`).join('')}
 ${math&&poll.skill?`<button class="secondary" data-poll-assign="${html(poll.id)}" data-group="all">Назначить всему классу</button>`:''}`:''}
 ${poll?.active?'<button class="secondary" data-pulse>Закрыть быстрый вопрос</button>':`<form data-action="pulse-create">${math?skillSelect(data,html):''}<label>Свой вопрос (необязательно для алгебры)<input name="question" maxlength="500" ${math?'':'required'}></label><details><summary>Варианты для своего вопроса</summary>${[0,1,2].map(i=>`<label>Вариант ${i+1}<input name="option-${i}" maxlength="240"></label><label>Почему ответ может быть неверным<input name="reason-${i}" maxlength="200"></label>`).join('')}<label>Верный вариант<select name="correct"><option value="0">1</option><option value="1">2</option><option value="2">3</option></select></label></details><button>Запустить быстрый вопрос</button>${feedback}</form>`}
 <details><summary>История быстрых вопросов (${data.pulse.length})</summary>${data.pulse.slice().reverse().map(p=>{const a=Object.values(p.answers);return `<p>${html(dateText(p.created_at))} · ${html(p.question[0])}: ${a.filter(n=>n===p.question[2]).length}/${a.length} верно</p>`;}).join('')}</details>
 <p class="feedback" data-practice-feedback aria-live="polite"></p></section>
 <section class="panel mock-practice"><h2>Назначить тренировку</h2>
 ${math?`<form data-action="practice-assign">${skillSelect(data,html)}${students(data,html)}<button>Назначить навык</button>${feedback}</form>`:''}
 <form data-action="case-assign"><label>Учебная тема<select name="case">${opts(data.cases.map(c=>({id:c.id,title:c.prompt})),html)}</select></label>${students(data,html)}<button>Назначить тему</button>${feedback}</form></section>
 <section class="panel mock-practice"><h2>Новая тема «Ошибки ИИ»</h2><p class="muted">Черновик можно создать через GigaChat. Учитель проверяет каждый факт и ссылки.</p>
 ${data.proposals?.length?`<details><summary>Предложения учеников</summary>${data.proposals.map(p=>`<p>${html(person(data,p.student))}: ${html(p.topic)}</p>`).join('')}</details>`:''}
 <form data-action="case-generate"><label>Тема<input name="topic" maxlength="120" required placeholder="Например, история Древнего Рима"></label><button ${data.gigaConfigured?'':'disabled'}>Создать черновик GigaChat</button>${data.gigaConfigured?'':'<p class="muted">Ключ GigaChat пока не подключён. Можно назначить готовые темы или создать ДЗ вручную.</p>'}${feedback}</form>
 ${data.customCases?.filter(row=>row.status==='draft').map(row=>caseEditor(row,data,html)).join('')||''}</section>
 <section class="panel mock-practice"><h2>Генератор домашнего задания</h2><p class="muted">Получите черновик из банка, GigaChat или создайте свои вопросы. Проверьте ответы и только затем назначьте его.</p>
 <form data-action="homework-generate"><label>Тема или конспект<textarea name="topic" maxlength="3000" rows="3" required placeholder="Например, решение линейных уравнений"></textarea></label>
 ${math?skillSelect(data,html):''}<label>Число заданий<select name="count">${[3,5,7,10].map(n=>`<option>${n}</option>`).join('')}</select></label><label>Сложность<select name="difficulty"><option value="basic">Базовая</option><option value="medium">Средняя</option><option value="advanced">Повышенная</option></select></label>
 <label>Источник<select name="generator">${math?'<option value="bank">Готовый проверенный банк / шаблоны</option>':''}<option value="gigachat" ${data.gigaConfigured?'':'disabled'}>GigaChat ${data.gigaConfigured?'':'· не настроен'}</option><option value="manual">Составить вручную</option></select></label><button>Создать черновик</button>${feedback}</form>
 ${manualDraft?homeworkEditor(manualDraft,data,html):''}
 ${data.homeworks.filter(h=>h.status==='draft').map(h=>homeworkEditor(h,data,html)).join('')}
 ${data.homeworks.filter(h=>h.status==='published').map(h=>`<p>✓ ${html(h.title)} · выдано</p>`).join('')}
 </section>
 <section class="panel mock-practice"><h2>Динамика учеников</h2><label>Ученик<select id="diagnosis-student"><option value="">Весь класс</option>${opts(data.students.map(row=>({id:row.id,title:row.name})),html,filter)}</select></label>
 ${roster.map(student=>{const assigned=data.assigned.filter(row=>row.student===student.id),attempts=data.attempts.filter(row=>row.student===student.id);
 return `<div class="mock-school-task"><h3>${html(student.name)}</h3>${assigned.map(row=>`<p>${html(assignmentName(data,row)||'Задание')} · ${row.completed_at?'Пройдено':row.kind==='skill'&&attempts.some(a=>a.skill===row.target&&a.status==='started')?'В процессе':'Назначено'}${row.sourceWork?' · из тетради':''}${row.score!==undefined?' · '+row.score+' верных':''}</p>`).join('')||'<p class="muted">Назначений нет.</p>'}
 ${attempts.map(row=>`<p><strong>${html(data.skills.find(s=>s.id===row.skill)?.title)}</strong> · ${row.score===undefined?'':row.score+'/5 · '}${statuses[row.status]||'Назначено'}</p><p class="muted">${(row.history||[]).map(h=>html(dateText(h.at))+' · '+h.score+'/5').join(' → ')}</p>`).join('')}</div>`;}).join('')}</section>`;
}
export function practicePanel(page,data,progress,html,ui={}){
 if(!data)return '<section class="panel">Загружаем…</section>';
 if(page==='diagnosis')return diagnosis(data,html,ui.filter,ui.manualDraft);
 const bank=data.skills?.find(s=>s.id===ui.skill)||data.skills?.[0];
 const pollCards=(data.polls||[]).map(p=>`<section class="panel mock-practice"><h2>Быстрый вопрос учителя</h2><p class="mock-equation">${html(p.question.question)}</p><form data-action="practice-pulse" data-poll="${html(p.id)}">${renderChoices(p.question,html)}<button>Ответить</button>${feedback}</form></section>`).join('');
 if(!data.available)return pollCards+'<section class="panel">Практика по алгебре пока недоступна в вашем классе.</section>';
 const attempt=bank.attempt,question=bank.questions[Math.min(progress.length,bank.questions.length-1)];
 const pending=bank.assigned.some(row=>!row.completed_at);
 const finished=attempt?.status==='approved';
 return `${pollCards}<section class="panel mock-practice"><label>Раздел алгебры<select id="practice-skill">${opts(data.skills,html,bank.id)}</select></label><h2>${html(bank.title)}</h2>
 ${attempt?`<p>${attempt.score===undefined?'':attempt.score+'/5 · '}${statuses[attempt.status]||'Назначено'}</p>`:''}
 ${pending?'<p class="muted">Назначено учителем · нужно пройти тренировку</p>':''}
 ${finished&&!progress.length?`<p>Результат сохранён в журнале. Повторить можно без новой награды.</p><button class="secondary" data-practice-repeat="${html(bank.id)}">${pending?'Выполнить новое назначение':'Повторить'}</button>`:`<p class="mock-progress">Вопрос ${progress.length+1} из ${bank.questions.length}<span>Алгебра</span></p><progress max="${bank.questions.length}" value="${progress.length}"></progress><p class="mock-equation">${html(question.question)}</p>
 <form data-action="practice-step" data-skill="${html(bank.id)}">${renderChoices(question,html)}<details><summary>Подсказка от котика</summary><p>${html(bank.hint)}</p></details><button class="mock-primary">${progress.length===bank.questions.length-1?'Проверить':'Дальше'}</button>${feedback}</form>`}
 <p class="feedback" data-practice-feedback aria-live="polite"></p></section>`;
}
export function practiceHomework(data,ui,html){
 const row=data.homeworks?.find(h=>h.id===ui.homework);
 if(!row)return `<section class="panel"><h2>Домашние задания</h2>${data.homeworks?.map(h=>`<button class="secondary" data-open-homework="${html(h.id)}">${html(h.title)} · ${h.result?.passed?'Пройдено':'Открыть'}</button>`).join('')||'<p>Пока заданий нет.</p>'}</section>`;
 return `<section class="panel mock-practice"><button class="secondary" data-homework-back>← Все задания</button><h2>${html(row.title)}</h2>
 ${row.result?`<p><strong>${row.result.score}/${row.result.total} · ${row.result.passed?'Пройдено':'Можно повторить'}</strong></p><ol>${row.result.notes.map(n=>`<li>${n.correct?'✓':'×'} ${html(n.answer)}. ${html(n.explanation)}</li>`).join('')}</ol>`:''}
   ${row.result?.passed?'<p class="muted">Задание уже зачтено в обоих режимах. Повторно выполнять не нужно.</p>':`<form data-action="homework-submit" data-homework="${html(row.id)}">${row.questions.map((q,i)=>`<fieldset class="practice-edit-question"><legend>${i+1}. ${html(q.question)}</legend>${renderChoices(q,html,'answer-'+i,row.draft?.[i])}</fieldset>`).join('')}<button>Проверить</button>${feedback}</form>`}</section>`;
}
export function practiceStatus(data,html){
 if(!data)return '';
 return `<section class="panel"><h2>Работа над ошибками и практика</h2>${data.skills?.filter(s=>s.attempt||s.assigned.length).map(s=>`<p><strong>${html(s.title)}</strong> · ${s.assigned.some(a=>!a.completed_at)?'Назначено':statuses[s.attempt?.status]||'Назначено'}${s.attempt?.score===undefined||s.attempt?.score===null?'':' · '+s.attempt.score+'/5'} <button class="secondary" data-open-skill="${html(s.id)}">Открыть</button></p>`).join('')||'<p>Пройденных навыков пока нет.</p>'}</section>`+practiceAssignments(data,html);
}
