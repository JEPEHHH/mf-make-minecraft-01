// The pillar, one column at a time. Every column is a drilled shaft of its own: the cracked bed rows,
// two packed kind rows under the ground, the ground glyph on top, and above it the sky with the shard's
// pillar and the ceiling slab. A bite takes a block off the open top, one glyph a dusk, and leaves a scar
// behind, so a column is only ever lost from the outside in.
import { BEDROCK, BLANK, CEIL_ROW, COLS, FLOOR_ROWS, GLYPH, GRAVE_TURNS, GRIND_LIMIT, POCKET_MAX, POCKET_MIN, ROWS, SCAR_GRACE, SHARD } from './config.js';
import { hash3, mulberry32, pick, span } from './rng.js';

const KINDS = ['slate', 'ash', 'clay'];
const SKY_THINGS = [BLANK, GLYPH, SHARD];
const BED = 1;

// A column's support rows: another kind under its foot kind, then the bed below.
function supportsFor(footKinds, x, random) {
  const near = footKinds[x];
  const tries = [];
  for (let i = 0; i < 8 && tries.length < 2; i++) {
    const kind = pick(KINDS, random);
    if (kind !== near && !tries.includes(kind)) tries.push(kind);
  }
  while (tries.length < 2) tries.push(KINDS[(KINDS.indexOf(near) + tries.length + 1) % 3]);
  return tries;
}

export function createWorld(seed) {
  const random = mulberry32(seed);
  const topRow = new Array(COLS).fill(0);
  const groundRow = new Array(COLS).fill(0);
  const shardRow = new Array(COLS).fill(0);
  const footKinds = Array.from({ length: COLS }, (_, x) => KINDS[hash3(x, 17, 3) % 3]);
  const supports = [];
  const chasms = new Array(COLS).fill(false);
  const ground = new Array(COLS).fill(true);
  const biteCount = new Array(COLS).fill(0);
  const glyphs = [];
  const grid = [];

  for (let x = 0; x < COLS; x++) {
    topRow[x] = span(random, 15, 18);
    groundRow[x] = topRow[x] + span(random, 12, 14);
    supports[x] = supportsFor(footKinds, x, random);
    glyphs[x] = new Array(ROWS).fill(0);
    grid[x] = new Array(ROWS).fill(BLANK);
    for (let y = 0; y < FLOOR_ROWS; y++) grid[x][ROWS - 1 - y] = BEDROCK;
    grid[x][groundRow[x]] = footKinds[x];
    grid[x][groundRow[x] + 1] = supports[x][0];
    grid[x][groundRow[x] + 2] = supports[x][1];
    // Only the pack row under the sky is cut: a pillar keeps its foot and both supports.
    // The sky: a little pillar of glyphs with the shard in its last cell.
    const foot = topRow[x] + span(random, 4, 6);
    const tall = span(random, 2, 3);
    for (let i = 0; i < tall; i++) {
      grid[x][foot + i] = GLYPH;
      glyphs[x][foot + i] = Math.floor(random() * 8);
    }
    shardRow[x] = foot + tall;
    grid[x][shardRow[x]] = SHARD;
  }

  // Every pillar is carved down to a grave of four turns: the sky stack above it is a cut, so a head is
  // always four blocks over rock and a column is worth spiralling.
  for (let x = 0; x < COLS; x++) {
    const grave = groundRow[x] - GRAVE_TURNS + 1;
    for (let y = grave; y < ROWS - FLOOR_ROWS; y++) {
      if (grid[x][y] !== BEDROCK) grid[x][y] = BLANK;
    }
    topRow[x] = grave;
  }

  const inBounds = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;

  const at = (x, y) => (inBounds(x, y) ? grid[x][y] : BED);

  const glyphAt = (x, y) => (inBounds(x, y) ? glyphs[x][y] : 0);

  function set(x, y, kind, glyph = 0) {
    if (!inBounds(x, y)) return;
    grid[x][y] = kind;
    glyphs[x][y] = glyph;
  }

  // True when nothing solid sits between the cell and the ceiling slab.
  function clearedAbove(x, y) {
    for (let row = y - 1; row > CEIL_ROW; row--) {
      if (!SKY_THINGS.includes(grid[x][row])) return false;
    }
    return true;
  }

  // The sky and what it reaches: the light the paint shades from.
  function litMap() {
    const lit = [];
    for (let x = 0; x < COLS; x++) {
      lit[x] = new Array(ROWS).fill(false);
      let open = !chasms[x];
      for (let y = CEIL_ROW + 1; y < ROWS; y++) {
        lit[x][y] = open;
        if (!SKY_THINGS.includes(grid[x][y])) open = false;
      }
    }
    return lit;
  }

  function skyAbove(x, y) {
    if (chasms[x]) return false;
    for (let row = CEIL_ROW + 1; row < y; row++) {
      if (!SKY_THINGS.includes(grid[x][row])) return false;
    }
    return true;
  }

  function openBelow(x, y) {
    for (let row = y + 1; row < ROWS; row++) {
      if (grid[x][row] === BLANK) continue;
      return SKY_THINGS.includes(grid[x][row]);
    }
    return false;
  }

  // A glyph takes hold in a lit cell only: sky down to it, air or the bed under it.
  function canBind(x, y) {
    if (!inBounds(x, y) || y <= CEIL_ROW || y >= ROWS - FLOOR_ROWS) return false;
    if (grid[x][y] !== BLANK) return false;
    return !chasms[x] && skyAbove(x, y) && openBelow(x, y);
  }

  function canCut(x, y) {
    const kind = at(x, y);
    return kind !== BLANK && kind !== BEDROCK && !chasms[x];
  }

  // The dusk bites this column: the top standing block comes off, scar after scar, then the column falls.
  // A column only ever gives what stands over its grave, so the grave's own blocks are never taken.
  function bite(x) {
    if (!ground[x]) return 'lost';
    if (chasms[x]) return 'scared';
    const grave = topRow[x] - SCAR_GRACE;
    if (biteCount[x] >= GRIND_LIMIT) {
      scar(x);
      return 'scared';
    }
    for (let row = CEIL_ROW + 1; row < ROWS; row++) {
      const kind = grid[x][row];
      if (kind === BLANK || kind === GLYPH || kind === SHARD) continue;
      if (kind === BEDROCK) break;
      biteCount[x] += 1;
      grid[x][row] = BLANK;
      if (row <= grave) {
        scar(x);
        return 'scared';
      }
      return 'ground';
    }
    return 'none';
  }

  function scar(x) {
    chasms[x] = true;
    ground[x] = false;
    for (let y = 0; y < ROWS; y++) {
      grid[x][y] = grid[x][y] === BED ? BED : BLANK;
      glyphs[x][y] = 0;
    }
  }

  function bridge(x) {
    if (!chasms[x]) return false;
    chasms[x] = false;
    ground[x] = true;
    biteCount[x] = 0;
    return true;
  }

  return {
    seed,
    topRow,
    groundRow,
    shardRow,
    footKinds,
    supports,
    chasms,
    ground,
    biteCount,
    glyphs,
    count: COLS,
    inBounds,
    at,
    glyphAt,
    set,
    clearedAbove,
    skyAbove,
    litMap,
    canBind,
    canCut,
    bite,
    scar,
    bridge,
    shardLow: POCKET_MIN,
    shardHigh: POCKET_MAX,
    skyTint: (x) => ['#f6e7c9', '#f1e0c0', '#f9ecd2', '#eedcbb'][hash3(x, 11) % 4],
  };
}
