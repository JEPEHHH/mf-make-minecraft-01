// Every glyph is an 8 by 8 letter grid packed into one string of common letters, one line per row, so
// the art can be read and retouched as art. The sheets are the top of the pillar, its packed body, the
// cracked floor, the light, and the shard.
import { hash3 } from './rng.js';

// The light maps: an 8 by 8 window of the sun one row down a shaft.
const UV = [
  'oooooooo',
  'o#####oo',
  'o#######',
  'o#######',
  '########',
  '########',
  '########',
  '########',
];
const UD = [
  'abcabcab',
  'bcabcacb',
  'cabcabca',
  'bacabcab',
  'cbacbcab',
  'bcabcabc',
  'acbacbca',
  'cabcabca',
];

// The shard art, one per tint row of the thing.
const BC = [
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

// Light on the head of the pillar: a soft run of sky-coloured tiles with a pale sun in it.
function headSheet(pick) {
  const rows = [];
  for (let y = 0; y < 8; y++) {
    let row = '';
    for (let x = 0; x < 8; x++) row += y < 3 ? 'a' : pick(x, y) < 0.34 ? 'b' : 'a';
    rows.push(row);
  }
  return rows;
}

// The packed body of the pillar: a kind mix, one darker mark every few tiles so a body has texture.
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

// The cracked floor: a hard bed under everything, one crack tile in three.
function floorSheet() {
  const rows = [];
  for (let y = 0; y < 8; y++) {
    let row = '';
    for (let x = 0; x < 8; x++) row += hash3(x, y, 77) % 9 === 0 ? 'b' : 'a';
    rows.push(row);
  }
  return rows;
}

// The rune gate: a lit bar over a dim one, and a lit stud over a dim one.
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

export function headTiles(seed) {
  const key = `head${seed}`;
  if (!CACHE.has(key)) CACHE.set(key, headSheet((x, y) => hash3(x, y, seed) / 4294967296));
  return CACHE.get(key);
}

export function bodyTiles(seed) {
  const key = `body${seed}`;
  if (!CACHE.has(key)) CACHE.set(key, bodySheet(seed));
  return CACHE.get(key);
}

export function floorTiles() {
  if (!CACHE.has('floor')) CACHE.set('floor', floorSheet());
  return CACHE.get('floor');
}

export function gateTiles(open) {
  const key = `gate${open}`;
  if (!CACHE.has(key)) CACHE.set(key, gateSheet(open));
  return CACHE.get(key);
}

export const LIGHT_SHEETS = { up: UV, down: UD };
export const SHARD_TILE = BC;
