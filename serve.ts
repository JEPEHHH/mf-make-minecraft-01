// A static server for game/ on the loopback address only: no install, no build step, the game's own files
// out of the folder beside it. `node serve.ts` then open the address it prints in desktop Chrome.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const PORT = Number.parseInt(process.env.PORT ?? '', 10) || 8080;

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const path = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const full = join(ROOT, normalize(path).replace(/^(\.\.[/\\])+/, ''));
  if (!full.startsWith(ROOT)) {
    response.writeHead(403, { 'content-type': 'text/plain' }).end('outside the game folder');
    return;
  }
  try {
    const body = await readFile(full);
    response.writeHead(200, {
      'content-type': TYPES[extname(full)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' }).end(`no such file: ${path}`);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Sandcipher on http://localhost:${PORT}/`);
  console.log(`a take, for a screenshot: http://localhost:${PORT}/?shot=play&seed=31`);
});
