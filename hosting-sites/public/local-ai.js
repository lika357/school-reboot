import {aiPrompt,normalizeAI} from './local-ai-core.js';
let worker,pending,serial=0;
function reset(message){
  worker?.terminate();worker=null;
  if(pending){clearTimeout(pending.timer);const {reject}=pending;pending=null;reject(new Error(message));}
}
export function cancelLocalAI(){reset('Запуск отменён. Можно повторить позднее.');}
export function runLocalAI(kind,input,progress){
  if(pending)throw new Error('Модель уже работает. Дождитесь окончания либо отмените текущий запрос.');
  if(!globalThis.Worker||!globalThis.WebAssembly)throw new Error('Браузер не поддерживает локальный ИИ.');
  aiPrompt(kind,input);
  if(!worker){
    worker=new Worker(new URL('./local-ai-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
      if(!pending||data.id!==pending.id)return;
      if(data.event==='progress'){pending.progress(data.value);return;}
      const p=pending;clearTimeout(p.timer);pending=null;
      if(data.event==='error'){p.reject(new Error(data.value));return;}
      try{p.resolve(normalizeAI(p.kind,data.value,p.input));}catch(e){p.reject(e);}
    };
    worker.onerror=()=>reset('Браузер не смог запустить ИИ. Можно продолжить работу вручную.');
  }
  return new Promise((resolve,reject)=>{
    const id=++serial;
    pending={id,kind,input,progress,resolve,reject,timer:setTimeout(()=>reset('Превышено время ожидания модели. Можно повторить или продолжить вручную.'),12*60*1000)};
    try{worker.postMessage({id,kind,input});}catch{reset('Не удалось передать данные модели.');}
  });
}
export async function reviewImages(row){
  const result=[];
  const read=async(url)=>{const response=await fetch(url);if(!response.ok)throw Error('Фото недоступно для разбора.');return response.blob();};
  const jpeg=body=>new Blob([Uint8Array.from(atob(body),c=>c.charCodeAt(0))],{type:'image/jpeg'});
  if(row.task_photo)result.push(jpeg(row.task_photo));
  if(row.catalog_id)result.push(await read('/assets/demo-works/'+encodeURIComponent(row.catalog_id)+'.jpg'));
  else if(row.photo)result.push(jpeg(row.photo));
  else throw Error('Для ИИ нужен загруженный снимок решения.');
  return result;
}
