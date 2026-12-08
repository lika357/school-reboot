import {aiPrompt,normalizeAI,parseAI,mathTopic,reviewRecognizedPhoto} from './local-ai-core.js';
let library,modelKind,model,processor,strategy,visionFailed=false;
const send=(id,event,value)=>self.postMessage({id,event,value});
async function release(){
  if(model?.dispose)await model.dispose();
  model=null;processor=null;modelKind=null;strategy=null;
}
async function load(kind,id){
  if(modelKind===kind&&model)return;
  await release();
  if(!library){
    send(id,'progress','Подключаем движок модели…');
    library=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    library.env.allowLocalModels=false;
    library.env.useBrowserCache=true;
    library.env.backends.onnx.wasm.numThreads=1;
    library.env.backends.onnx.wasm.proxy=false;
  }
  const adapter=await globalThis.navigator.gpu?.requestAdapter().catch(()=>null);
  const progress_callback=p=>{
    const name=String(p.file||'').split('/').pop();
    if(p.status==='progress'&&Number.isFinite(p.progress))send(id,'progress','Загрузка '+name+' · '+Math.round(p.progress)+'%');
    else if(p.status==='ready')send(id,'progress','Модель готова. Начинаем анализ…');
    else if(p.status==='initiate')send(id,'progress','Подготовка '+name+'…');
  };
  if(kind==='homework'){
    model=await library.pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{device:adapter?'webgpu':'wasm',dtype:'q4',progress_callback});
    strategy='language';
  }else if(!visionFailed&&adapter?.features.has('shader-f16')&&(globalThis.navigator.deviceMemory??8)>=8){
    const repo='onnx-community/Qwen2-VL-2B-Instruct';
    send(id,'progress','Используем визуальную модель Qwen2-VL…');
    try{
      processor=await library.AutoProcessor.from_pretrained(repo,{progress_callback});
      model=await library.Qwen2VLForConditionalGeneration.from_pretrained(repo,{device:'webgpu',dtype:{embed_tokens:'fp16',vision_encoder:'fp16',decoder_model_merged:'q4f16'},progress_callback});
      strategy='vision';
    }catch(error){
      visionFailed=true;
      await release();
      throw new Error('Модель визуального анализа не запустилась. Повторите запрос для более лёгкого режима распознавания текста.');
    }
  }else{
    // Compact multimodal OCR runs without FP16 or WebGPU. It transcribes the
    // picture; exact supported math is checked separately, ambiguous text is
    // returned as a manual review note, never a successful grade.
    const repo='onnx-community/Florence-2-base-ft';
    send(id,'progress','Используем облегчённое распознавание фото…');
    processor=await library.AutoProcessor.from_pretrained(repo,{progress_callback});
    model=await library.Florence2ForConditionalGeneration.from_pretrained(repo,{device:'wasm',dtype:'q8',progress_callback});
    strategy='ocr';
  }
  modelKind=kind;
}
async function readImages(blobs){
  const images=[];
  for(const blob of blobs){
    const image=await library.RawImage.fromBlob(blob);
    const ratio=Math.min(1,1000/Math.max(image.width,image.height));
    images.push(ratio<1?await image.resize(Math.max(1,Math.round(image.width*ratio)),Math.max(1,Math.round(image.height*ratio))):image);
  }
  return images;
}
async function recognizeOCR(image){
  const task='<OCR>';
  const prompts=processor.construct_prompts(task);
  const inputs=await processor(image,prompts);
  const generated=await model.generate({...inputs,max_new_tokens:750,do_sample:false});
  const decoded=processor.batch_decode(generated,{skip_special_tokens:false})[0];
  const result=processor.post_process_generation(decoded,task,image.size)?.[task];
  return typeof result==='string'?result:'';
}
async function generateText(prompt,max_new_tokens){
  const output=await model([{role:'system',content:'Ответь только JSON. Соблюдай указанный формат.'},{role:'user',content:prompt}],{max_new_tokens,do_sample:false,return_full_text:false});
  let answer=output[0].generated_text;
  if(Array.isArray(answer))answer=answer.at(-1)?.content;
  return answer;
}
let busy=false;
self.onmessage=async({data:{id,kind,input}})=>{
  if(busy){send(id,'error','Модель уже выполняет запрос.');return;}
  busy=true;
  try{
    const prompt=aiPrompt(kind,input);
    await load(kind,id);
    let result;
    if(kind==='homework'){
      const math=mathTopic(input);
      send(id,'progress',math?'Модель подбирает условия задач…':'Модель составляет черновик…');
      const maxTokens=math?(Number(input.count)===1?150:260):Number(input.count)===1?360:900;
      const verifyAnswer=answer=>{
        const parsed=parseAI(answer);
        if(math&&(!Array.isArray(parsed.questions)||parsed.questions.some(q=>!Number.isInteger(q?.a)||!Number.isInteger(q?.b)||!Number.isInteger(q?.c))))throw new Error('Модель не предложила допустимые параметры задач.');
        return normalizeAI(kind,parsed,input);
      };
      let answer=await generateText(prompt,maxTokens);
      try{result=verifyAnswer(answer);}catch(firstError){
        if(!math)throw firstError;
        send(id,'progress','Проверяем условия и уточняем запрос…');
        // One new real generation if the first set of coefficients is unusable.
        answer=await generateText(prompt+' В предыдущем ответе были недопустимые или одинаковые условия. Выбери новые допустимые значения; каждый набор отличается.',maxTokens);
        result=verifyAnswer(answer);
      }
    }else{
      const images=await readImages(input.images);
      if(strategy==='ocr'){
        const recognized=[];
        for(let i=0;i<images.length;i++){
          send(id,'progress','Распознаём фото '+(i+1)+' из '+images.length+'…');
          recognized.push(await recognizeOCR(images[i]));
        }
        send(id,'progress','Сопоставляем распознанные ответы с условиями…');
        result=reviewRecognizedPhoto(recognized.at(-1),{...input,task:input.task?.trim()||(images.length===2?recognized[0]:'')});
      }else{
        send(id,'progress','Анализируем фото работы…');
        const messages=[{role:'user',content:[...images.map(()=>({type:'image'})),{type:'text',text:prompt}]}];
        const text=processor.apply_chat_template(messages,{add_generation_prompt:true});
        const inputs=await processor(text,images);
        const output=await model.generate({...inputs,max_new_tokens:1300,do_sample:false});
        const answer=processor.batch_decode(output.slice(null,[inputs.input_ids.dims.at(-1),null]),{skip_special_tokens:true})[0];
        result=normalizeAI(kind,answer,input);
      }
    }
    send(id,'result',result);
  }catch(error){
    const message=String(error?.message||'');
    send(id,'error',/^Модель |^Для |^Введите /.test(message)?message:'Не удалось запустить модель или завершить анализ. Проверьте интернет, свободную память и поддержку браузера. Ручная проверка доступна.');
  }finally{busy=false;}
};
