// Tile art kept as letter grids. The oneicle is a 32 by 32 sheet: 'b' leaves the backdrop alone, 'a' is
// the crystal body, 'c' its rim, 'd' the cut face and 'e' its single glint. The four smaller sheets
// (head, body, floor, gate) come from the same seed hashes as before and are exported beside it, so all
// of the drawing data stays in one module.
import { hash3 } from './rng.js';

const UP_STROKES = [
  'oooooooo',
  'o#####oo',
  'o#######',
  'o#######',
  '########',
  '########',
  '########',
  '########',
];

const DOWN_STROKES = [
  'abcabcab',
  'bcabcacb',
  'cabcabca',
  'bacabcab',
  'cbacbcab',
  'bcabcabc',
  'acbacbca',
  'cabcabca',
];

const CRYSTAL_GRID = [
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbcccccccccccccccbbbbbbbb',
  'bbbbbbbbcdddddddddddddddcbbbbbbb',
  'bbbbbbbcdddddddddddddddcbbbbbbbb',
  'bbbbbbcdddddddddddeeedddcbbbbbbb',
  'bbbbbddaaaaaaaaaaaaaaaddcbbbbbbb',
  'bbbbbddaaaaaaaaaaaaaaaddcbbbbbbb',
  'bbbbbbddaaaaaaaaaaaaaddcbbbbbbbb',
  'bbbbbbbddaaaaaaaaaaaddcbbbbbbbbb',
  'bbbbbbbbddaaaaaaaaaddcbbbbbbbbbb',
  'bbbbbbbbbddaaaaaaaddcbbbbbbbbbbb',
  'bbbbbbbbbbddaaaaaddcbbbbbbbbbbbb',
  'bbbbbbbbbbbddaadddcbbbbbbbbbbbbb',
  'bbbbbbbbbbbbdddddcbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbcdddcbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbcdddcbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbcdddcbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbcdddcbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbcdddcbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbcdddcbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbcdddcbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbcdddcbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbddaaacbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbddaccbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbdccbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
];

// Walk every cell of a sheet and let the caller pick its letter.
function sheet(rowCount, colCount, letterAt) {
  const rows = [];
  for (let y = 0; y < rowCount; y++) {
    const line = [];
    for (let x = 0; x < colCount; x++) line.push(letterAt(x, y));
    rows.push(line.join(''));
  }
  return rows;
}

const headSheet = (noise) => sheet(8, 8, (x, y) => (y < 3 ? 'a' : noise(x, y) < 0.34 ? 'b' : 'a'));

const bodySheet = (seed) =>
  sheet(10, 8, (x, y) => {
    const fleck = hash3(x + seed * 8, y + seed) % 100;
    if (fleck < 7) return 'c';
    return fleck < 22 ? 'b' : 'a';
  });

const floorSheet = () => sheet(8, 8, (x, y) => (hash3(x, y, 77) % 9 === 0 ? 'b' : 'a'));

const gateSheet = (open) => sheet(8, 8, (x, y) => ((y < 4) === open ? 'a' : 'b'));

const CACHE = new Map();

function remembered(key, build) {
  if (!CACHE.has(key)) CACHE.set(key, build());
  return CACHE.get(key);
}

export function headTiles(seed) {
  return remembered(`head:${seed}`, () => headSheet((x, y) => hash3(x, y, seed) / 4294967296));
}

export function bodyTiles(seed) {
  return remembered(`body:${seed}`, () => bodySheet(seed));
}

export function floorTiles() {
  return remembered('floor', floorSheet);
}

export function gateTiles(open) {
  return remembered(`gate:${open}`, () => gateSheet(open));
}

export const LIGHT_SHEETS = { up: UP_STROKES, down: DOWN_STROKES };
export const SHARD_TILE = CRYSTAL_GRID;
