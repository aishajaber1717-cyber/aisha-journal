// خادم محلي: node scripts/dev.mjs  → http://localhost:8788 (يبني أولًا، و/api تجريبي في الذاكرة)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, extname } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
execFileSync('node', [join(root, 'scripts/build.mjs')], { stdio: 'inherit' });
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.xml': 'application/xml', '.txt': 'text/plain' };
const mem = { comments: [], subs: [] };
const send = (res, c, o) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/comments' && req.method === 'GET') return send(res, 200, []);
  if (u.pathname.startsWith('/api/') && req.method === 'POST') {
    let b = ''; for await (const c of req) b += c;
    (u.pathname.endsWith('comments') ? mem.comments : mem.subs).push(JSON.parse(b));
    return send(res, 201, { ok: true });
  }
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  try { const f = await readFile(join(root, 'dist', p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); }
  catch { try { const f = await readFile(join(root, 'dist/404.html')); res.writeHead(404, { 'content-type': types['.html'] }); res.end(f); } catch { res.writeHead(404); res.end(); } }
}).listen(8788, () => console.log('http://localhost:8788'));
