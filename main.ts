// Sandcipher's hand-in. Running this program stages the whole entry for the judge: game/ and
// screenshots/ are copied untouched into the output folder, and dossier.json is written beside them by
// make.fun's own library, so the file the gate rebuilds matches byte for byte.
//
// Node 22 runs this file directly, standard library only. The grader mounts the repository at /bot and
// gives the program /output; outside the grader MAKEFUN_OUTPUT_DIR names another folder:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Repository root, wherever this checkout lives.
const ROOT = fileURLToPath(new URL('.', import.meta.url));

// Where the entry lands: /output under the grader, whatever the variable names outside it.
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's own caps. Only text_max_bytes changes the dossier's bytes; the rest merely refuse, and
// passing them means this program fails in the same place the gate would.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

// The three things this program owns in the destination; clearing them first keeps two runs of one
// commit identical even when an earlier take left a file behind.
const OWNED = ['game', 'screenshots', 'dossier.json'];

// Regular files below a folder, the count the closing line reports.
function countFiles(folder: string): number {
  let total = 0;
  for (const entry of readdirSync(folder)) {
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) total += countFiles(path);
    else total += 1;
  }
  return total;
}

// Copy one repository folder into the destination, replacing anything already there. screenshots/ gets
// an empty folder even when the repository has none, so the gate sees the folder it expects.
function copyIn(name: string): void {
  const target = join(OUT, name);
  rmSync(target, { recursive: true, force: true });
  if (name === 'screenshots') mkdirSync(target, { recursive: true });
  const source = join(ROOT, name);
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

mkdirSync(OUT, { recursive: true });
for (const name of OWNED) rmSync(join(OUT, name), { recursive: true, force: true });
copyIn('game');
copyIn('screenshots');

// The dossier is built from what actually landed in the destination, never from the repository, so it
// describes exactly the files the gate sees.
const dossier = buildDossier(OUT, CAPS);
writeFileSync(join(OUT, 'dossier.json'), dossier);

console.log(
  `Sandcipher handed in to ${OUT}: ` +
    `${countFiles(join(OUT, 'game'))} game files and a dossier of ${dossier.length} bytes`,
);
