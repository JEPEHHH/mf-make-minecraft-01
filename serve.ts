// `node serve.ts` puts game/ on http://localhost:8080 for desktop Chrome. It is a small static file
// server, bound to the loopback address, reading only from the game folder beside this file: no
// install, no build step, no request that leaves the machine.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_ROOT = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const PORT = Number.parseInt(process.env.PORT ?? '', 10) || 8080;

const MIME: Record<string, string> = {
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

/**
 * Turn a request path into a file inside game/, or null when it would reach outside. A request for a
 * folder becomes that folder's index.html.
 */
function fileFor(pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.endsWith('/')) decoded += 'index.html';
  if (!decoded.startsWith('/')) decoded = `/${decoded}`;
  const candidate = resolve(GAME_ROOT, `.${decoded}`);
  if (candidate !== GAME_ROOT && !candidate.startsWith(GAME_ROOT + sep)) return null;
  return candidate;
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url ?? '/', 'http://localhost');
  const file = fileFor(requestUrl.pathname);
  if (file === null) {
    response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }).end('outside the game folder');
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, {
      'content-type': MIME[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end(`no such file: ${requestUrl.pathname}`);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Sandcipher served from ${GAME_ROOT}`);
  console.log(`open http://localhost:${PORT}/ in desktop Chrome`);
  console.log(`a staged take, e.g. http://localhost:${PORT}/?shot=play&seed=31`);
});
