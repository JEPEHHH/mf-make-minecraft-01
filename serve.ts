// `node serve.ts` serves game/ on http://localhost:8080 for desktop Chrome. It binds the loopback address
// only, reads nothing outside game/, and makes no outbound request: no install and no build step.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = resolve(fileURLToPath(new URL('./game', import.meta.url)));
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
 * Map a URL path to a file below game/, or null if the path would escape it. A trailing slash asks for
 * that folder's index.html.
 */
function locate(pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (path.endsWith('/')) path += 'index.html';
  if (!path.startsWith('/')) path = `/${path}`;

  const full = resolve(GAME, `.${path}`);
  if (full !== GAME && !full.startsWith(GAME + sep)) return null;
  return full;
}

const server = createServer(async (request, response) => {
  const asked = new URL(request.url ?? '/', 'http://localhost');
  const file = locate(asked.pathname);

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
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end(`no such file: ${asked.pathname}`);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Sandcipher served from ${GAME}`);
  console.log(`open http://localhost:${PORT}/ in desktop Chrome`);
  console.log(`a staged take, e.g. http://localhost:${PORT}/?shot=play&seed=31`);
});
