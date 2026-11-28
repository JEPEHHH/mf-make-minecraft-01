// The spire is built column by column. Each fresh shaft has the cracked bed, a foot, two supports and a
// floating stack of glyphs with a oneicle under it; carving then leaves every column at a four-block
// grave so its head is always worth turning and the dusk always has something to take.
import {
  BEDROCK, BLANK, CEIL_ROW, COLS, FLOOR_ROWS, GLYPH, GRAVE_TURNS, GRIND_LIMIT,
  POCKET_MAX, POCKET_MIN, ROWS, SCAR_GRACE, SHARD,
} from './config.js';
import { hash3, mulberry32, pick, span } from './rng.js';

const ROCK_KINDS = ['slate', 'ash', 'clay'];
const OPEN_KINDS = [BLANK, GLYPH, SHARD];
const SOLID_OUTSIDE = 1;

// Choose the two supports under a foot, avoiding the foot's own kind and each other.
function supportPair(foot, random) {
  const pair = [];
  for (let tries = 0; tries < 8 && pair.length < 2; tries++) {
    const kind = pick(ROCK_KINDS, random);
    if (kind !== foot && !pair.includes(kind)) pair.push(kind);
  }
  while (pair.length < 2) {
    pair.push(ROCK_KINDS[(ROCK_KINDS.indexOf(foot) + pair.length + 1) % 3]);
  }
  return pair;
}

export function createWorld(seed) {
  const random = mulberry32(seed);

  const topRow = new Array(COLS).fill(0);
  const groundRow = new Array(COLS).fill(0);
  const shardRow = new Array(COLS).fill(0);
  const footKinds = Array.from({ length: COLS }, (_, x) => ROCK_KINDS[hash3(x, 17, 3) % 3]);
  const supports = [];
  const chasms = new Array(COLS).fill(false);
  const ground = new Array(COLS).fill(true);
  const biteCount = new Array(COLS).fill(0);
  const glyphs = [];
  const grid = [];

  // Lay every shaft, one column at a time, in the same seeded order the spinner was tuned for.
  for (let x = 0; x < COLS; x++) {
    const ceiling = span(random, 15, 18);
    const footRow = ceiling + span(random, 12, 14);
    const pair = supportPair(footKinds[x], random);
    const stackBase = ceiling + span(random, 4, 6);
    const stackHeight = span(random, 2, 3);

    topRow[x] = ceiling;
    groundRow[x] = footRow;
    supports[x] = pair;
    glyphs[x] = new Array(ROWS).fill(0);
    grid[x] = new Array(ROWS).fill(BLANK);

    for (let row = 0; row < FLOOR_ROWS; row++) grid[x][ROWS - 1 - row] = BEDROCK;

    grid[x][footRow] = footKinds[x];
    grid[x][footRow + 1] = pair[0];
    grid[x][footRow + 2] = pair[1];

    // A couple of sky glyphs, with the column's oneicle resting under them.
    for (let i = 0; i < stackHeight; i++) {
      grid[x][stackBase + i] = GLYPH;
      glyphs[x][stackBase + i] = Math.floor(random() * 8);
    }
    shardRow[x] = stackBase + stackHeight;
    grid[x][shardRow[x]] = SHARD;
  }

  // Carve the shafts back to their graves; only the bed and the grave body survive.
  for (let x = 0; x < COLS; x++) {
    const grave = groundRow[x] - GRAVE_TURNS + 1;
    for (let y = grave; y < ROWS - FLOOR_ROWS; y++) {
      if (grid[x][y] !== BEDROCK) grid[x][y] = BLANK;
    }
    topRow[x] = grave;
  }

  const inBounds = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;

  // Anything outside the grid reads as solid bed, which lets callers probe without a bounds test.
  const at = (x, y) => (inBounds(x, y) ? grid[x][y] : SOLID_OUTSIDE);

  const glyphAt = (x, y) => (inBounds(x, y) ? glyphs[x][y] : 0);

  function set(x, y, kind, glyph = 0) {
    if (!inBounds(x, y)) return;
    grid[x][y] = kind;
    glyphs[x][y] = glyph;
  }

  const isOpen = (x, y) => OPEN_KINDS.includes(grid[x][y]);

  // Is the whole shaft from under the ceiling down to this cell open?
  function clearedAbove(x, y) {
    for (let row = y - 1; row > CEIL_ROW; row--) {
      if (!isOpen(x, row)) return false;
    }
    return true;
  }

  // The light ladder: a chasm robs its column of sky, and the first solid cell shades everything below.
  function litMap() {
    const lit = [];
    for (let x = 0; x < COLS; x++) {
      lit[x] = new Array(ROWS).fill(false);
      let open = !chasms[x];
      for (let y = CEIL_ROW + 1; y < ROWS; y++) {
        lit[x][y] = open;
        if (!isOpen(x, y)) open = false;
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

  // The first non-blank cell below, reported as whether it is open.
  function openBelow(x, y) {
    for (let row = y + 1; row < ROWS; row++) {
      if (grid[x][row] === BLANK) continue;
      return isOpen(x, row);
    }
    return false;
  }

  // Glyphs need open light: sky overhead and air or open bed below.
  function canBind(x, y) {
    if (!inBounds(x, y) || y <= CEIL_ROW || y >= ROWS - FLOOR_ROWS) return false;
    if (grid[x][y] !== BLANK) return false;
    return !chasms[x] && skyAbove(x, y) && openBelow(x, y);
  }

  function canCut(x, y) {
    const kind = at(x, y);
    return kind !== BLANK && kind !== BEDROCK && !chasms[x];
  }

  // The dusk eats the highest body block of a column. Reaching the grave line scars the column through;
  // sky glyphs and oneicles are never touched.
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

  // A scarred column becomes a chasm: every block and glyph gone.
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
