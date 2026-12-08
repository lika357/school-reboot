// Browser-local Russian text-to-speech. No network voice cloning or external keys.
let current=null;
export function stopHeroVoice(){
 if(current){current.stop();current=null;}
}
export function attachHeroVoice(stage,pet,settings={}){
 stopHeroVoice();
 const speakButton=stage.querySelector('[data-intro-voice]'),muteButton=stage.querySelector('[data-intro-voice-toggle]'),status=stage.querySelector('[data-intro-voice-status]');
 const text=[stage.querySelector('.story-bubble h3')?.textContent,stage.querySelector('.story-bubble p')?.textContent].filter(Boolean).join(' ');
 if(!speakButton||!muteButton)return ()=>{};
 const available='speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
 let utterance=null,disposed=false;
 function changeSpeaking(on){stage.dataset.speaking=String(on);speakButton.textContent=on?'■ Остановить':'▶ Озвучить';}
 function cancel(){if(available)window.speechSynthesis.cancel();utterance=null;changeSpeaking(false);}
 function speak(userInitiated=false){
   if(disposed||!available){status.textContent='Озвучка недоступна в этом браузере.';return;}
   if(settings.muted&&!userInitiated)return;
   cancel();
   const speech=window.speechSynthesis,voices=speech.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ru'));
   const female=/irina|svetlana|maria|milena|tatyana|female|жен/i,male=/pavel|dmitry|yuri|male|муж/i;
   const voice=voices.find(v=>(pet==='ginger'?female:male).test(v.name))||voices[0];
   const item=new SpeechSynthesisUtterance(text);utterance=item;item.lang='ru-RU';if(voice)item.voice=voice;
   item.rate=.94;item.pitch=pet==='ginger'?1.10:1.00;item.volume=.92;
   item.onstart=()=>{if(utterance!==item||disposed)return;changeSpeaking(true);status.textContent='';};
   item.onend=()=>{if(utterance===item){utterance=null;changeSpeaking(false);}};
   item.onerror=event=>{if(utterance!==item||disposed)return;utterance=null;changeSpeaking(false);if(event.error!=='interrupted'&&event.error!=='canceled')status.textContent='Нажми «Озвучить». Если звук не появится, добавь русский голос в настройках устройства.';};
   try{speech.speak(item);}catch{status.textContent='Не удалось запустить озвучку. Попробуй нажать кнопку.';}
 }
 function toggle(){settings.muted=!settings.muted;muteButton.setAttribute('aria-pressed',String(settings.muted));muteButton.textContent=settings.muted?'🔇 Звук выкл.':'🔊 Звук вкл.';if(settings.muted)cancel();else speak(true);}
 function play(){if(stage.dataset.speaking==='true'){cancel();return;}speak(true);}
 speakButton.addEventListener('click',play);muteButton.addEventListener('click',toggle);
 muteButton.setAttribute('aria-pressed',String(Boolean(settings.muted)));muteButton.textContent=settings.muted?'🔇 Звук выкл.':'🔊 Звук вкл.';
 if(available&&!settings.muted)speak();else if(!available)status.textContent='Озвучка недоступна в этом браузере.';
 function stop(){if(disposed)return;disposed=true;cancel();speakButton.removeEventListener('click',play);muteButton.removeEventListener('click',toggle);}
 current={stop};return stop;
}
