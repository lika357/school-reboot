import { readFile,mkdir,writeFile } from 'node:fs/promises';
const assets = {};
const publicDirectory = process.argv[2] || './public';
for(const [url,file,mime,base64] of [
  ['/updates/school-reboot-v34.patch','updates/school-reboot-v34.patch','application/octet-stream',false],
  ['/updates/school-reboot-v34-from-v33.patch','updates/school-reboot-v34-from-v33.patch','application/octet-stream',false],
  ['/updates/school-reboot-v35.patch','updates/school-reboot-v35.patch','application/octet-stream',false],
  ['/updates/school-reboot-v35-from-v34.patch','updates/school-reboot-v35-from-v34.patch','application/octet-stream',false],
  ['/setup-gigachat','setup-gigachat.html','text/html; charset=utf-8',false],
  ['/setup-gigachat.css','setup-gigachat.css','text/css; charset=utf-8',false],
  ['/setup-gigachat.js','setup-gigachat.js','text/javascript; charset=utf-8',false],
  ['/updates/school-reboot-v36-from-v35.patch','updates/school-reboot-v36-from-v35.patch','application/octet-stream',false],
  ['/updates/school-reboot-v37-from-v36.patch','updates/school-reboot-v37-from-v36.patch','application/octet-stream',false],
  ['/','index.html','text/html; charset=utf-8',false],
  ['/app.js','app.js','text/javascript; charset=utf-8',false],
  ['/mirror','mirror.html','text/html; charset=utf-8',false],
  ['/mirror/','mirror.html','text/html; charset=utf-8',false],
  ['/mirror.html','mirror.html','text/html; charset=utf-8',false],
  ['/mirror.css','mirror.css','text/css; charset=utf-8',false],
  ...['mirror','mirror-lesson','mirror-content','mirror-walk'].map(name=>['/'+name+'.js',name+'.js','text/javascript; charset=utf-8',false]),
  ...['archive','atelier','arcade','garden','archive-hero','atelier-hero','arcade-hero','garden-hero'].map(name=>{
    const file='assets/mirror-'+name+'.webp';return ['/'+file,file,'image/webp',true];
  }),
  ['/investigation','investigation.html','text/html; charset=utf-8',false],
  ['/investigation.html','investigation.html','text/html; charset=utf-8',false],
  ['/investigation.css','investigation.css','text/css; charset=utf-8',false],
  ...['investigation','investigation-engine','investigation-world'].map(name=>['/'+name+'.js',name+'.js','text/javascript; charset=utf-8',false]),
  ['/investigation-cases.json','investigation-cases.json','application/json; charset=utf-8',false],
  ['/assets/investigation-fallback.webp','assets/investigation-fallback.webp','image/webp',true],
  ...['volt','mira'].map(name=>['/assets/investigation-'+name+'.webp','assets/investigation-'+name+'.webp','image/webp',true]),
  ...['volt','mira'].flatMap(name=>[['/assets/investigation-'+name+'.glb','assets/investigation-'+name+'.glb','model/gltf-binary',true],['/assets/investigation-'+name+'-v69.webp','assets/investigation-'+name+'-v69.webp','image/webp',true]]),
  ['/assets/investigation-mira-v71.glb','assets/investigation-mira-v71.glb','model/gltf-binary',true],
  ['/assets/investigation-volt-base.glb','assets/investigation-volt-base.glb','model/gltf-binary',true],
  ['/assets/investigation-mira-v71.webp','assets/investigation-mira-v71.webp','image/webp',true],
  ['/assets/investigation-volt-v70.png','assets/investigation-volt-v70.png','image/png',true],
  ['/assets/investigation-forest.webp','assets/investigation-forest.webp','image/webp',true],
  ...['wood','floor'].map(name=>['/assets/investigation-'+name+'.webp','assets/investigation-'+name+'.webp','image/webp',true]),
  ['/gradebook-ui.js','gradebook-ui.js','text/javascript; charset=utf-8',false],
  ['/lab-game.js','lab-game.js','text/javascript; charset=utf-8',false],
  ['/student-ui.js','student-ui.js','text/javascript; charset=utf-8',false],
  ['/assets/dashboard-gray.webp','assets/dashboard-gray.webp','image/webp',true],
  ['/assets/dashboard-ginger.webp','assets/dashboard-ginger.webp','image/webp',true],
  ['/assets/avatar-gray.webp','assets/avatar-gray.webp','image/webp',true],
  ['/assets/avatar-ginger.webp','assets/avatar-ginger.webp','image/webp',true],
  ['/school3d.js','school3d.js','text/javascript; charset=utf-8',false],
  ['/vendor/three.module.min.js','vendor/three.module.min.js','text/javascript; charset=utf-8',false],
  ['/mascots.js','mascots.js','text/javascript; charset=utf-8',false],
  ['/mascot-assets.js','mascot-assets.js','text/javascript; charset=utf-8',false],
  ['/vendor/loaders/DRACOLoader.js','vendor/loaders/DRACOLoader.js','text/javascript; charset=utf-8',false],
  ...['draco_decoder.js','draco_wasm_wrapper.js'].map(name=>['/vendor/draco/'+name,'vendor/draco/'+name,'text/javascript; charset=utf-8',false]),
  ['/vendor/draco/draco_decoder.wasm','vendor/draco/draco_decoder.wasm','application/wasm',true],
  ['/hero-voice.js','hero-voice.js','text/javascript; charset=utf-8',false],
  ['/vendor/geometries/RoundedBoxGeometry.js','vendor/geometries/RoundedBoxGeometry.js','text/javascript; charset=utf-8',false],
  ['/assets/school-beech.webp','assets/school-beech.webp','image/webp',true],
  ['/assets/school-parquet.webp','assets/school-parquet.webp','image/webp',true],
  ['/vendor/loaders/GLTFLoader.js','vendor/loaders/GLTFLoader.js','text/javascript; charset=utf-8',false],
  ['/vendor/utils/BufferGeometryUtils.js','vendor/utils/BufferGeometryUtils.js','text/javascript; charset=utf-8',false],
  ['/assets/mascot-gray.glb','assets/mascot-gray.glb','model/gltf-binary',true],
  ['/assets/mascot-ginger.glb','assets/mascot-ginger.glb','model/gltf-binary',true],
  ...['gray-hat','ginger-hat','gray-glasses','ginger-glasses','gray-sport'].map(name=>['/assets/mascot-'+name+'.glb','assets/mascot-'+name+'.glb','model/gltf-binary',true]),
  ['/assets/pet-gray-sport.webp','assets/pet-gray-sport.webp','image/webp',true],
  ['/game-school.js','game-school.js','text/javascript; charset=utf-8',false],
  ['/assets/pet-gray-hat.webp','assets/pet-gray-hat.webp','image/webp',true],
  ['/assets/pet-ginger-hat.webp','assets/pet-ginger-hat.webp','image/webp',true],
  ['/assets/pet-gray-glasses.webp','assets/pet-gray-glasses.webp','image/webp',true],
  ['/assets/pet-ginger-glasses.webp','assets/pet-ginger-glasses.webp','image/webp',true],
  ['/assets/pet-gray-scarf.webp','assets/pet-gray-scarf.webp','image/webp',true],
  ['/assets/pet-ginger-scarf.webp','assets/pet-ginger-scarf.webp','image/webp',true],
  ['/assets/pet-ginger-bag.webp','assets/pet-ginger-bag.webp','image/webp',true],
  ['/assets/pet-ginger-sport.webp','assets/pet-ginger-sport.webp','image/webp',true],
  ['/assets/pet-gray.webp','assets/pet-gray.webp','image/webp',true],
  ['/assets/pet-ginger.webp','assets/pet-ginger.webp','image/webp',true],
  ['/cases-ui.js','cases-ui.js','text/javascript; charset=utf-8',false],
  ['/practice-ui.js','practice-ui.js','text/javascript; charset=utf-8',false],
  ['/works-ui.js','works-ui.js','text/javascript; charset=utf-8',false],
  ['/learner-profile.js','learner-profile.js','text/javascript; charset=utf-8',false],
  ...['linear_no_errors','linear_one_error','linear_many_errors'].map(name=>{const file='assets/linear-demo/'+name+'.jpg';return ['/'+file,file,'image/jpeg',true];}),
  ['/assets/notebook-demo.svg','assets/notebook-demo.svg','image/svg+xml',false],
  ...Array.from({length:10},(_,i)=>{const file='assets/demo-works/work-'+String(i+1).padStart(2,'0')+'.jpg';return ['/'+file,file,'image/jpeg',true];}),
  ['/style.css','style.css','text/css; charset=utf-8',false],
  ['/assets/access-light.png','assets/access-light.png','image/png',true],
  ['/assets/today-cats.webp','assets/today-cats.webp','image/webp',true],
  ['/assets/classroom-courtyard.webp','assets/classroom-courtyard.webp','image/webp',true],
  ['/assets/classroom-story.webp','assets/classroom-story.webp','image/webp',true],
  ['/assets/school-room.webp','assets/school-room.webp','image/webp',true],
  ['/assets/cats.png','assets/cats.png','image/png',true],
]){
  const body=await readFile(publicDirectory+'/'+file,base64?'base64':'utf8');
  assets[url]={body,mime,base64};
}
// Update and practice-file ZIPs are optional; the source archive never includes itself.
for(const file of ['updates/school-reboot-v44-hosting.zip','updates/school-reboot-final.zip','updates/school-reboot-works.zip','updates/school-gigachat-bridge.zip','updates/school-reboot-v53.zip','updates/school-reboot-v56.zip','updates/school-reboot-v57.zip','updates/school-reboot-v58.zip','updates/school-reboot-v59.zip','updates/school-reboot-v61.zip','updates/school-reboot-v62.zip']){
  try{assets['/'+file]={body:await readFile(publicDirectory+'/'+file,'base64'),mime:'application/zip',base64:true};}
  catch(error){if(error.code!=='ENOENT')throw error;}
}
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
const source=await readFile('worker/index.js','utf8');
const modules = await Promise.all(['gradebook','gigachat','demo-work-bank','work-review','cases-bank','practice','demo-scenario','learner-progress'].map(name=>readFile('worker/'+name+'.js','utf8')));
const stripImports = text => text.replace(/^import .+;\r?\n/gm,'');
await writeFile('dist/server/index.js', 'const assets = '+JSON.stringify(assets)+';\n'+
  [...modules,source].map(stripImports).join('\n'));
await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));
