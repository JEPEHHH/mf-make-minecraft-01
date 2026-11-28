// Tile art kept as letter grids. The oneicle uses a 32 by 32 sheet: 'b' leaves the backdrop alone,
// 'a' is the crystal body, 'c' its rim, 'd' the cut face and 'e' the one glint. The four smaller
// sheets (head, body, floor, gate) are built from the same seed hashes as before and exported here so
// all of the drawing data stays in one module.
import { hash3 } from './rng.js';

const UP_STROKES = [
  'oooooooo', 'o#####oo', 'o#######', 'o#######', '########',
  '########', '########', '########',
];
const DOWN_STROKES = [
  'abcabcab', 'bcabcacb', 'cabcabca', 'bacabcab',
  'cbacbcab', 'bcabcabc', 'acbacbca', 'cabcabca',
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

// One helper for every small sheet: walk each cell and let the caller choose its letter.
function letterSheet(rowCount, colCount, letterAt) {
  const rows = [];
  for (let y = 0; y < rowCount; y++) {
    let row = '';
    for (let x = 0; x < colCount; x++) row += letterAt(x, y);
    rows.push(row);
  }
  return rows;
}

function headSheet(noise) {
  return letterSheet(8, 8, (x, y) => (y < 3 ? 'a' : noise(x, y) < 0.34 ? 'b' : 'a'));
}

function bodySheet(seed) {
  return letterSheet(10, 8, (x, y) => {
    const fleck = hash3(x + seed * 8, y + seed) % 100;
    return fleck < 7 ? 'c' : fleck < 22 ? 'b' : 'a';
  });
}

function floorSheet() {
  return letterSheet(8, 8, (x, y) => (hash3(x, y, 77) % 9 === 0 ? 'b' : 'a'));
}

function gateSheet(open) {
  return letterSheet(8, 8, (x, y) => ((y < 4) === open ? 'a' : 'b'));
}

const SHEETS = new Map();

function remember(key, build) {
  if (!SHEETS.has(key)) SHEETS.set(key, build());
  return SHEETS.get(key);
}

export function headTiles(seed) {
  return remember(`head:${seed}`, () => headSheet((x, y) => hash3(x, y, seed) / 4294967296));
}

export function bodyTiles(seed) {
  return remember(`body:${seed}`, () => bodySheet(seed));
}

export function floorTiles() {
  return remember('floor', floorSheet);
}

export function gateTiles(open) {
  return remember(`gate:${open}`, () => gateSheet(open));
}

export const LIGHT_SHEETS = { up: UP_STROKES, down: DOWN_STROKES };
export const SHARD_TILE = CRYSTAL_GRID;
