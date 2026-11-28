// Seeded spire generation. A column is sketched first (ceiling, ground, supports, sky stack), then laid
// into the grid, then carved back to its grave. The sketch draws from the seeded stream in one fixed
// order, which is what makes a seed always grow the same spire.
import {
  BEDROCK, BLANK, CEIL_ROW, COLS, FLOOR_ROWS, GLYPH, GRAVE_TURNS, GRIND_LIMIT,
  POCKET_MAX, POCKET_MIN, ROWS, SCAR_GRACE, SHARD,
} from '../config.js';
import { hash3, mulberry32, pick, span } from '../rng.js';

const STONE_KINDS = ['slate', 'ash', 'clay'];
const OPEN = new Set([BLANK, GLYPH, SHARD]);
const OUTSIDE = 1;

// Two supports for a foot: unlike the foot, and unlike each other.
function pickSupports(foot, random) {
  const result = [];

  for (let attempt = 0; attempt < 8 && result.length < 2; attempt++) {
    const kind = pick(STONE_KINDS, random);
    const usable = kind !== foot && result.indexOf(kind) === -1;
    if (usable) result.push(kind);
  }

  while (result.length < 2) {
    const offset = STONE_KINDS.indexOf(foot) + result.length + 1;
    result.push(STONE_KINDS[offset % 3]);
  }

  return result;
}

// All of a shaft's seeded decisions, in the order they have always been drawn.
function planShaft(random, foot) {
  const ceiling = span(random, 15, 18);
  const ground = ceiling + span(random, 12, 14);
  const supports = pickSupports(foot, random);
  const stackAt = ceiling + span(random, 4, 6);
  const stackSize = span(random, 2, 3);

  return { ceiling, ground, supports, stackAt, stackSize };
}

export function createWorld(seed) {
  const random = mulberry32(seed);

  const count = COLS;
  const topRow = new Array(count).fill(0);
  const groundRow = new Array(count).fill(0);
  const shardRow = new Array(count).fill(0);
  const footKinds = [];
  const supports = [];
  const chasms = new Array(count).fill(false);
  const ground = new Array(count).fill(true);
  const biteCount = new Array(count).fill(0);
  const glyphs = [];
  const grid = [];

  for (let x = 0; x < count; x++) footKinds[x] = STONE_KINDS[hash3(x, 17, 3) % 3];

  // The bed, the foot with its two supports, the sky stack and its oneicle.
  function layColumn(x) {
    const plan = planShaft(random, footKinds[x]);

    topRow[x] = plan.ceiling;
    groundRow[x] = plan.ground;
    supports[x] = plan.supports;
    glyphs[x] = new Array(ROWS).fill(0);
    grid[x] = new Array(ROWS).fill(BLANK);

    for (let layer = 0; layer < FLOOR_ROWS; layer++) {
      grid[x][ROWS - 1 - layer] = BEDROCK;
    }

    grid[x][plan.ground] = footKinds[x];
    grid[x][plan.ground + 1] = plan.supports[0];
    grid[x][plan.ground + 2] = plan.supports[1];

    for (let step = 0; step < plan.stackSize; step++) {
      const row = plan.stackAt + step;
      grid[x][row] = GLYPH;
      glyphs[x][row] = Math.floor(random() * 8);
    }

    shardRow[x] = plan.stackAt + plan.stackSize;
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

  for (let x = 0; x < count; x++) layColumn(x);
  for (let x = 0; x < count; x++) carveColumn(x);

  function inBounds(x, y) {
    return x >= 0 && x < count && y >= 0 && y < ROWS;
  }

  function at(x, y) {
    return inBounds(x, y) ? grid[x][y] : OUTSIDE;
  }

  function glyphAt(x, y) {
    return inBounds(x, y) ? glyphs[x][y] : 0;
  }

  function set(x, y, kind, glyph = 0) {
    if (!inBounds(x, y)) return;
    grid[x][y] = kind;
    glyphs[x][y] = glyph;
  }

  function isOpen(x, y) {
    return OPEN.has(grid[x][y]);
  }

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

    for (let x = 0; x < count; x++) {
      lit[x] = new Array(ROWS).fill(false);
      let sky = !chasms[x];

      for (let y = CEIL_ROW + 1; y < ROWS; y++) {
        lit[x][y] = sky;
        if (!isOpen(x, y)) sky = false;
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
    if (!inBounds(x, y)) return false;
    if (y <= CEIL_ROW || y >= ROWS - FLOOR_ROWS) return false;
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
      const skippable = kind === BLANK || kind === GLYPH || kind === SHARD;
      if (skippable) continue;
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
    count,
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
