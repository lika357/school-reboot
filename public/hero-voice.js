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
 const voicePicker=document.createElement('select');voicePicker.className='intro-voice-picker';voicePicker.setAttribute('aria-label','Выбрать голос героя');
 const populateVoices=()=>{if(!available)return;const voices=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ru'));voicePicker.replaceChildren();if(!voices.length){voicePicker.hidden=true;return;}voicePicker.hidden=false;const auto=document.createElement('option');auto.value='';auto.textContent='Подобрать голос';voicePicker.append(auto);for(const v of voices){const o=document.createElement('option');o.value=v.voiceURI;o.textContent=v.name.replace(/Microsoft |Google /g,'');voicePicker.append(o);}voicePicker.value=settings[pet+'Voice']||'';};
 voicePicker.addEventListener('change',()=>{settings[pet+'Voice']=voicePicker.value;speak(true);});speakButton.parentElement.insertBefore(voicePicker,status);populateVoices();if(available)window.speechSynthesis.addEventListener('voiceschanged',populateVoices);
 let utterance=null,disposed=false;
 function changeSpeaking(on){stage.dataset.speaking=String(on);speakButton.textContent=on?'■ Остановить':'▶ Озвучить';}
 function cancel(){if(available)window.speechSynthesis.cancel();utterance=null;changeSpeaking(false);}
 function speak(userInitiated=false){
   if(disposed||!available){status.textContent='Озвучка недоступна в этом браузере.';return;}
   if(settings.muted&&!userInitiated)return;
   cancel();
   const speech=window.speechSynthesis,voices=speech.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ru'));
   const female=/irina|svetlana|maria|milena|tatyana|female|жен/i,male=/pavel|dmitry|yuri|male|муж/i;
   const preferred=pet==='ginger'?female:male;
   const score=v=>(preferred.test(v.name)?100:0)+(/natural|online|neural|premium|enhanced/i.test(v.name)?40:0)+(v.localService?4:0);
   const voice=voices.find(v=>v.voiceURI===settings[pet+'Voice'])||voices.slice().sort((a,b)=>score(b)-score(a))[0];
   if(!voice){status.textContent='Установи русский голос в настройках устройства или прочитай реплику.';return;}
   const item=new SpeechSynthesisUtterance(text);utterance=item;item.lang='ru-RU';if(voice)item.voice=voice;
   item.rate=.91;item.pitch=pet==='ginger'?1.025:.985;item.volume=.92;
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
 function stop(){if(disposed)return;disposed=true;cancel();speakButton.removeEventListener('click',play);muteButton.removeEventListener('click',toggle);if(available)window.speechSynthesis.removeEventListener('voiceschanged',populateVoices);}
 current={stop};return stop;
}
