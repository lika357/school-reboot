import { readFile,mkdir,writeFile } from 'node:fs/promises';
const assets = {};
const publicDirectory = process.argv[2] || './public';
for(const [url,file,mime,base64] of [
  ['/','index.html','text/html; charset=utf-8',false],
  ['/app.js','app.js','text/javascript; charset=utf-8',false],
  ['/gradebook-ui.js','gradebook-ui.js','text/javascript; charset=utf-8',false],
  ['/style.css','style.css','text/css; charset=utf-8',false],
  ['/assets/access-light.png','assets/access-light.png','image/png',true],
  ['/assets/cats.png','assets/cats.png','image/png',true],
]){
  const body=await readFile(publicDirectory+'/'+file,base64?'base64':'utf8');
  assets[url]={body,mime,base64};
}
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
const source=await readFile('worker/index.js','utf8');
const gradebook=await readFile('worker/gradebook.js','utf8');
await writeFile('dist/server/index.js', 'const assets = '+JSON.stringify(assets)+';\n'+gradebook+'\n'+
  source.replace("import { assets } from './assets.js';","").replace("import { gradebookView, gradeDetails, sampleGrades } from './gradebook.js';",""));
await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));
