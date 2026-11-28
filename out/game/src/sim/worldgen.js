// Seeded spire generation. Every column is sketched first (ceiling, ground, supports, floating stack),
// then laid into the grid, and finally carved back to its grave. The sketch draws from the seeded stream
// in the same order every time, which is what makes a given seed always grow the same spire.
import {
  BEDROCK, BLANK, CEIL_ROW, COLS, FLOOR_ROWS, GLYPH, GRAVE_TURNS, GRIND_LIMIT,
  POCKET_MAX, POCKET_MIN, ROWS, SCAR_GRACE, SHARD,
} from '../config.js';
import { hash3, mulberry32, pick, span } from '../rng.js';

const STONE_KINDS = ['slate', 'ash', 'clay'];
const PASSABLE = new Set([BLANK, GLYPH, SHARD]);
const OUTSIDE = 1;

// Two supports under a foot, both unlike the foot and unlike each other.
function chooseSupports(foot, random) {
  const chosen = [];

  for (let attempt = 0; attempt < 8 && chosen.length < 2; attempt++) {
    const stone = pick(STONE_KINDS, random);
    if (stone !== foot && !chosen.includes(stone)) chosen.push(stone);
  }

  while (chosen.length < 2) {
    chosen.push(STONE_KINDS[(STONE_KINDS.indexOf(foot) + chosen.length + 1) % 3]);
  }

  return chosen;
}

// All of the seeded decisions for one shaft, in the order they have always been drawn.
function sketchShaft(random, foot) {
  const ceiling = span(random, 15, 18);
  const ground = ceiling + span(random, 12, 14);
  const supports = chooseSupports(foot, random);
  const stackAt = ceiling + span(random, 4, 6);
  const stackSize = span(random, 2, 3);
  return { ceiling, ground, supports, stackAt, stackSize };
}

export function createWorld(seed) {
  const random = mulberry32(seed);

  const topRow = new Array(COLS).fill(0);
  const groundRow = new Array(COLS).fill(0);
  const shardRow = new Array(COLS).fill(0);
  const footKinds = Array.from({ length: COLS }, (_, x) => STONE_KINDS[hash3(x, 17, 3) % 3]);
  const supports = [];
  const chasms = new Array(COLS).fill(false);
  const ground = new Array(COLS).fill(true);
  const biteCount = new Array(COLS).fill(0);
  const glyphs = [];
  const grid = [];

  // Lay one column: the bed, the foot with its two supports, then the sky stack and its oneicle.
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

  // Carving strips each column down to its grave, leaving the bed and the four-block grave body.
  function carveColumn(x) {
    const grave = groundRow[x] - GRAVE_TURNS + 1;
    for (let y = grave; y < ROWS - FLOOR_ROWS; y++) {
      if (grid[x][y] !== BEDROCK) grid[x][y] = BLANK;
    }
    topRow[x] = grave;
  }

  for (let x = 0; x < COLS; x++) layColumn(x);
  for (let x = 0; x < COLS; x++) carveColumn(x);

  const inside = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
  const at = (x, y) => (inside(x, y) ? grid[x][y] : OUTSIDE);
  const glyphAt = (x, y) => (inside(x, y) ? glyphs[x][y] : 0);

  function set(x, y, kind, glyph = 0) {
    if (!inside(x, y)) return;
    grid[x][y] = kind;
    glyphs[x][y] = glyph;
  }

  const openCell = (x, y) => PASSABLE.has(grid[x][y]);

  // The shaft from just under the ceiling down to this cell must be entirely open.
  function clearedAbove(x, y) {
    for (let row = y - 1; row > CEIL_ROW; row--) {
      if (!openCell(x, row)) return false;
    }
    return true;
  }

  // A chasm blocks its own sky; below the first solid cell everything is shaded.
  function litMap() {
    const lit = [];
    for (let x = 0; x < COLS; x++) {
      lit[x] = new Array(ROWS).fill(false);
      let openSky = !chasms[x];
      for (let y = CEIL_ROW + 1; y < ROWS; y++) {
        lit[x][y] = openSky;
        if (!openCell(x, y)) openSky = false;
      }
    }
    return lit;
  }

  function skyAbove(x, y) {
    if (chasms[x]) return false;
    for (let row = CEIL_ROW + 1; row < y; row++) {
      if (!openCell(x, row)) return false;
    }
    return true;
  }

  // Whether the first non-blank cell below this one is open.
  function openBelow(x, y) {
    for (let row = y + 1; row < ROWS; row++) {
      if (grid[x][row] === BLANK) continue;
      return openCell(x, row);
    }
    return false;
  }

  function canBind(x, y) {
    if (!inside(x, y) || y <= CEIL_ROW || y >= ROWS - FLOOR_ROWS) return false;
    if (grid[x][y] !== BLANK) return false;
    return !chasms[x] && skyAbove(x, y) && openBelow(x, y);
  }

  function canCut(x, y) {
    const kind = at(x, y);
    return kind !== BLANK && kind !== BEDROCK && !chasms[x];
  }

  // Dusk takes the highest body block of a column. Hitting the grave line scars the whole shaft through;
  // written glyphs and oneicles are skipped rather than eaten.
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

  // A scarred column becomes an empty chasm: every block and every glyph gone.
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
    inBounds: inside,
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
