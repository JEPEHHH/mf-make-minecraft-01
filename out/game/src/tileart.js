// The oneicle is drawn from a 32 by 32 letter grid: 'b' is the empty backdrop, 'a' the crystal body,
// 'c' its rim, 'd' the cut face and 'e' the single bright glint. The smaller sheets that once served
// the spire stay exported here so all of the tile art lives in one file.
import { hash3 } from './rng.js';

const LIT_UP = [
  'oooooooo', 'o#####oo', 'o#######', 'o#######', '########',
  '########', '########', '########',
];
const LIT_DOWN = [
  'abcabcab', 'bcabcacb', 'cabcabca', 'bacabcab',
  'cbacbcab', 'bcabcabc', 'acbacbca', 'cabcabca',
];

const CRYSTAL = [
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

// A pillar head: three sky-bright rows over a face flecked by the seed's noise.
function headSheet(noise) {
  const rows = [];
  for (let y = 0; y < 8; y++) {
    let row = '';
    for (let x = 0; x < 8; x++) row += y < 3 ? 'a' : noise(x, y) < 0.34 ? 'b' : 'a';
    rows.push(row);
  }
  return rows;
}

// A packed body: mostly the base tone, with a few darker flecks for grain.
function bodySheet(seed) {
  const rows = [];
  for (let y = 0; y < 10; y++) {
    let row = '';
    for (let x = 0; x < 8; x++) {
      const h = hash3(x + seed * 8, y + seed) % 100;
      row += h < 7 ? 'c' : h < 22 ? 'b' : 'a';
    }
    rows.push(row);
  }
  return rows;
}

function floorSheet() {
  const rows = [];
  for (let y = 0; y < 8; y++) {
    let row = '';
    for (let x = 0; x < 8; x++) row += hash3(x, y, 77) % 9 === 0 ? 'b' : 'a';
    rows.push(row);
  }
  return rows;
}

// An open gate shows its top half bright; a shut one shows the bottom half.
function gateSheet(open) {
  const rows = [];
  for (let y = 0; y < 8; y++) {
    let row = '';
    for (let x = 0; x < 8; x++) row += (y < 4) === open ? 'a' : 'b';
    rows.push(row);
  }
  return rows;
}

const CACHE = new Map();

function cached(key, build) {
  if (!CACHE.has(key)) CACHE.set(key, build());
  return CACHE.get(key);
}

export function headTiles(seed) {
  return cached(`head${seed}`, () => headSheet((x, y) => hash3(x, y, seed) / 4294967296));
}

export function bodyTiles(seed) {
  return cached(`body${seed}`, () => bodySheet(seed));
}

export function floorTiles() {
  return cached('floor', floorSheet);
}

export function gateTiles(open) {
  return cached(`gate${open}`, () => gateSheet(open));
}

export const LIGHT_SHEETS = { up: LIT_UP, down: LIT_DOWN };
export const SHARD_TILE = CRYSTAL;
