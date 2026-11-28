// Sandcipher's hand-in program. Two runs of the same commit must leave /output byte for byte the same:
// the program first clears the three things it owns, then copies game/ and screenshots/ from the
// repository, and finally lets make.fun's own library write dossier.json from what actually landed.
//
// The grader runs it as `node main.ts` with the repository read-only at /bot, Node 22, no network and no
// installed packages. Outside the grader, MAKEFUN_OUTPUT_DIR names another folder to write into:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The checkout root: this file's own folder, wherever the repository sits.
const REPO = fileURLToPath(new URL('.', import.meta.url));

// The destination: /output under the grader, or the folder the environment variable names.
const DEST = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's limits. Only text_max_bytes changes the dossier's content; the others simply say what the
// gate would refuse, so this program is held to the same shape.
const LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

// Everything this program writes itself. Clearing these first makes a second run match the first even if
// an earlier take left a stray file behind.
const MINE = ['game', 'screenshots', 'dossier.json'];

// How many regular files sit below a folder, for the closing line.
function tally(folder: string): number {
  let count = 0;
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) count += tally(path);
    else count += 1;
  }
  return count;
}

// Replace one destination folder with the repository's copy. screenshots/ exists even when the repository
// has none, so the gate always finds the folder it looks for.
function install(name: string): void {
  const target = join(DEST, name);
  rmSync(target, { recursive: true, force: true });
  if (name === 'screenshots') mkdirSync(target, { recursive: true });
  const source = join(REPO, name);
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

mkdirSync(DEST, { recursive: true });
for (const name of MINE) rmSync(join(DEST, name), { recursive: true, force: true });
install('game');
install('screenshots');

// Build the dossier from the destination, not the repository, so it describes exactly the files the
// scorer receives.
const dossier = buildDossier(DEST, LIMITS);
writeFileSync(join(DEST, 'dossier.json'), dossier);

const files = tally(join(DEST, 'game'));
console.log(`Sandcipher handed in to ${DEST}: ${files} game files, dossier ${dossier.length} bytes`);
