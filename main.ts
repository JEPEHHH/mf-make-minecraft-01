// Sandcipher's hand-in: this repository's game and its screenshots go into /output as they are, and the
// dossier the judge reads is written beside them. Node 22 runs this straight, standard library only.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's own caps: text_max_bytes shapes the bytes, the others refuse what the scorer refuses.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Every file under a folder, summed. */
function fileCount(folder) {
  let n = 0;
  for (const name of readdirSync(folder)) {
    const full = join(folder, name);
    n += statSync(full).isDirectory() ? fileCount(full) : 1;
  }
  return n;
}

/** Copy the entry out and write its dossier; the output folder starts clean so two runs agree. */
function hand() {
  mkdirSync(OUT, { recursive: true });
  for (const part of ['game', 'screenshots']) rmSync(join(OUT, part), { recursive: true, force: true });
  cpSync(join(HERE, 'game'), join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  if (existsSync(join(HERE, 'screenshots'))) cpSync(join(HERE, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  return dossier.length;
}

const bytes = hand();
console.log(`Sandcipher handed in to ${OUT}: ${fileCount(join(OUT, 'game'))} game files, ${bytes} bytes of dossier`);
