// Zero-dependency static server + /avatar/<seed>.svg route.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateAvatar, parseQuery } from '../src/keralavatar.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 5178;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed');

    const m = /^\/avatar\/(.+?)(?:\.svg)?$/.exec(url.pathname);
    if (m) {
      let seed;
      try { seed = decodeURIComponent(m[1]); } catch { return send(res, 400, 'Bad seed encoding'); }
      if (seed.length > 256) return send(res, 400, 'Seed too long (max 256 chars)');
      const { svg } = generateAvatar(seed, parseQuery(url.search));
      return send(res, 200, req.method === 'HEAD' ? '' : svg, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      });
    }

    let rel;
    try { rel = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Bad path'); }
    if (rel.includes('\0')) return send(res, 400, 'Bad path');
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(ROOT, '.' + path.sep + rel.replace(/^[/\\]+/, ''));
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden');

    const st = await stat(file).catch(() => null);
    if (!st || !st.isFile()) return send(res, 404, 'Not Found');
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (err) {
    send(res, 500, 'Internal Server Error: ' + (err && err.message));
  }
});

server.listen(PORT, () => {
  console.log(`keralavatar serving ${ROOT} at http://localhost:${PORT}/ (avatars at /avatar/<seed>.svg)`);
});
