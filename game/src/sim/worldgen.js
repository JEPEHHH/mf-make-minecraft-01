// Seeded spire generation. Every column is sketched first (ceiling, ground, supports, sky stack), then
// laid into the grid, then carved back to its grave. The sketch draws from the seeded stream in one fixed
// order, which is why a seed always grows the same spire.
import {
  BEDROCK, BLANK, CEIL_ROW, COLS, FLOOR_ROWS, GLYPH, GRAVE_TURNS, GRIND_LIMIT,
  POCKET_MAX, POCKET_MIN, ROWS, SCAR_GRACE, SHARD,
} from '../config.js';
import { hash3, mulberry32, pick, span } from '../rng.js';

const STONES = ['slate', 'ash', 'clay'];
const OPEN_KINDS = new Set([BLANK, GLYPH, SHARD]);
const OUTSIDE = 1;

// Two supports for a foot: both unlike the foot, and unlike each other.
function supportsFor(foot, random) {
  const chosen = [];

  for (let attempt = 0; attempt < 8 && chosen.length < 2; attempt++) {
    const stone = pick(STONES, random);
    if (stone !== foot && !chosen.includes(stone)) chosen.push(stone);
  }

  while (chosen.length < 2) {
    chosen.push(STONES[(STONES.indexOf(foot) + chosen.length + 1) % 3]);
  }

  return chosen;
}

// Every seeded decision for one shaft, drawn in the order it has always been drawn.
function sketchShaft(random, foot) {
  const ceiling = span(random, 15, 18);
  const ground = ceiling + span(random, 12, 14);
  const supports = supportsFor(foot, random);
  const stackAt = ceiling + span(random, 4, 6);
  const stackSize = span(random, 2, 3);
  return { ceiling, ground, supports, stackAt, stackSize };
}

export function createWorld(seed) {
  const random = mulberry32(seed);

  const topRow = new Array(COLS).fill(0);
  const groundRow = new Array(COLS).fill(0);
  const shardRow = new Array(COLS).fill(0);
  const footKinds = Array.from({ length: COLS }, (_, x) => STONES[hash3(x, 17, 3) % 3]);
  const supports = [];
  const chasms = new Array(COLS).fill(false);
  const ground = new Array(COLS).fill(true);
  const biteCount = new Array(COLS).fill(0);
  const glyphs = [];
  const grid = [];

  // Lay one column: the bed, the foot and its supports, then the sky stack and its oneicle.
  function layColumn(x) {
    const shaft = sketchShaft(random, footKinds[x]);

    topRow[x] = shaft.ceiling;
    groundRow[x] = shaft.ground;
    supports[x] = shaft.supports;
    glyphs[x] = new Array(ROWS).fill(0);
    grid[x] = new Array(ROWS).fill(BLANK);

    for (let layer = 0; layer < FLOOR_ROWS; layer++) grid[x][ROWS - 1 - layer] = BEDROCK;

    grid[x][shaft.ground] = footKinds[x];
    grid[x][shaft.ground + 1] = shaft.supports[0];
    grid[x][shaft.ground + 2] = shaft.supports[1];

    for (let step = 0; step < shaft.stackSize; step++) {
      const row = shaft.stackAt + step;
      grid[x][row] = GLYPH;
      glyphs[x][row] = Math.floor(random() * 8);
    }

    shardRow[x] = shaft.stackAt + shaft.stackSize;
    grid[x][shardRow[x]] = SHARD;
  }

  // Carving strips a column to its grave, leaving the bed and the four-block grave body.
  function carveColumn(x) {
    const grave = groundRow[x] - GRAVE_TURNS + 1;
    for (let y = grave; y < ROWS - FLOOR_ROWS; y++) {
      if (grid[x][y] !== BEDROCK) grid[x][y] = BLANK;
    }
    topRow[x] = grave;
  }

  for (let x = 0; x < COLS; x++) layColumn(x);
  for (let x = 0; x < COLS; x++) carveColumn(x);

  const inBounds = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
  const at = (x, y) => (inBounds(x, y) ? grid[x][y] : OUTSIDE);
  const glyphAt = (x, y) => (inBounds(x, y) ? glyphs[x][y] : 0);

  function set(x, y, kind, glyph = 0) {
    if (!inBounds(x, y)) return;
    grid[x][y] = kind;
    glyphs[x][y] = glyph;
  }

  const isOpen = (x, y) => OPEN_KINDS.has(grid[x][y]);

  // From just below the ceiling down to this cell, the shaft must be clear.
  function clearedAbove(x, y) {
    for (let row = y - 1; row > CEIL_ROW; row--) {
      if (!isOpen(x, row)) return false;
    }
    return true;
  }

  // A chasm shadows its whole sky; below the first solid cell everything is shaded.
  function litMap() {
    const lit = [];
    for (let x = 0; x < COLS; x++) {
      lit[x] = new Array(ROWS).fill(false);
      let openSky = !chasms[x];
      for (let y = CEIL_ROW + 1; y < ROWS; y++) {
        lit[x][y] = openSky;
        if (!isOpen(x, y)) openSky = false;
      }
    }
    return lit;
  }

  function skyAbove(x, y) {
    if (chasms[x]) return false;
    for (let row = CEIL_ROW + 1; row < y; row++) {
      if (!isOpen(x, row)) return false;
    }
    return true;
  }

  // Whether the first non-blank cell below this one is open.
  function openBelow(x, y) {
    for (let row = y + 1; row < ROWS; row++) {
      if (grid[x][row] === BLANK) continue;
      return isOpen(x, row);
    }
    return false;
  }

  function canBind(x, y) {
    if (!inBounds(x, y) || y <= CEIL_ROW || y >= ROWS - FLOOR_ROWS) return false;
    if (grid[x][y] !== BLANK) return false;
    return !chasms[x] && skyAbove(x, y) && openBelow(x, y);
  }

  function canCut(x, y) {
    const kind = at(x, y);
    return kind !== BLANK && kind !== BEDROCK && !chasms[x];
  }

  // Dusk takes a column's highest body block. Reaching the grave line scars the whole shaft; written
  // glyphs and oneicles are stepped over rather than eaten.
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

  // A scarred column becomes an empty chasm: blocks and glyphs alike.
  function scar(x) {
    chasms[x] = true;
    ground[x] = false;
    for (let y = 0; y < ROWS; y++) {
      grid[x][y] = BLANK;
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
