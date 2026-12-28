// Lokale testserver: npm run dev -> http://localhost:5180
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ladder from './api/ladder.js';

const root = fileURLToPath(new URL('.', import.meta.url));
try { process.loadEnvFile(process.env.ENV_FILE || join(root, '.env')); } catch { console.warn('Geen .env gevonden'); }
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf' };
const pub = join(root, 'public');

http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/api/ladder') return ladder(req, res);
  const file = normalize(join(pub, path === '/' ? 'index.html' : path));
  if (!file.startsWith(pub + sep)) { res.statusCode = 403; return res.end(); }
  try {
    const body = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
    res.end(body);
  } catch { res.statusCode = 404; res.end('Niet gevonden'); }
}).listen(5180, '127.0.0.1', () => console.log('http://localhost:5180'));
