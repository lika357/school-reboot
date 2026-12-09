import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const worker=(await import('../dist/server/index.js')).default;
const routes=['/investigation?hero=ginger','/investigation?hero=gray','/investigation.js?v=68','/investigation-world.js?v=68','/investigation.css?v=68','/assets/investigation-fallback.webp','/assets/investigation-volt.webp','/assets/investigation-mira.webp','/assets/avatar-gray.webp','/assets/avatar-ginger.webp'];
for(const path of routes){const response=await worker.fetch(new Request('https://school.test'+path),{});assert.equal(response.status,200,path);assert.ok((await response.arrayBuffer()).byteLength>50,path);}
const html=await readFile(new URL('../public/investigation.html',import.meta.url),'utf8');for(const id of ['first-camera','overview-camera','full-camera','hero-hud','move-pad','crosshair'])assert.ok(html.includes('id="'+id+'"'),id);
for(const hero of ['gray','ginger'])assert.ok(html.includes('data-invest-hero="'+hero+'"'));
const game=await readFile(new URL('../public/game-school.js',import.meta.url),'utf8');assert.ok(game.includes('/investigation?hero='));
console.log('OK: v68 room routes, two selectable heroes, both camera controls, portrait and fallback assets, old-school hero link.');
