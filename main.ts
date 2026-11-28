// Sandcipher's hand-in. Running this program stages the whole entry for the judge: game/ and
// screenshots/ are copied untouched into the output folder, and dossier.json is written next to them
// by make.fun's own library, so the file the gate re-builds matches byte for byte.
//
// Node 22 runs this file directly, standard library only. The grader mounts the repository at /bot and
// gives the program /output; outside the grader MAKEFUN_OUTPUT_DIR picks another folder:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Repository root, wherever this checkout lives.
const REPO = fileURLToPath(new URL('.', import.meta.url));

// Where the entry lands: /output in the grader, whatever the variable names outside it.
const DESTINATION = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The same caps the scorer's gate applies. Only text_max_bytes changes the dossier's bytes; the others
// merely refuse, and passing them means this program fails in the same place the gate would.
const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

// The three things this program owns in the destination. Wiping them first keeps two runs of one
// commit identical even when an earlier take left a file behind.
const OWNED = ['game', 'screenshots', 'dossier.json'] as const;

/** Number of regular files below a folder, the count the closing line reports. */
function countFiles(folder: string): number {
  let files = 0;
  for (const entry of readdirSync(folder)) {
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) files += countFiles(path);
    else files += 1;
  }
  return files;
}

/** Copy one repository folder into the destination, replacing anything already there. */
function place(name: string): void {
  const target = join(DESTINATION, name);
  rmSync(target, { recursive: true, force: true });
  if (name === 'screenshots') mkdirSync(target, { recursive: true });
  const source = join(REPO, name);
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

mkdirSync(DESTINATION, { recursive: true });
OWNED.forEach((name) => rmSync(join(DESTINATION, name), { recursive: true, force: true }));
place('game');
place('screenshots');

// The dossier is built from what actually landed in the destination, never from the repository, so it
// describes the same files the gate sees.
const dossier = buildDossier(DESTINATION, GATE_CAPS);
writeFileSync(join(DESTINATION, 'dossier.json'), dossier);

console.log(
  `Sandcipher handed in to ${DESTINATION}: ` +
    `${countFiles(join(DESTINATION, 'game'))} game files and a dossier of ${dossier.length} bytes`,
);
