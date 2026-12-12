import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const port = Number(process.env.MIRROR_PORT || 4178);

createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    const url = new URL(req.url, 'http://localhost');
    const route = ['/', '/mirror', '/mirror/'].includes(url.pathname) ? '/index.html' : decodeURIComponent(url.pathname);
    const file = resolve(root, '.' + route);
    const type = mime[extname(file)];
    if (!file.startsWith(root + sep) || !type) return res.writeHead(404).end();
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('MIRROR: http://127.0.0.1:' + port));
