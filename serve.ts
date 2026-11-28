// `node serve.ts` serves game/ at http://localhost:8080 for desktop Chrome. It listens on the loopback
// address only, resolves every request inside game/, and makes no outbound call: no install, no build.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_DIR = resolve(fileURLToPath(new URL('./game', import.meta.url)));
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

// Split a request path into a file below game/, or null if it would climb out. A folder request becomes
// that folder's index.html.
function resolveRequest(pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (decoded.endsWith('/')) decoded += 'index.html';
  if (!decoded.startsWith('/')) decoded = `/${decoded}`;

  const full = resolve(GAME_DIR, `.${decoded}`);
  if (full === GAME_DIR) return full;
  return full.startsWith(GAME_DIR + sep) ? full : null;
}

const server = createServer(async (request, response) => {
  const asked = new URL(request.url ?? '/', 'http://localhost');
  const target = resolveRequest(asked.pathname);

  if (target === null) {
    response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('outside the game folder');
    return;
  }

  try {
    const content = await readFile(target);
    response.writeHead(200, {
      'content-type': TYPES[extname(target)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    response.end(content);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end(`no such file: ${asked.pathname}`);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Sandcipher served from ${GAME_DIR}`);
  console.log(`open http://localhost:${PORT}/ in desktop Chrome`);
  console.log(`a staged take, e.g. http://localhost:${PORT}/?shot=play&seed=31`);
});
