// The spire, one column at a time. A fresh column is a packed shaft: the cracked bed, two support
// blocks, a foot, and high above it a floating stack of glyphs with a oneicle underneath. Every shaft is
// then carved back to a four-block grave, which keeps its head worth spiralling and gives the dusk a top
// to take.
import {
  BEDROCK, BLANK, CEIL_ROW, COLS, FLOOR_ROWS, GLYPH, GRAVE_TURNS, GRIND_LIMIT,
  POCKET_MAX, POCKET_MIN, ROWS, SCAR_GRACE, SHARD,
} from './config.js';
import { hash3, mulberry32, pick, span } from './rng.js';

const STONE_KINDS = ['slate', 'ash', 'clay'];
const OPEN = [BLANK, GLYPH, SHARD];
const OUTSIDE = 1;

// Two supports beneath a foot, picked away from the foot's own kind so each column reads as layers.
function pickSupports(footKinds, x, random) {
  const foot = footKinds[x];
  const chosen = [];
  for (let attempt = 0; attempt < 8 && chosen.length < 2; attempt++) {
    const kind = pick(STONE_KINDS, random);
    if (kind !== foot && !chosen.includes(kind)) chosen.push(kind);
  }
  while (chosen.length < 2) {
    const next = STONE_KINDS[(STONE_KINDS.indexOf(foot) + chosen.length + 1) % 3];
    chosen.push(next);
  }
  return chosen;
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

  for (let x = 0; x < COLS; x++) {
    topRow[x] = span(random, 15, 18);
    groundRow[x] = topRow[x] + span(random, 12, 14);
    supports[x] = pickSupports(footKinds, x, random);
    glyphs[x] = new Array(ROWS).fill(0);
    grid[x] = new Array(ROWS).fill(BLANK);

    for (let row = 0; row < FLOOR_ROWS; row++) grid[x][ROWS - 1 - row] = BEDROCK;

    grid[x][groundRow[x]] = footKinds[x];
    grid[x][groundRow[x] + 1] = supports[x][0];
    grid[x][groundRow[x] + 2] = supports[x][1];

    // The sky stack: a couple of glyphs, then the column's oneicle sitting under them.
    const stackFoot = topRow[x] + span(random, 4, 6);
    const stackTall = span(random, 2, 3);
    for (let i = 0; i < stackTall; i++) {
      grid[x][stackFoot + i] = GLYPH;
      glyphs[x][stackFoot + i] = Math.floor(random() * 8);
    }
    shardRow[x] = stackFoot + stackTall;
    grid[x][shardRow[x]] = SHARD;
  }

  // Carve every shaft back to its grave: everything over the foot and its two supports comes off.
  for (let x = 0; x < COLS; x++) {
    const grave = groundRow[x] - GRAVE_TURNS + 1;
    for (let y = grave; y < ROWS - FLOOR_ROWS; y++) {
      if (grid[x][y] !== BEDROCK) grid[x][y] = BLANK;
    }
    topRow[x] = grave;
  }

  const inBounds = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;

  // Anything read outside the grid comes back as solid bed, so callers need no bounds check.
  const at = (x, y) => (inBounds(x, y) ? grid[x][y] : OUTSIDE);

  const glyphAt = (x, y) => (inBounds(x, y) ? glyphs[x][y] : 0);

  function set(x, y, kind, glyph = 0) {
    if (!inBounds(x, y)) return;
    grid[x][y] = kind;
    glyphs[x][y] = glyph;
  }

  const openCell = (x, y) => OPEN.includes(grid[x][y]);

  // Is there unbroken air from under the ceiling down to this cell?
  function clearedAbove(x, y) {
    for (let row = y - 1; row > CEIL_ROW; row--) {
      if (!openCell(x, row)) return false;
    }
    return true;
  }

  // The light ladder: a column with a chasm under it has no sky, and the first solid cell shades the
  // cells below it.
  function litMap() {
    const lit = [];
    for (let x = 0; x < COLS; x++) {
      lit[x] = new Array(ROWS).fill(false);
      let open = !chasms[x];
      for (let y = CEIL_ROW + 1; y < ROWS; y++) {
        lit[x][y] = open;
        if (!openCell(x, y)) open = false;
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

  // The first non-blank cell below, reported as whether it is open.
  function openBelow(x, y) {
    for (let row = y + 1; row < ROWS; row++) {
      if (grid[x][row] === BLANK) continue;
      return openCell(x, row);
    }
    return false;
  }

  // A glyph may only take hold in open light: sky overhead, and air or open bed below.
  function canBind(x, y) {
    if (!inBounds(x, y) || y <= CEIL_ROW || y >= ROWS - FLOOR_ROWS) return false;
    if (grid[x][y] !== BLANK) return false;
    return !chasms[x] && skyAbove(x, y) && openBelow(x, y);
  }

  function canCut(x, y) {
    const kind = at(x, y);
    return kind !== BLANK && kind !== BEDROCK && !chasms[x];
  }

  // The dusk takes the highest solid body block in a column. Once that reaches the grave line the
  // column scars through and falls into the void. Sky glyphs and oneicles are never bitten.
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

  // A scarred column is a chasm: every block gone, only the void left.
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
