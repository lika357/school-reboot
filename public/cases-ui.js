const modes=[['history','Ошибки ИИ'],['minute','За минуту'],['tutor','Тьютор'],['algebra','Алгебра']];
const sources={
 peter:'https://www.encspb.ru/object/2806261999?lc=ru',
 lomonosov:'https://rsh.inion.ru/persons/details/53/',
 minute:'https://ru.wikisource.org/wiki/Капитанская_дочка_(Пушкин)/1978_(СО)',
};

export function casesPanel(data,lab,html){
 const tabs=`<div class="game-tabs" aria-label="Режимы практики">${modes.map(([id,label])=>`<button class="secondary" data-lab="${id}" aria-pressed="${lab.mode===id}">${label}</button>`).join('')}</div>`;
 if(!data)return '';
 const id=lab.mode==='history'?lab.topic:lab.mode;
 const entry=data.cases.find(row=>row.id===id);
 const history=lab.mode==='history';
 const result=data.caseResults?.[id];
 const feedback=result?`<div class="case-result" role="status"><strong>${result.passed?'Задание пройдено':'Попробуй ещё раз'}</strong>
 ${result.passed?'<ul>'+result.notes.map(note=>'<li>'+html(note)+'</li>').join('')+'</ul>':''}</div>`:'';
 const options=entry?.lines.map((line,i)=>{
   const target=entry.targets?.[i];
   const input=`<input type="${history?'checkbox':'radio'}" name="choice-${history?i:'one'}" value="${i}" ${history?'':'required'}>`;
   if(!history)return `<label class="mock-answer">${input}<span>${html(line)}</span></label>`;
   const offset=line.indexOf(target);
   return `${html(line.slice(0,offset))}<label class="lab-mark">${input}<span>${html(target)}</span></label>${html(line.slice(offset+target.length))} `;
 }).join('');
 return `<section class="panel demo-lab">${tabs}
 ${history?`<label>Тема<select id="lab-topic"><option value="">Выбери тему</option><option value="peter" ${id==='peter'?'selected':''}>Пётр I</option><option value="lomonosov" ${id==='lomonosov'?'selected':''}>Михаил Ломоносов</option></select></label>`:''}
 ${entry?`<form data-action="practice-case" data-case="${entry.id}" class="${id==='tutor'?'lab-chat':''}">
 ${id==='tutor'?`<div class="lab-chat-message"><img src="/assets/pet-${data.pet==='ginger'?'ginger':'gray'}.webp" alt=""><p><strong>Котик</strong><br>${html(entry.prompt)}</p></div>`:`<h2>${html(entry.prompt)}</h2>`}
 ${history?'<p class="muted">Ошибок в тексте: '+entry.count+'. Нажимай на слова и короткие фрагменты.</p>':''}
 <div class="${history?'lab-text':'lab-options'}">${options}</div>
 ${entry.hint?`<details class="lab-chat-hint"><summary>Попросить подсказку</summary><p>${html(entry.hint)}</p></details>`:''}
 ${sources[id]?`<a href="${encodeURI(sources[id])}" target="_blank" rel="noopener">${history?'Свериться с источником':'Открыть текст повести'}</a>`:''}
 ${entry.hintText?`<p class="lab-chat-hint">${html(entry.hintText)}</p>`:entry.paidHint&&!result?.passed?`<button class="secondary" type="submit" name="hint" value="yes" formnovalidate>Подсказка · 5 ★</button>`:''}
 <button>${id==='tutor'?'Отправить ответ':'Проверить'}</button><p class="feedback" aria-live="polite"></p>
 </form>${feedback}`:''}
 ${data.demoStudent?`<details><summary>Тестовые ученики</summary><div class="finding-actions"><button class="secondary" data-switch-demo="student">Саша</button><button class="secondary" data-switch-demo="polina">Полина · 1 000 ★</button><button class="secondary" data-reset-demo>Сбросить демо-прогресс</button></div><p class="feedback" data-demo-feedback aria-live="polite"></p></details>`:''}</section>`;
}
