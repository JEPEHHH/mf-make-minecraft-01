// Tile art kept as letter sheets. The oneicle is 32 by 32: 'b' leaves the backdrop alone, 'a' is the
// crystal body, 'c' its rim, 'd' the cut face and 'e' the single glint. The four smaller sheets — head,
// body, floor, gate — are grown from the same seed hashes and cached beside it, so all of the drawing data
// stays in one module.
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

// Each row is a run-length stroke: a letter and how many times it repeats.
const CRYSTAL_STROKES = [
  'b32', 'b32', 'b32', 'b32',
  'b9 c15 b8',
  'b8 c1 d15 c1 b7',
  'b7 c1 d15 c1 b8',
  'b6 c1 d11 e3 d3 c1 b7',
  'b5 d2 a15 d2 c1 b7',
  'b5 d2 a15 d2 c1 b7',
  'b6 d2 a13 d2 c1 b8',
  'b7 d2 a11 d2 c1 b9',
  'b8 d2 a9 d2 c1 b10',
  'b9 d2 a7 d2 c1 b11',
  'b10 d2 a5 d2 c1 b12',
  'b11 d2 a2 d3 c1 b13',
  'b12 d5 c1 b14',
  'b12 c1 d3 c1 b15',
  'b11 c1 d3 c1 b16',
  'b10 c1 d3 c1 b17',
  'b9 c1 d3 c1 b18',
  'b8 c1 d3 c1 b19',
  'b7 c1 d3 c1 b20',
  'b6 c1 d3 c1 b21',
  'b5 c1 d3 c1 b22',
  'b4 d2 a3 c1 b22',
  'b5 d2 a1 c2 b22',
  'b6 d1 c2 b23',
  'b32', 'b32', 'b32', 'b32',
];

// Expand one run-length stroke into its row of letters.
function expandStroke(text) {
  let row = '';
  for (const token of text.split(' ')) {
    const letter = token[0];
    for (let repeat = Number(token.slice(1)); repeat > 0; repeat--) row += letter;
  }
  return row;
}

const CRYSTAL_GRID = CRYSTAL_STROKES.map(expandStroke);

// Build a sheet row by row, asking the caller for each cell's letter.
function sheet(rowCount, colCount, letterAt) {
  const rows = [];
  for (let y = 0; y < rowCount; y++) {
    let line = '';
    for (let x = 0; x < colCount; x++) line += letterAt(x, y);
    rows.push(line);
  }
  return rows;
}

// A heap head: a flat top three rows, then a mottled crown.
function headSheet(noise) {
  return sheet(8, 8, (x, y) => (y < 3 || noise(x, y) >= 0.34 ? 'a' : 'b'));
}

// A pillar body flecked from its own seed.
function bodySheet(seed) {
  return sheet(10, 8, (x, y) => {
    const fleck = hash3(x + seed * 8, y + seed) % 100;
    if (fleck < 7) return 'c';
    return fleck < 22 ? 'b' : 'a';
  });
}

// The cracked bed: a sparse scatter of dark cells.
function floorSheet() {
  return sheet(8, 8, (x, y) => (hash3(x, y, 77) % 9 === 0 ? 'b' : 'a'));
}

// The gate mouth: the open half above, or the filled half below.
function gateSheet(open) {
  return sheet(8, 8, (x, y) => ((y < 4) === open ? 'a' : 'b'));
}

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
