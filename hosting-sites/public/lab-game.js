// Shared station pagination, animated learning panel and server-confirmed rewards.
export const isLearningRoom=room=>room==='lab'||room==='cases';
export const isTestRoom=room=>room==='library'||room==='cases';
export const hasStations=room=>isLearningRoom(room)||room==='library';
export const allStations=(data,room=data.room)=>isTestRoom(room)?(data.labHomeworks||[]).slice().sort((a,b)=>Number(a.done)-Number(b.done)):room==='lab'?(data.labQuests||[]).filter(q=>!q.demo).sort((a,b)=>Number(a.done)-Number(b.done)):[];
export function stationPage(data,session={},room=data.room){
 const list=allStations(data,room),active=list.filter(q=>!q.done),size=room==='library'?3:4,total=Math.max(1,Math.ceil(active.length/size));
 const page=Math.min(total-1,Math.max(0,Number(session.labPage)||0));
 return {list,items:active.slice(page*size,page*size+size),page,total};
}
export function roomTitle(room){return {classroom:'Кабинет 214',library:'Медиакабинет 215',lab:'Работа над ошибками · 216',cases:'Назначенные тесты · 217'}[room]||'Кабинет 214';}
export const roomDestination=(room,id)=>id==='lab-door'?(room==='lab'?'library':'lab'):room==='classroom'?'library':'classroom';
function node(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
export function rewardFlight(stage,amount,onPing){
 return new Promise(resolve=>{
  if(amount<=0){resolve();return;}
  const wallet=stage.closest('.school-world').querySelector('.play-wallet strong');
  const from=stage.querySelector('.study-reward-origin')||stage,box=from.getBoundingClientRect(),to=wallet?.getBoundingClientRect();
  const badge=node('div','study-reward-fly','+'+amount+' ★');document.body.append(badge);
  const x=box.left+box.width/2,y=box.top+box.height/2,dx=to?to.left+to.width/2-x:0,dy=to?to.top+to.height/2-y:-160;
  badge.style.left=x+'px';badge.style.top=y+'px';onPing?.();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim=badge.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:0},{transform:'translate(-50%,-70%) scale(1.14)',opacity:1,offset:.24},{transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.4)',opacity:0}],{duration:reduce?180:1250,easing:'cubic-bezier(.22,.75,.34,1)',fill:'forwards'});
  const finish=()=>{badge.remove();wallet?.classList.add('wallet-ping');setTimeout(()=>wallet?.classList.remove('wallet-ping'),450);resolve();};
  anim.addEventListener('finish',finish,{once:true});anim.addEventListener('cancel',finish,{once:true});
 });
}
export function mountStudyDialog(stage,quest,data,handlers,{onClose,onPing}={}){
 const dialog=stage.querySelector('[data-study-dialog]');
 if(!dialog)return ()=>{};
 let current=quest,latest=data,busy=false,closed=false;
 const panel=dialog.querySelector('[data-study-content]'),close=dialog.querySelector('[data-study-close]');
 dialog.hidden=false;dialog.dataset.state='open';stage.dataset.studying='true';const header=stage.closest('.school-world').querySelector('.play-topbar');if(header)header.inert=true;
 const closeDialog=()=>{if(busy||closed)return;closed=true;dialog.hidden=true;stage.dataset.studying='false';if(header)header.inert=false;close.removeEventListener('click',closeDialog);dialog.removeEventListener('keydown',onKey);onClose?.(latest);};
 const onKey=e=>{if(e.key==='Escape'){e.stopPropagation();closeDialog();}else if(e.key==='Tab'){const elements=[...dialog.querySelectorAll('button:not([disabled]),input:not([disabled])')];if(!elements.length)return;if(e.shiftKey&&document.activeElement===elements[0]){e.preventDefault();elements.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===elements.at(-1)){e.preventDefault();elements[0].focus();}}};
 close.addEventListener('click',closeDialog);dialog.addEventListener('keydown',onKey);
 function render(){
  panel.replaceChildren();
  const top=node('div','study-eyebrow',current.category==='homework'?'ТЕСТ УЧИТЕЛЯ · МЕДИАКАБИНЕТ':current.category?'КАБИНЕТ ПРОКАЧКИ · 217':'РАБОТА НАД ОШИБКАМИ · 216');panel.append(top);
  const headline=node('h2','study-title',current.title);panel.append(headline,node('p','study-source',current.source||'Учебная миссия'));
  if(current.total)panel.append(node('p','study-step','Шаг '+current.step+' из '+current.total));
  const prompt=node('div','study-question',current.question);panel.append(prompt);
  if(current.category==='history')panel.append(node('p','study-instruction','Отметь все неверные утверждения. Ошибок: '+current.count+'.'));
  if(current.hint&&!current.done){const details=node('details','study-hint'),summary=node('summary','', 'Подсказка'),hint=node('p','',current.hint);details.append(summary,hint);panel.append(details);}
  for(const [i,source] of (current.sources||[]).entries()){let url;try{url=new URL(source);}catch{continue;}if(url.protocol!=='https:')continue;const a=node('a','study-source','Источник '+(i+1));a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';panel.append(a);}

  if(current.last){const feedback=node('p','study-feedback',current.last.correct?'✓ '+(current.last.feedback||'Отлично!'):'Попробуй ещё раз. '+(current.last.feedback||'Перечитай задание.'));feedback.dataset.correct=String(Boolean(current.last.correct));panel.append(feedback);}
  if(current.done){const completed=node('div','study-reward-origin study-success','✓ Миссия выполнена');panel.append(completed);const finish=node('button','study-submit','Вернуться в кабинет');finish.onclick=closeDialog;panel.append(finish);return;}
  const form=node('form','study-form'),multi=current.category==='history',choiceBox=node('div','study-options');
  current.options.forEach((value,i)=>{
   const label=node('label','study-option'),input=node('input');input.type=multi?'checkbox':'radio';input.name=multi?'choice-'+i:'choice';input.value=String(i);if(!multi)input.required=true;
   const body=node('span','study-option-text',value);label.append(input,body);choiceBox.append(label);
  });
  const button=node('button','study-submit study-reward-origin','Готово');button.type='submit';const status=node('p','study-inline-status');status.setAttribute('role','status');
  form.append(choiceBox,button,status);panel.append(form);
  form.addEventListener('submit',async e=>{
   e.preventDefault();e.stopPropagation();if(busy||closed)return;
   const choices=[...form.querySelectorAll('input:checked')].map(el=>Number(el.value));if(!choices.length){status.textContent='Выбери ответ.';return;}
   busy=true;close.disabled=true;button.disabled=true;button.textContent='Проверяем…';
   try{
    const before=latest.balance,result=await handlers.submitQuest(current,choices);
    if(closed||!stage.isConnected)return;
    latest=result;const next=allStations(result,current.category==='homework'?'cases':'lab').find(x=>x.id===current.id);if(!next)throw Error('Задание обновилось. Открой его заново.');
    current=next;const delta=result.balance-before;
    if(delta>0){
     status.textContent='Верно! +'+delta+' очков знаний';button.textContent='Отлично!';
     await rewardFlight(stage,delta,onPing);if(closed||!stage.isConnected)return;
     const wallet=stage.closest('.school-world').querySelector('.play-wallet strong');if(wallet)wallet.textContent=String(result.balance);
    }
    render();
   }catch(error){status.textContent=error.message||'Не удалось проверить ответ.';button.disabled=false;button.textContent='Готово';}
   finally{busy=false;close.disabled=false;}
  });
 }
 render();close.focus({preventScroll:true});
 return ()=>{closed=true;close.removeEventListener('click',closeDialog);dialog.removeEventListener('keydown',onKey);dialog.hidden=true;stage.dataset.studying='false';if(header)header.inert=false;};
}
