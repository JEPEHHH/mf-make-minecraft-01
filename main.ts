// The hand-in program. It stages game/ and screenshots/ into the output folder, then asks make.fun's own
// library to describe exactly what landed there. Both runs of a commit must leave identical bytes, so the
// three files this program owns are removed before anything is copied.
//
// Node 22 executes the file directly with the standard library alone. The grader mounts the repository at
// /bot and writes /output; anywhere else MAKEFUN_OUTPUT_DIR names the destination:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root, read off this module's own address.
const ROOT = fileURLToPath(new URL('.', import.meta.url));

// Under the grader this lands on /output; outside it, on the folder named in the environment.
const OUTPUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's caps, restated here: the dossier's text cap changes the bytes written, and the rest are the
// very refusals the gate applies.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

// Clearing these first keeps two runs over one commit identical.
const OWNED = ['game', 'screenshots', 'dossier.json'];

// Count the regular files below a folder, the number the closing line reports.
function regularFiles(folder: string): number {
  const pending = [folder];
  let found = 0;

  while (pending.length > 0) {
    const here = pending.pop() as string;

    for (const name of readdirSync(here)) {
      const path = join(here, name);
      if (statSync(path).isDirectory()) pending.push(path);
      else found += 1;
    }
  }

  return found;
}

// Copy one repository folder over its destination. screenshots/ is created even when the repository holds
// none, so the dossier always describes the folder the gate expects.
function stage(name: string): void {
  const destination = join(OUTPUT, name);
  rmSync(destination, { recursive: true, force: true });

  if (name === 'screenshots') mkdirSync(destination, { recursive: true });

  const origin = join(ROOT, name);
  if (existsSync(origin)) cpSync(origin, destination, { recursive: true });
}

mkdirSync(OUTPUT, { recursive: true });
for (const name of OWNED) rmSync(join(OUTPUT, name), { recursive: true, force: true });

stage('game');
stage('screenshots');

// Describe the destination, never the repository: this is what the scorer will see.
const dossier = buildDossier(OUTPUT, CAPS);
writeFileSync(join(OUTPUT, 'dossier.json'), dossier);

const gameFiles = regularFiles(join(OUTPUT, 'game'));
console.log(`Sandcipher handed in to ${OUTPUT}: ${gameFiles} game files, dossier ${dossier.length} bytes`);
