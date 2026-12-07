const museum='https://rusmuseumvrm.ru/online_resources/art_gallery/petr_i/index.php?lang=ru';
const encyclopedia='https://www.encspb.ru/object/2806261999?lc=ru';
export function casesPanel(data){
 const sources=`<a href="${museum}" target="_blank" rel="noopener">Русский музей</a> · <a href="${encyclopedia}" target="_blank" rel="noopener">Энциклопедия Санкт-Петербурга</a>`;
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return `<section class="panel demo-lab"><h2>Учебная лаборатория</h2><p class="muted">Три коротких задания</p>
 ${(data?.cases||[]).map(entry=>{
 const result=data?.caseResults?.[entry.id], history=entry.id==='peter';
 return `<details class="demo-case" ${result?'open':''}><summary>${entry.title} ${result?.passed?'✓':''}</summary>
 <form data-action="practice-case" data-case="${entry.id}">
 <p>${entry.prompt}</p>
 ${history?`<p>Учебный текст содержит намеренные ошибки. Сверь утверждения с источниками. ${sources}</p>`:''}
 ${entry.lines.map((line,i)=>`<label class="mock-answer"><input type="${history?'checkbox':'radio'}" name="choice-${history?i:'one'}" value="${i}" ${history?'': 'required'}>${line}</label>`).join('')}
 ${history?'<label>Обоснование по каждому из пяти пунктов<textarea name="reason" required maxlength="2000" rows="5" placeholder="Номер, исправление и почему"></textarea></label><label>Источник<select name="source" required><option value="">Выбери источник</option><option value="museum">Русский музей</option><option value="encyclopedia">Энциклопедия Санкт-Петербурга</option><option value="both">Оба источника</option></select></label>':''}
 ${entry.hint?`<details><summary>Подсказка от котика</summary><p>${entry.hint}</p></details>`:''}
 <button>Проверить</button><p class="feedback" aria-live="polite"></p>
 </form>${result?`<div class="case-result"><strong>${result.passed?'Задание пройдено':'Попробуй ещё раз'}</strong>
 ${result.passed?'<ul>'+result.notes.map(note=>'<li>'+note+'</li>').join('')+'</ul>':''}
 ${history&&result.reason?`<p>Твоё обоснование: ${escape(result.reason)}</p><small>Проверяются отмеченные фразы. Сравни объяснение с разбором самостоятельно.</small>`:''}</div>`:''}</details>`;
 }).join('')}
 ${data?.demoStudent?`<div class="finding-actions"><button class="secondary" data-switch-demo="student">Саша</button><button class="secondary" data-switch-demo="polina">Полина · 1 000 ★</button><button class="secondary" data-reset-demo>Сбросить демо-прогресс</button></div><p class="feedback" data-demo-feedback aria-live="polite"></p>`:''}</section>`;
}
