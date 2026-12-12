// Loopback-only preview. Live AI is opt-in via process environment; no credential in source.
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createInvestigationAI } from './investigation-ai.mjs';
import { createMirrorTopics } from './mirror-topics.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.SCHOOL_PREVIEW_PORT || 4174);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid preview port');
const origin = `http://127.0.0.1:${port}`;
const dataDir = join(root, '.preview-data');
await mkdir(dataDir, { recursive: true });
const db = new DatabaseSync(join(dataDir, 'school.sqlite'));
db.exec(await readFile(join(root, 'drizzle/0000_journals.sql'), 'utf8'));
const liveAI=process.env.GIGACHAT_ENABLED==='true'&&Boolean(process.env.GIGACHAT_AUTH_KEY?.trim());
if(liveAI&&process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw new Error('TLS verification must stay enabled');
const env = { GIGACHAT_ENABLED: liveAI?'true':'false', ...(liveAI?{GIGACHAT_AUTH_KEY:process.env.GIGACHAT_AUTH_KEY.trim(),GIGACHAT_MODEL:process.env.GIGACHAT_MODEL||'GigaChat-2-Max',GIGACHAT_SCOPE:process.env.GIGACHAT_SCOPE||'GIGACHAT_API_PERS',GIGACHAT_DAILY_LIMIT:'20',GIGACHAT_PUBLIC_LIMIT:'20',GIGACHAT_VISITOR_LIMIT:'10'}:{}), DB: { prepare(sql) { const stmt = db.prepare(sql); return { bind(...args) { return { first: async () => stmt.get(...args), run: async () => ({meta: {changes: Number(stmt.run(...args).changes)}}) }; } }; } } };
const worker = (await import('../dist/server/index.js')).default;
const investigationAI=createInvestigationAI(env);
const mirrorTopics=createMirrorTopics(env);
const localRoutes = new Map([['/api/investigation-ai', investigationAI], ['/api/mirror-topics', mirrorTopics]]);
const server = createServer(async (req, res) => {
  try {
    if (req.headers.host !== `127.0.0.1:${port}` || (req.headers.origin && req.headers.origin !== origin) || !req.url?.startsWith('/') || req.url.startsWith('//')) { res.writeHead(403); res.end('Local preview only'); return; }
    const url = new URL(req.url, origin);
    if (url.origin !== origin) { res.writeHead(403); res.end(); return; }
    const headers = new Headers();
    for (const [k,v] of Object.entries(req.headers)) if (v !== undefined && !['oai-authenticated-user-id','connection','transfer-encoding'].includes(k)) headers.set(k,Array.isArray(v)?v.join(', '):v);
    const chunks = []; let size=0;
    if (req.method !== 'GET' && req.method !== 'HEAD') for await (const chunk of req) { size += chunk.length; if(size > 20*1024*1024){ res.writeHead(413);res.end();return; } chunks.push(chunk); }
    const request=new Request(url,{method:req.method,headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
    const handler = localRoutes.get(url.pathname);
    const response = handler ? await handler(request) : await worker.fetch(request,env);
    for(const [k,v] of response.headers) if(k !== 'set-cookie') res.setHeader(k,v);
    const cookies=response.headers.getSetCookie(); if(cookies.length) res.setHeader('Set-Cookie',cookies);
    res.writeHead(response.status);res.end(Buffer.from(await response.arrayBuffer()));
  } catch(e) {console.error(e.message); if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Local preview error'}));}
});
server.on('error', e => {console.error(e.code==='EADDRINUSE'?`Port ${port} is already in use. Close the other preview or set SCHOOL_PREVIEW_PORT.`:e.message);process.exitCode=1;db.close();});
server.listen(port,'127.0.0.1',()=>console.log(`PREVIEW_READY ${origin}\nLocal fictional data only. ${liveAI?'Live GigaChat configured (connection not yet verified).':'Live GigaChat disabled; offline bank available.'} Ctrl+C to stop.`));
