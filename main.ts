// Sandcipher's hand-in: this repository's game and its screenshots go into /output as they are, and the
// dossier the judge reads is written beside them with make.fun's own library. Node 22 runs this file as
// it is, standard library only, no build and no install.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository the pile is read from, wherever it is checked out to.
const HERE = fileURLToPath(new URL('.', import.meta.url));

// The output folder: /output inside the grader, the variable stands in outside it.
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's own caps: text_max_bytes shapes the dossier's bytes, the rest only refuse what it refuses,
// so passing them in makes the program fail exactly where the scorer would.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Count the files under a folder, the number the last log line reports. */
function countFiles(folder: string): number {
  let total = 0;
  for (const name of readdirSync(folder)) {
    const full = join(folder, name);
    total += statSync(full).isDirectory() ? countFiles(full) : 1;
  }
  return total;
}

/** Empty the parts of the output this entry owns, so two runs of one commit write the same bytes. */
function clearOwned(out: string): void {
  rmSync(join(out, 'game'), { recursive: true, force: true });
  rmSync(join(out, 'screenshots'), { recursive: true, force: true });
  rmSync(join(out, 'dossier.json'), { force: true });
}

/** Copy the game and its screenshots out, then write the dossier from what landed there. */
function handIn(): number {
  mkdirSync(OUT, { recursive: true });
  clearOwned(OUT);
  cpSync(join(HERE, 'game'), join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  if (existsSync(join(HERE, 'screenshots'))) {
    cpSync(join(HERE, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  return dossier.length;
}

const bytes = handIn();
console.log(`Sandcipher handed in to ${OUT}: ${countFiles(join(OUT, 'game'))} game files, a ${bytes} byte dossier`);
