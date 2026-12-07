const modes=[['history','Ошибки ИИ'],['minute','За минуту'],['tutor','Тьютор'],['algebra','Алгебра'],['homework','Задания']];
const sources={
 peter:'https://www.encspb.ru/object/2806261999?lc=ru',
 lomonosov:'https://rsh.inion.ru/persons/details/53/',
 minute:'https://ru.wikisource.org/wiki/Капитанская_дочка_(Пушкин)/1978_(СО)',
 gagarin:'https://www.gctc.ru/print.php?id=926',
 mumu:'https://ru.wikisource.org/wiki/Муму_(Тургенев)',
 revizor:'https://ru.wikisource.org/wiki/Ревизор_(Гоголь)',
 'minute-history':'https://www.encspb.ru/object/2806261999?lc=ru',
};
export function casesPanel(data,lab,html){
 const tabs=`<div class="game-tabs" aria-label="Режимы практики">${modes.map(([id,label])=>`<button class="secondary" data-lab="${id}" aria-pressed="${lab.mode===id}">${label}</button>`).join('')}</div>`;
 if(!data)return '';
 const entries=data.cases.filter(row=>row.category===lab.mode);
 const id=entries.some(row=>row.id===lab.topic)?lab.topic:entries[0]?.id;
 const entry=entries.find(row=>row.id===id);
 const history=lab.mode==='history',tutor=lab.mode==='tutor';
 const result=data.caseResults?.[id];
 const feedback=result?`<div class="case-result" role="status"><strong>${result.passed?'Задание пройдено':tutor&&result.stepCorrect?'Отличный шаг!':'Попробуй ещё раз'}</strong>${result.notes?.length?'<ul>'+result.notes.map(note=>'<li>'+html(note)+'</li>').join('')+'</ul>':''}</div>`:'';
 const options=entry?.lines.map((line,i)=>{
   const target=entry.targets?.[i];
   const input=`<input type="${history?'checkbox':'radio'}" name="choice-${history?i:'one'}" value="${i}" ${history?'':'required'}>`;
   if(!history)return `<label class="mock-answer">${input}<span>${html(line)}</span></label>`;
   const offset=line.indexOf(target);
   return `${html(line.slice(0,offset))}<label class="lab-mark">${input}<span>${html(target)}</span></label>${html(line.slice(offset+target.length))} `;
 }).join('');
 const pending=data.assignments?.filter(a=>a.kind==='case'&&!a.completed_at&&entries.some(e=>e.id===a.target))||[];
 return `<section class="panel demo-lab">${tabs}
 ${pending.length?`<p class="muted">Назначено: ${pending.map(a=>html(entries.find(e=>e.id===a.target)?.name)).join(', ')}</p>`:''}
 ${entries.length?`<label>Тема<select id="lab-topic">${entries.map(e=>`<option value="${html(e.id)}" ${e.id===id?'selected':''}>${html(e.name||e.title)}</option>`).join('')}</select></label>`:''}
 ${entry?(tutor&&result?.passed?`${feedback}<button class="secondary" data-case-repeat="${html(id)}">Начать диалог заново</button>`:`<form data-action="practice-case" data-case="${html(entry.id)}" class="${tutor?'lab-chat':''}">
 ${tutor?`<p class="muted">Шаг ${entry.step||1} из ${entry.total||1}</p><div class="lab-chat-message"><img src="/assets/pet-${data.pet==='ginger'?'ginger':'gray'}.webp" alt=""><p><strong>Котик</strong><br>${html(entry.prompt)}</p></div>`:`<h2>${html(entry.prompt)}</h2>`}
 ${history?'<p class="muted">Ошибок в тексте: '+entry.count+'. Нажимай на слова и короткие фрагменты.</p>':''}
 <div class="${history?'lab-text':'lab-options'}">${options}</div>
 ${entry.hint?`<details class="lab-chat-hint"><summary>Попросить подсказку</summary><p>${html(entry.hint)}</p></details>`:''}
 ${sources[id]?`<a href="${encodeURI(sources[id])}" target="_blank" rel="noopener noreferrer">Свериться с источником</a>`:''}
 ${entry.sources?.map((link,i)=>`<a href="${html(link)}" target="_blank" rel="noopener noreferrer">Проверенный учителем источник ${i+1}</a>`).join('')||''}
 ${entry.hintText?`<p class="lab-chat-hint">${html(entry.hintText)}</p>`:entry.paidHint&&!result?.passed?`<button class="secondary" type="submit" name="hint" value="yes" formnovalidate>Подсказка · 5 ★</button>`:''}
 <button>${tutor?'Отправить ответ':'Проверить'}</button><p class="feedback" aria-live="polite"></p></form>${feedback}`):''}
 ${history?`<details><summary>Предложить свою тему</summary><form data-action="propose-topic"><label>Тема<input name="topic" maxlength="120" required></label><button>Отправить учителю</button><p class="feedback" aria-live="polite"></p></form>${data.proposedTopics?.map(t=>`<p>✓ ${html(t)}</p>`).join('')||''}</details>`:''}
 ${data.demoStudent?`<details><summary>Тестовые ученики</summary><div class="finding-actions"><button class="secondary" data-switch-demo="student">Саша</button><button class="secondary" data-switch-demo="polina">Полина · 1 000 ★</button><button class="secondary" data-reset-demo>Сбросить демо-прогресс</button></div><p class="feedback" data-demo-feedback aria-live="polite"></p></details>`:''}</section>`;
}
