import { readFile,mkdir,writeFile } from 'node:fs/promises';
const assets = {};
const publicDirectory = process.argv[2] || './public';
for(const [url,file,mime,base64] of [
  ['/','index.html','text/html; charset=utf-8',false],
  ['/app.js','app.js','text/javascript; charset=utf-8',false],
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
  ['/hero-voice.js','hero-voice.js','text/javascript; charset=utf-8',false],
  ['/vendor/geometries/RoundedBoxGeometry.js','vendor/geometries/RoundedBoxGeometry.js','text/javascript; charset=utf-8',false],
  ['/assets/school-beech.webp','assets/school-beech.webp','image/webp',true],
  ['/assets/school-parquet.webp','assets/school-parquet.webp','image/webp',true],
  ['/vendor/loaders/GLTFLoader.js','vendor/loaders/GLTFLoader.js','text/javascript; charset=utf-8',false],
  ['/vendor/utils/BufferGeometryUtils.js','vendor/utils/BufferGeometryUtils.js','text/javascript; charset=utf-8',false],
  ['/assets/mascot-gray.glb','assets/mascot-gray.glb','model/gltf-binary',true],
  ['/assets/mascot-ginger.glb','assets/mascot-ginger.glb','model/gltf-binary',true],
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
  ['/assets/notebook-demo.svg','assets/notebook-demo.svg','image/svg+xml',false],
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
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
const source=await readFile('worker/index.js','utf8');
const modules = await Promise.all(['gradebook','gigachat','work-review','cases-bank','practice'].map(name=>readFile('worker/'+name+'.js','utf8')));
const stripImports = text => text.replace(/^import .+;\r?\n/gm,'');
await writeFile('dist/server/index.js', 'const assets = '+JSON.stringify(assets)+';\n'+
  [...modules,source].map(stripImports).join('\n'));
await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));
