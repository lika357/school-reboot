const statuses={approved:'Пройдено',started:'В процессе',retry:'Можно повторить',failed:'Можно повторить'};
const person=(data,id)=>data.students.find(row=>row.id===id)?.name||'Ученик';
const dateText=value=>value?new Date(value).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'Ранее';
const opts=(entries,html,selected)=>entries.map(({id,title})=>`<option value="${html(id)}" ${id===selected?'selected':''}>${html(title)}</option>`).join('');
const students=(data,html,selected)=>`<label>Кому назначить<select name="student"><option value="all">Весь класс</option>${opts(data.students.map(row=>({id:row.id,title:row.name})),html,selected)}</select></label>`;
const skillSelect=(data,html)=>`<label>Навык<select name="skill">${opts(data.skills,html)}</select></label>`;
const feedback='<p class="feedback" aria-live="polite"></p>';
const assignmentName=(data,row)=>row.kind==='skill'?data.skills.find(s=>s.id===row.target)?.title:row.kind==='case'?data.cases.find(c=>c.id===row.target)?.title:data.homeworks.find(h=>h.id===row.target)?.title;
const renderChoices=(entry,html,name='answer',chosen=null)=>entry.options.map((text,index)=>`<label class="mock-answer"><input type="radio" name="${name}" value="${index}" ${index===chosen?'checked':''} required>${html(text)}</label>`).join('');
export function practiceAssignments(data,html){
  const pending=(data?.assignments||[]).filter(row=>!row.completed_at&&['skill','homework'].includes(row.kind));
  if(!pending.length)return '';
  return `<section class="panel"><h2>Назначено учителем</h2><div class="practice-assignments">${pending.map(row=>{
    const title=assignmentName(data,row)||'Тренировка';
    return `<button class="secondary practice-assignment" data-open-${row.kind==='skill'&&data.labQuests?.some(q=>q.id==='a-'+row.id)?'quest':row.kind}="${html(row.kind==='skill'&&data.labQuests?.some(q=>q.id==='a-'+row.id)?'a-'+row.id:row.target)}"><span><strong>${html(title)}</strong><small>${row.sourceWork?'Работа над ошибками':'Назначение учителя'}</small></span><b>→</b></button>`;
  }).join('')}</div></section>`;
}
export function homeworkEditor(row,data,html){
 return `<details class="mock-school-task" open><summary>${html(row.title||'Новый тест')} · Черновик</summary><form data-action="homework-edit" data-homework="${html(row.id||'')}">
 <label>Название<input name="title" value="${html(row.title)}" maxlength="120" required></label>
 ${row.questions.map((q,i)=>`<fieldset class="practice-edit-question"><legend>Задание ${i+1}</legend><label>Вопрос<input name="q-${i}" value="${html(q.question)}" required maxlength="500"></label>${q.options.map((o,j)=>`<label>Вариант ${j+1}<input name="o-${i}-${j}" value="${html(o)}" required maxlength="240"></label>`).join('')}<label>Правильный вариант<select name="c-${i}">${[0,1,2].map(n=>`<option value="${n}" ${n===q.correct?'selected':''}>${n+1}</option>`).join('')}</select></label><label>Объяснение<input name="e-${i}" maxlength="400" value="${html(q.explanation||'')}"></label><label><input type="checkbox" name="remove-${i}"> Удалить из набора</label></fieldset>`).join('')}
 ${row.recommendedStudent?`<p class="muted">Персональный тест для ${html(person(data,row.recommendedStudent))}</p><input name="student" type="hidden" value="${row.recommendedStudent}">`:students(data,html)}<label class="work-confirm"><input type="checkbox" name="confirm"> Я проверил(а) вопросы и правильные ответы</label><div class="finding-actions"><button class="secondary" name="mode" value="save">Сохранить черновик</button><button name="mode" value="publish">Назначить тест</button></div>${feedback}</form></details>`;
}
function caseEditor(row,data,html){
 return `<details class="mock-school-task" open><summary>${html(row.title)} · Черновик ИИ</summary><form data-action="case-edit" data-case="${html(row.id)}"><label>Название<input name="title" value="${html(row.title)}" maxlength="120" required></label>
 ${row.lines.map((l,i)=>`<fieldset class="practice-edit-question"><legend>Фраза ${i+1}</legend><label>Текст<textarea name="text-${i}" maxlength="400" required>${html(l.text)}</textarea></label><label>Выделяемый фрагмент<input name="target-${i}" value="${html(l.target)}" maxlength="150" required></label><label><input type="checkbox" name="wrong-${i}" ${l.wrong?'checked':''}> Содержит ошибку</label><label>Исправление и объяснение<textarea name="explanation-${i}" maxlength="500">${html(l.explanation)}</textarea></label></fieldset>`).join('')}
 <label>Проверенные источники (по одному HTTPS-адресу в строке)<textarea name="sources" rows="3">${html(row.sources.join('\n'))}</textarea></label><p class="muted">Ссылки, предложенные моделью, ещё не проверены.</p>${students(data,html)}<label><input type="checkbox" name="confirm"> Сверил(а) факты и источники</label><div class="finding-actions"><button class="secondary" name="mode" value="save">Сохранить</button><button name="mode" value="publish">Опубликовать и назначить</button></div>${feedback}</form></details>`;
}
function diagnosis(data,html,filter,manualDraft,recommendation){
 const topics=data.errorTopics||[];
 const published=data.homeworks.filter(h=>h.status==='published').slice().reverse();
 const drafts=data.homeworks.filter(h=>h.status==='draft').slice().reverse();
 const assigned=data.assigned.filter(a=>a.kind==='homework');
 const confirmed=topics.reduce((n,t)=>n+t.count,0),fixed=topics.reduce((n,t)=>n+(t.fixed||0),0);
 const algebra=data.subject==='Алгебра',availableSkills=data.skills||[];
 const initialTopic=recommendation?.topic||(algebra?availableSkills[0]?.title||'':'');
 const topicSkill=t=>availableSkills.find(s=>s.title===t.title)?.id||'';
 return `<div class="simple-diagnosis">
 <section class="panel diagnosis-hero"><div><p class="pupil-kicker">РАЗБОР ${html(data.className||'КЛАССА')} · ${html(data.subject||'Предмет')}</p><h2>Что нужно повторить?</h2><p>Проверенные работы → темы с ошибками → персональные тесты.</p></div><div class="diagnosis-numbers"><div class="diagnosis-number"><strong>${data.reviewedWorks||0}</strong><small>работ проверено</small></div><div class="diagnosis-number"><strong>${confirmed}</strong><small>ошибок найдено</small></div><div class="diagnosis-number"><strong>${fixed}</strong><small>исправлено</small></div></div></section>
 <section class="panel simple-error-topics"><div class="diagnosis-heading"><h2>Ошибки класса</h2><button class="secondary" data-page="diagnosis">Обновить</button></div><p class="muted">Ученик исправляет ошибку в практике или игре. Здесь меняется счётчик исправлений.</p>
 <div class="diagnosis-topics">
 ${topics.length?topics.map(t=>`<article class="diagnosis-topic"><div><strong>${html(t.title)}</strong><p>${t.studentIds.length} уч. · ${t.count} ошиб. · ${t.fixed||0} исправлено</p><progress max="${Math.max(1,t.count)}" value="${t.fixed||0}" aria-label="Исправленные ошибки"></progress><details><summary>Ученики</summary><p>${t.studentIds.map(id=>html(person(data,id))).join(', ')}</p></details></div><button class="secondary" data-test-topic="${html(t.title)}" data-test-skill="${html(topicSkill(t))}">Создать тест</button></article>`).join(''):'<p class="muted">Пока нет подтверждённых ошибок. После проверки письменных работ здесь появятся темы, которые нужно повторить.</p>'}
 </div><button class="secondary diagnosis-work-button" data-page="works">Перейти к проверке работ</button></section>
 <section class="panel simple-test-generator"><div class="diagnosis-heading"><div><p class="pupil-kicker">ИНДИВИДУАЛЬНОЕ ОБУЧЕНИЕ</p><h2>Создать тест</h2></div><span class="test-ai-status ready">${data.gigaConfigured?'GigaChat доступен':'ИИ-помощник'}</span></div>
 <p class="muted">${algebra?'Введите тему, выберите число вопросов и сложность. Проверьте черновик и назначьте его классу или отдельному ученику.':'Введите тему. ИИ предложит вопросы с вариантами ответа, которые можно отредактировать перед назначением.'}</p>
 ${recommendation?`<div class="recommendation-banner"><strong>Персональный тест · ${html(recommendation.name)}</strong><p>${recommendation.repeated} из ${recommendation.reviewed} работ с этой ошибкой. ${recommendation.difficulty==='basic'?'Начните с базовых правил и простых примеров.':'Закрепите правило заданиями средней сложности.'}</p><button class="secondary" data-clear-recommendation>Создать независимый тест</button></div>`:''}
 <form data-action="homework-generate">${recommendation?`<input type="hidden" name="sourceWork" value="${recommendation.sourceWork}"><input type="hidden" name="recommendedStudent" value="${recommendation.student}"><input type="hidden" name="sourceTopic" value="${html(recommendation.topic)}">`:''}<label>Тема теста<input name="topic" maxlength="120" required value="${html(initialTopic)}" ${algebra?'list="test-topics"':''} placeholder="Например, линейные уравнения"></label>${algebra?`<datalist id="test-topics">${availableSkills.map(s=>`<option value="${html(s.title)}"></option>`).join('')}</datalist>`: ''}
 <div class="test-generator-options"><label>Вопросов<select name="count">${[1,3,5,10].map(n=>`<option ${n===10?'selected':''}>${n}</option>`).join('')}</select></label><label>Сложность<select name="difficulty"><option value="basic" ${recommendation?.difficulty==='basic'?'selected':''}>Базовая</option><option value="medium" ${recommendation?.difficulty==='medium'?'selected':''}>Средняя</option><option value="advanced">Повышенная</option></select></label></div>
 <div class="test-generator-buttons">${algebra?'<button type="submit" class="secondary" name="generator" value="bank">Из банка</button>':''}${data.gigaConfigured?'<button type="submit" name="generator" value="gigachat">Создать с GigaChat</button>':''}<button type="submit" class="secondary" name="generator" value="local-ai">ИИ на устройстве (1–3)</button><button type="submit" class="secondary" name="generator" value="manual">Вручную</button></div><p class="muted">GigaChat создаёт 1–10 вопросов. Проверьте ответы перед назначением.</p><button type="button" class="secondary" data-local-ai-cancel hidden>Отменить запуск ИИ</button>${feedback}</form>
 ${manualDraft?homeworkEditor(manualDraft,data,html):''}
 ${drafts.map(h=>homeworkEditor(h,data,html)).join('')}
 </section>
 <section class="panel simple-test-results"><h2>Назначенные тесты</h2><p class="muted">Результаты обновляются после выполнения учеником в обычном интерфейсе или в игре.</p>
 ${published.length?published.map(h=>{const rows=assigned.filter(a=>a.target===h.id),done=rows.filter(a=>a.completed_at).length;return `<article class="diagnosis-test-result"><div class="diagnosis-heading"><strong>${html(h.title)}</strong><span>${done}/${rows.length} прошли</span></div><progress max="${Math.max(1,rows.length)}" value="${done}"></progress><details><summary>Результаты учеников</summary>${rows.map(a=>`<p class="test-result-person"><span>${html(person(data,a.student))}</span><b>${a.score===undefined?'Не начат':a.score+'/'+h.questions.length+(a.completed_at?' · пройден':' · повторить')}</b></p>`).join('')||'<p class="muted">Пока нет назначений.</p>'}</details></article>`;}).join(''):'<p class="muted">Создайте первый тест и назначьте ученику или классу.</p>'}
 </section></div>`;
}
export function practicePanel(page,data,progress,html,ui={}){
 if(!data)return '<section class="panel">Загружаем…</section>';
 if(page==='diagnosis')return diagnosis(data,html,ui.filter,ui.manualDraft,ui.recommendation);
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
 if(!row)return `<section class="panel"><h2>Назначенные тесты</h2>${data.homeworks?.map(h=>`<button class="secondary practice-assignment" data-open-homework="${html(h.id)}"><span><strong>${html(h.title)}</strong><small>${h.questions.length} вопрос(ов) · ${h.result?.passed?'Пройдено':h.result?'Можно повторить':'Не начат'}</small></span><b>→</b></button>`).join('')||'<p class="muted">Учитель пока не назначил тесты.</p>'}</section>`;
 return `<section class="panel mock-practice"><button class="secondary" data-homework-back>← Все задания</button><h2>${html(row.title)}</h2>
 ${row.result?`<p><strong>${row.result.score}/${row.result.total} · ${row.result.passed?'Пройдено':'Можно повторить'}</strong></p><ol>${row.result.notes.map(n=>`<li>${n.correct?'✓':'×'} ${html(n.answer)}. ${html(n.explanation)}</li>`).join('')}</ol>`:''}
   ${row.result?.passed?'<p class="muted">Задание уже зачтено в обоих режимах. Повторно выполнять не нужно.</p>':`<form data-action="homework-step" data-homework="${html(row.id)}" data-step="${row.draft.length+1}"><p class="mock-progress">Вопрос ${row.draft.length+1} из ${row.questions.length}</p><progress max="${row.questions.length}" value="${row.draft.length}"></progress><fieldset class="practice-edit-question"><legend>${html(row.questions[row.draft.length].question)}</legend>${renderChoices(row.questions[row.draft.length],html)}</fieldset><button>${row.draft.length+1===row.questions.length?'Проверить тест':'Следующий вопрос'}</button>${feedback}</form>`}</section>`;
}
export function practiceStatus(data,html){
 if(!data)return '';
 return `<section class="panel"><h2>Учебные задания</h2><div class="pupil-practice-actions"><button class="secondary" data-lab-page="errors">Исправить ошибки</button><button class="secondary" data-lab-page="homework">Назначенные тесты</button></div></section>`;
}
