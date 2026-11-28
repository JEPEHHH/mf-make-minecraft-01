// The spire, column by column. Each column starts as a packed shaft: the bedrock bed, two support
// blocks, a foot block, and high above it the floating sky stack that ends in a oneicle. The carve
// then cuts every column back to a four-block grave, so the head is always worth spiralling and the
// dusk always has a top to take.
import {
  BEDROCK, BLANK, CEIL_ROW, COLS, FLOOR_ROWS, GLYPH, GRAVE_TURNS, GRIND_LIMIT,
  POCKET_MAX, POCKET_MIN, ROWS, SCAR_GRACE, SHARD,
} from './config.js';
import { hash3, mulberry32, pick, span } from './rng.js';

const KINDS = ['slate', 'ash', 'clay'];
const OPEN_CELLS = [BLANK, GLYPH, SHARD];
const OUTSIDE = 1;

// Two supports under a foot, never the kinds immediately beside it, so a column reads as layered rock.
function pickSupports(footKinds, x, random) {
  const foot = footKinds[x];
  const chosen = [];
  for (let attempt = 0; attempt < 8 && chosen.length < 2; attempt++) {
    const kind = pick(KINDS, random);
    if (kind !== foot && !chosen.includes(kind)) chosen.push(kind);
  }
  while (chosen.length < 2) {
    const next = KINDS[(KINDS.indexOf(foot) + chosen.length + 1) % 3];
    chosen.push(next);
  }
  return chosen;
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
    supports[x] = pickSupports(footKinds, x, random);
    glyphs[x] = new Array(ROWS).fill(0);
    grid[x] = new Array(ROWS).fill(BLANK);

    for (let row = 0; row < FLOOR_ROWS; row++) grid[x][ROWS - 1 - row] = BEDROCK;

    grid[x][groundRow[x]] = footKinds[x];
    grid[x][groundRow[x] + 1] = supports[x][0];
    grid[x][groundRow[x] + 2] = supports[x][1];

    // The sky stack: a couple of glyphs with the column's oneicle sitting under them.
    const stackFoot = topRow[x] + span(random, 4, 6);
    const stackTall = span(random, 2, 3);
    for (let i = 0; i < stackTall; i++) {
      grid[x][stackFoot + i] = GLYPH;
      glyphs[x][stackFoot + i] = Math.floor(random() * 8);
    }
    shardRow[x] = stackFoot + stackTall;
    grid[x][shardRow[x]] = SHARD;
  }

  // Cut every shaft back to its grave: everything above the foot and its two supports goes.
  for (let x = 0; x < COLS; x++) {
    const grave = groundRow[x] - GRAVE_TURNS + 1;
    for (let y = grave; y < ROWS - FLOOR_ROWS; y++) {
      if (grid[x][y] !== BEDROCK) grid[x][y] = BLANK;
    }
    topRow[x] = grave;
  }

  const inBounds = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;

  // Reading outside the grid returns solid bed, so callers can ask about a step without a bounds test.
  const at = (x, y) => (inBounds(x, y) ? grid[x][y] : OUTSIDE);

  const glyphAt = (x, y) => (inBounds(x, y) ? glyphs[x][y] : 0);

  function set(x, y, kind, glyph = 0) {
    if (!inBounds(x, y)) return;
    grid[x][y] = kind;
    glyphs[x][y] = glyph;
  }

  const openCell = (x, y) => OPEN_CELLS.includes(grid[x][y]);

  // Is there an unbroken run of sky from the ceiling down to this cell?
  function clearedAbove(x, y) {
    for (let row = y - 1; row > CEIL_ROW; row--) {
      if (!openCell(x, row)) return false;
    }
    return true;
  }

  // The light ladder's source: a column with a chasm under it has no sky at all.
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

  function openBelow(x, y) {
    for (let row = y + 1; row < ROWS; row++) {
      if (grid[x][row] === BLANK) continue;
      return openCell(x, row);
    }
    return false;
  }

  // A glyph can only take hold in the open light: sky above it and air or bed beneath it.
  function canBind(x, y) {
    if (!inBounds(x, y) || y <= CEIL_ROW || y >= ROWS - FLOOR_ROWS) return false;
    if (grid[x][y] !== BLANK) return false;
    return !chasms[x] && skyAbove(x, y) && openBelow(x, y);
  }

  function canCut(x, y) {
    const kind = at(x, y);
    return kind !== BLANK && kind !== BEDROCK && !chasms[x];
  }

  // The dusk takes the highest solid body block in a column; once that is down at the grave the
  // column is scarred through and falls into the void. Sky glyphs and oneicles are never bitten.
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

  // A scarred column becomes a chasm: only the bedrock bed stays.
  function scar(x) {
    chasms[x] = true;
    ground[x] = false;
    for (let y = 0; y < ROWS; y++) {
      grid[x][y] = grid[x][y] === OUTSIDE ? OUTSIDE : BLANK;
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
