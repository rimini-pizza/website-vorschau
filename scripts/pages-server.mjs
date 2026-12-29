import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const root = process.argv[2];
const mount = process.argv[3] || '';
const port = Number(process.argv[4] || 4173);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
};

function send(res, code, body, type) {
  res.writeHead(code, { 'content-type': type || 'text/plain; charset=utf-8' });
  res.end(body);
}

function fileFor(urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (mount) {
    if (rel === mount) rel = '/';
    else if (rel.startsWith(mount + '/')) rel = rel.slice(mount.length);
    else return { code: 404 };
  }
  if (rel.endsWith('/')) rel += 'index.html';
  const safe = normalize(rel).replace(/^(\.\.(\/|\\|$))+/, '');
  const abs = join(root, safe);
  if (!abs.startsWith(root)) return { code: 404 };
  if (existsSync(abs) && statSync(abs).isFile()) return { code: 200, abs };
  if (!extname(safe)) {
    const html = abs + '.html';
    if (existsSync(html) && statSync(html).isFile()) return { code: 200, abs: html };
    const idx = join(abs, 'index.html');
    if (existsSync(idx) && statSync(idx).isFile()) return { code: 200, abs: idx };
  }
  return { code: 404 };
}

createServer((req, res) => {
  const hit = fileFor(req.url || '/');
  if (hit.code === 200) {
    const type = types[extname(hit.abs)] || 'application/octet-stream';
    send(res, 200, readFileSync(hit.abs), type);
    return;
  }
  const four = join(root, '404.html');
  if (existsSync(four)) send(res, 404, readFileSync(four), types['.html']);
  else send(res, 404, 'not found');
}).listen(port, '127.0.0.1', () => {
  console.log('pages server', port, mount || '/');
});
