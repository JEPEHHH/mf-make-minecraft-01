// The spire's own layers: the ceiling slab, carved stone blocks with their cracks and moss, glyph tiles whose
// sigils taper toward the top, the dusk's bite glow, drifting oneicles, the walker, and the faint shadows
// the dusk leaves behind.
import {
  BEDROCK, BLANK, BLOOM, BLOOM_PALE, CEIL_ROW, GLYPH, GLYPH_PALETTE, PILLAR_TINT, PLAYER_GREEN, ROWS, SHARD,
  TILE,
} from '../config.js';
import { SHARD_TILE } from '../tileart.js';
import { hash3 } from '../rng.js';

const CRYSTAL_INK = ['#a9d9e8', '#7fc0d8', '#5ba3c4', '#3d7f9e'];
const GLINT = '#f2fbff';
const CARRIED_WARM = '#f0c477';
const GRASS = '#5c8f4e';

// shade, face, lid, moss — one row per pillar kind. Faces sit light enough to read against the sky.
const STONE_SHADES = {
  slate: ['#0d141c', '#33465a', '#b9d4e8', '#2c3a44'],
  ash: ['#1a140d', '#6b5236', '#f2d6a6', '#3a3a24'],
  clay: ['#24110a', '#9a5430', '#ffbb8e', '#59301f'],
};

// The moss's own sprig pattern: which of the four corner motes a block wears.
const SPRIG = [[[0, 1], [1, 1]], [[0, 1], [1, 1]], [[1, 2]], [[0, 1]], [[1, 2], [2, 2]], [[1, 1]]];

// The ceiling slab spans the whole spire, with a short notch under each column.
export function drawCeiling(ctx, world) {
  ctx.fillStyle = '#2b2333';
  ctx.fillRect(0, TILE, world.count * TILE, TILE);

  ctx.fillStyle = '#171420';
  for (let x = 0; x < world.count; x++) {
    const notchX = x * TILE + 4 + (hash3(x, 1, 4) % 3) * 6;
    ctx.fillRect(notchX, TILE + 4, 10, 3);
  }
}

// The lit lid, the shaded face, the seam, and the corner sprigs that make a stack read as cut stone.
function stoneBody(ctx, sx, sy, shades, hash) {
  const [shade, face, lid, moss] = shades;

  ctx.fillStyle = shade;
  ctx.fillRect(sx, sy, TILE, TILE);

  ctx.fillStyle = face;
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, TILE - 2);

  // The lid: the top quarter catches the shaft's light.
  ctx.fillStyle = lid;
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, 9);

  // Two grain rows and the dark seam under the block.
  ctx.fillStyle = 'rgba(10, 7, 5, 0.28)';
  for (let grit = 0; grit < 3; grit++) {
    const gx = sx + 3 + ((hash >> (grit * 5)) % (TILE - 8));
    const gy = sy + 11 + ((hash >> (grit * 3)) % 12);
    ctx.fillRect(gx, gy, 5, 2);
  }

  ctx.fillStyle = 'rgba(8, 5, 3, 0.66)';
  ctx.fillRect(sx, sy + TILE - 3, TILE, 3);
  ctx.fillRect(sx, sy, 1, TILE);
  ctx.fillRect(sx + TILE - 1, sy, 1, TILE);

  // Moss cupping the foot corners.
  ctx.fillStyle = moss;
  for (const [mx, my] of SPRIG[hash % SPRIG.length]) {
    ctx.fillRect(sx + mx * (TILE - 5), sy + (my === 2 ? TILE - 7 : my === 1 ? TILE - 5 : 10), 4, 4);
  }
}

// A head wears the dusk's bloom: a warm rim where the next bite will land, or a spent, cold one.
function headBloom(ctx, sx, sy, spent) {
  if (spent) {
    ctx.fillStyle = 'rgba(150, 120, 120, 0.55)';
    ctx.fillRect(sx + 2, sy - 2, TILE - 4, 2);
    return;
  }

  const glow = ctx.createLinearGradient(0, sy - 9, 0, sy + 6);
  glow.addColorStop(0, 'rgba(255, 90, 92, 0)');
  glow.addColorStop(1, 'rgba(255, 90, 92, 0.5)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx, sy - 9, TILE, 15);

  ctx.fillStyle = BLOOM;
  ctx.fillRect(sx + 2, sy - 1, TILE - 4, 2);
}

// A body block carries two carved marks; a block the dusk already bit is crosshatched.
function stoneMarks(ctx, x, y, sy, sx, shades, head, above) {
  if (head) {
    ctx.fillStyle = PILLAR_TINT;
    for (let notch = 0; notch < 3; notch++) ctx.fillRect(sx + 5 + notch * 8, sy + TILE - 9, 5, 3);
    return;
  }

  ctx.fillStyle = above === BLANK ? shades[0] : shades[2];
  for (let mark = 0; mark < 2; mark++) {
    const grain = hash3(x, y, mark);
    ctx.fillRect(sx + 4 + (grain % 16), sy + 13 + ((grain >>> 6) % 10), 6, 2);
  }
}

// A stacked stone block: a head shows the bloom it owes the dusk, its body shows the lit rock.
function drawStone(ctx, world, x, y, head) {
  const kind = head ? world.footKinds[x] : world.at(x, y);
  const face = STONE_SHADES[kind] ?? STONE_SHADES.slate;
  const sx = x * TILE;
  const sy = y * TILE;
  const hash = hash3(x, y, 4);

  // A body block is warmed a little on the side the sky reaches it.
  if (!head) {
    for (const side of [x - 1, x + 1]) {
      if (world.at(side, y) !== BLANK) continue;

      const reach = ctx.createLinearGradient(side < x ? sx : sx + TILE, 0, side < x ? sx + TILE : sx, 0);
      reach.addColorStop(0, 'rgba(255, 226, 190, 0.15)');
      reach.addColorStop(0.35, 'rgba(255, 226, 190, 0)');
      ctx.fillStyle = reach;
      ctx.fillRect(sx, sy, TILE, TILE);
    }
  }

  stoneBody(ctx, sx, sy, face, hash);
  stoneMarks(ctx, x, y, sy, sx, face, head, world.at(x, y - 1));

  if (head) headBloom(ctx, sx, sy, world.biteCount[x] > 0);
}

// A one-cell sigil per glyph pigment: flat bars topped with a single crown notch.
const SIGILS = [
  [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]],
  [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2], [0, 3], [1, 3], [2, 3]],
  [[2, 0], [1, 1], [0, 2], [1, 2], [2, 2], [2, 3]],
  [[1, 0], [0, 1], [1, 1], [2, 1], [0, 3], [2, 3]],
  [[0, 0], [1, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
  [[0, 0], [2, 0], [1, 1], [1, 2], [0, 3], [2, 3]],
  [[1, 0], [1, 1], [0, 2], [1, 2], [2, 2], [0, 3]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [2, 2], [0, 3], [1, 3]],
];

// A written glyph: pigmented face, its sigil, and a bright crown when it is aimed at.
function drawGlyphTile(ctx, x, y, glyph, aimed) {
  const { tint, ink } = GLYPH_PALETTE[glyph % GLYPH_PALETTE.length];
  const sx = x * TILE;
  const sy = y * TILE;
  const sigil = SIGILS[glyph % SIGILS.length];

  ctx.fillStyle = tint;
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, TILE - 2);

  ctx.fillStyle = 'rgba(255, 250, 235, 0.22)';
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, 5);

  // The sigil: three-wide bars with a crown notch over them.
  ctx.fillStyle = ink;
  ctx.fillRect(sx + 3, sy + 4, TILE - 6, 2);
  for (const [cx, cy] of sigil) ctx.fillRect(sx + 7 + cx * 5, sy + 8 + cy * 4, 5, 4);

  ctx.strokeStyle = aimed ? '#fff4d6' : 'rgba(20, 12, 8, 0.55)';
  ctx.lineWidth = aimed ? 2 : 1;
  ctx.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
}

// A drifting oneicle: one pixel per letter of its sheet, with a cool halo behind it.
function drawCrystal(ctx, tick, x, y) {
  const sx = x * TILE;
  const sy = y * TILE + Math.sin(tick / 14 + x) * 2;

  const glow = ctx.createRadialGradient(sx + 15, sy + 16, 2, sx + 15, sy + 16, 26);
  glow.addColorStop(0, 'rgba(210, 244, 255, 0.45)');
  glow.addColorStop(1, 'rgba(210, 244, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 12, sy - 12, TILE + 24, TILE + 24);

  SHARD_TILE.forEach((line, row) => {
    for (let col = 0; col < line.length; col++) {
      const pixel = line[col];
      if (pixel === 'b') continue;
      ctx.fillStyle = pixel === 'e' ? GLINT : CRYSTAL_INK[(row >> 1) % CRYSTAL_INK.length];
      ctx.fillRect(sx + col, sy + row, 1, 1);
    }
  });
}

// The bed the spire's columns are cut down to: two rows of dark earth, with a lit crust.
export function drawBed(ctx, world) {
  for (let x = 0; x < world.count; x++) {
    if (world.chasms[x]) continue;

    const sx = x * TILE;
    ctx.fillStyle = '#211a17';
    ctx.fillRect(sx, (ROWS - 2) * TILE, TILE, TILE * 2);

    ctx.fillStyle = '#4b3a2c';
    ctx.fillRect(sx, (ROWS - 2) * TILE, TILE, 5);

    ctx.fillStyle = GRASS;
    ctx.fillRect(sx + 2, (ROWS - 2) * TILE + 3, 6, 3);
    ctx.fillRect(sx + 16, (ROWS - 2) * TILE + 3, 9, 2);

    ctx.fillStyle = 'rgba(6, 4, 3, 0.55)';
    for (let crack = 0; crack < 2; crack++) {
      const cx = sx + 4 + (hash3(x, crack, 8) % (TILE - 10));
      const cy = (ROWS - 2) * TILE + 8 + (hash3(x, crack, 9) % (TILE - 12));
      ctx.fillRect(cx, cy, 2, 7 + (hash3(x, crack) % 6));
    }
  }
}

// Every glyph cell lit by the sky gets a faint bloom of its own pigment around the sigil.
export function drawGlyphBloom(ctx, world) {
  for (let x = 0; x < world.count; x++) {
    if (world.chasms[x]) continue;

    for (let y = 0; y < ROWS; y++) {
      if (world.at(x, y) !== GLYPH) continue;

      const tint = GLYPH_PALETTE[world.glyphAt(x, y) % GLYPH_PALETTE.length].tint;
      const bloom = ctx.createRadialGradient(
        x * TILE + TILE / 2, y * TILE + TILE / 2, 4,
        x * TILE + TILE / 2, y * TILE + TILE / 2, TILE * 0.95,
      );

      bloom.addColorStop(0, `${tint}44`);
      bloom.addColorStop(1, `${tint}00`);
      ctx.fillStyle = bloom;
      ctx.fillRect(x * TILE - TILE / 2, y * TILE - TILE / 2, TILE * 2, TILE * 2);
    }
  }
}

// Every non-blank cell of every standing column, with the dusk's shadows over them.
export function drawSpireTiles(ctx, game) {
  const { world } = game;

  for (let x = 0; x < world.count; x++) {
    if (world.chasms[x]) continue;

    for (let y = CEIL_ROW + 1; y < ROWS - 1; y++) {
      const kind = world.at(x, y);
      if (kind === BLANK || kind === BEDROCK) continue;

      if (kind === GLYPH) {
        const aimed = game.aim !== null && game.aim.x === x && game.aim.y === y;
        drawGlyphTile(ctx, x, y, world.glyphAt(x, y), aimed);
      } else if (kind === SHARD) {
        drawCrystal(ctx, game.tick, x, y);
      } else {
        drawStone(ctx, world, x, y, world.at(x, y + 1) === BLANK);
      }
    }

    // Every block the dusk took leaves a faint shadow in its place.
    for (let scar = 0; scar < world.biteCount[x]; scar++) {
      const shadowRow = world.groundRow[x] - 1 - scar;
      if (shadowRow <= world.topRow[x]) break;
      ctx.fillStyle = 'rgba(24, 16, 14, 0.42)';
      ctx.fillRect(x * TILE, shadowRow * TILE, TILE, TILE);
    }
  }
}

// The dusk's bite: a magenta arm reaching up from the bed to the head it is about to take.
export function drawBite(ctx, bite) {
  if (!bite) return;

  const sx = bite.x * TILE;
  const top = bite.y * TILE;
  const foot = ROWS * TILE;

  const arm = ctx.createLinearGradient(0, top, 0, foot);
  arm.addColorStop(0, 'rgba(255, 79, 94, 0.95)');
  arm.addColorStop(0.35, 'rgba(255, 79, 94, 0.35)');
  arm.addColorStop(1, 'rgba(255, 79, 94, 0)');
  ctx.fillStyle = arm;
  ctx.fillRect(sx + 8, top, 14, foot - top);

  ctx.fillStyle = BLOOM_PALE;
  ctx.fillRect(sx + 6, top - 2, TILE - 12, 3);

  // The arm's torn tip, three teeth into the block above it.
  ctx.fillStyle = BLOOM;
  for (let tooth = 0; tooth < 3; tooth++) ctx.fillRect(sx + 7 + tooth * 6, top, 4, 5);
}

// A hooded walker with its lantern glow; a carried block rides over its head.
export function drawWalkerSprite(ctx, walker) {
  if (walker.dead) return;

  const sx = walker.x * TILE;
  const sy = walker.y * TILE;
  const bob = walker.leap ? Math.sin((1 - walker.leap.t / 0.26) * Math.PI) * 10 : 0;
  const lampX = sx + TILE / 2;
  const lampY = sy + 12 - bob;

  // The lantern's pool: a wide warm wash and a pale ring around the figure.
  const pool = ctx.createRadialGradient(lampX, lampY, 5, lampX, lampY, 58);
  pool.addColorStop(0, 'rgba(255, 222, 150, 0.34)');
  pool.addColorStop(0.5, 'rgba(255, 222, 150, 0.12)');
  pool.addColorStop(1, 'rgba(255, 222, 150, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(sx - 44, sy - 44, TILE + 88, TILE + 88);

  const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 22);
  glow.addColorStop(0, 'rgba(255, 236, 176, 0.6)');
  glow.addColorStop(1, 'rgba(255, 236, 176, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 12, sy - 12, TILE + 24, TILE + 24);

  // A pale rim so the walker reads at any size, then cloak, hood band, sash, eye and strap.
  ctx.fillStyle = 'rgba(255, 248, 214, 0.5)';
  ctx.fillRect(sx + 2, sy + 1 - bob, TILE - 4, TILE - 3);

  ctx.fillStyle = '#1b2a19';
  ctx.fillRect(sx + 4, sy + 7 - bob, TILE - 8, TILE - 9);

  ctx.fillStyle = PLAYER_GREEN;
  ctx.fillRect(sx + 4, sy + 3 - bob, TILE - 8, 9);

  ctx.fillStyle = '#141f12';
  ctx.fillRect(sx + 7, sy + 10 - bob, TILE - 14, 4);

  ctx.fillStyle = '#fbf1c8';
  const eyeX = walker.facing <= 0 ? sx + 6 : sx + TILE - 10;
  ctx.fillRect(eyeX, sy + 9 - bob, 4, 4);

  ctx.fillStyle = '#d9b45c';
  const strapX = walker.facing <= 0 ? sx + 1 : sx + TILE - 3;
  ctx.fillRect(strapX, sy + 14 - bob, 2, 6);

  // The lantern itself, swinging off the strap.
  ctx.fillStyle = '#6b4a1c';
  ctx.fillRect(sx + (walker.facing <= 0 ? -2 : TILE - 4), sy + 17 - bob, 6, 9);

  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(sx + (walker.facing <= 0 ? -1 : TILE - 3), sy + 18 - bob, 4, 6);

  if (walker.carry) {
    ctx.fillStyle = CARRIED_WARM;
    ctx.fillRect(sx + 5, sy - 9 - bob, TILE - 10, 7);

    ctx.fillStyle = 'rgba(60, 34, 12, 0.6)';
    ctx.fillRect(sx + 5, sy - 4 - bob, TILE - 10, 2);
  }
}
