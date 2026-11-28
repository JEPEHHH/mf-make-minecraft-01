// The spire's own layers: the ceiling slab, stone blocks, written glyphs, drifting oneicles, the walker,
// and the faint shadows the dusk leaves behind.
import {
  BEDROCK, BLANK, GLYPH, GLYPH_PALETTE, PILLAR_TINT, PLAYER_GREEN, ROWS, SHARD, TILE,
} from '../config.js';
import { SHARD_TILE } from '../tileart.js';
import { hash3 } from '../rng.js';

const CRYSTAL_INK = ['#a9d9e8', '#8cc6dc', '#6eacc8', '#5490b0', '#3b7494'];
const GLINT = '#eaf7ff';
const CARRIED_WARM = '#f0c477';

// shade, face, lid — one row per pillar kind.
const STONE_SHADES = {
  slate: ['#93a3b6', '#a9b9cc', '#d8e6f2'],
  ash: ['#c9b294', '#dfc8a8', '#f8e7c6'],
  clay: ['#c47a5c', '#db9375', '#fbb79a'],
};

// The ceiling slab spans the whole spire, with a short notch under each column.
export function drawCeiling(ctx, world) {
  ctx.fillStyle = '#3a332d';
  ctx.fillRect(0, TILE, world.count * TILE, TILE);

  ctx.fillStyle = '#221e1b';
  for (let x = 0; x < world.count; x++) {
    const notchX = x * TILE + 4 + (hash3(x, 1, 4) % 3) * 6;
    ctx.fillRect(notchX, TILE + 4, 10, 3);
  }
}

// The face, lid and hard edges shared by every stone block.
function stoneBody(ctx, sx, sy, shades) {
  const [shade, face, lid] = shades;

  ctx.fillStyle = shade;
  ctx.fillRect(sx, sy, TILE, TILE);

  ctx.fillStyle = lid;
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, 8);

  ctx.fillStyle = face;
  ctx.fillRect(sx + 1, sy + 9, TILE - 2, TILE - 13);

  ctx.fillStyle = 'rgba(12, 8, 6, 0.7)';
  ctx.fillRect(sx, sy + TILE - 3, TILE, 3);
  ctx.fillRect(sx, sy, 1, TILE);
  ctx.fillRect(sx + TILE - 1, sy, 1, TILE);

  ctx.fillStyle = 'rgba(255, 248, 225, 0.35)';
  ctx.fillRect(sx + 2, sy + 2, TILE - 4, 2);
}

// A head carries three dark notches; a body block carries two carved marks.
function stoneMarks(ctx, x, y, sx, sy, shades, head) {
  if (head) {
    ctx.fillStyle = PILLAR_TINT;
    for (let notch = 0; notch < 3; notch++) {
      ctx.fillRect(sx + 5 + notch * 8, sy + TILE - 9, 5, 3);
    }
    return;
  }

  ctx.fillStyle = shades[2];
  for (let mark = 0; mark < 2; mark++) {
    const grain = hash3(x, y, mark);
    ctx.fillRect(sx + 4 + (grain % 16), sy + 13 + ((grain >>> 6) % 10), 6, 2);
  }
}

// A stone block: a head wears its pillar kind's shades, a body block wears its own kind's.
function drawStone(ctx, world, x, y, head) {
  const kind = head ? world.footKinds[x] : world.at(x, y);
  const sx = x * TILE;
  const sy = y * TILE;

  stoneBody(ctx, sx, sy, STONE_SHADES[kind]);
  stoneMarks(ctx, x, y, sx, sy, STONE_SHADES[kind], head);
}

// A written glyph: pigmented face, three ink bars, and a bright outline when it is aimed at.
function drawGlyphTile(ctx, x, y, glyph, aimed) {
  const { tint, ink } = GLYPH_PALETTE[glyph % GLYPH_PALETTE.length];
  const sx = x * TILE;
  const sy = y * TILE;

  ctx.fillStyle = tint;
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, TILE - 2);

  ctx.fillStyle = ink;
  for (let bar = 0; bar < 3; bar++) ctx.fillRect(sx + 5, sy + 7 + bar * 7, TILE - 10, 3);

  ctx.strokeStyle = aimed ? '#fff4d6' : 'rgba(24, 14, 9, 0.5)';
  ctx.lineWidth = aimed ? 2 : 1;
  ctx.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
}

// A drifting oneicle: one pixel per letter of its sheet, with a cool halo behind it.
function drawCrystal(ctx, tick, x, y) {
  const sx = x * TILE;
  const sy = y * TILE + Math.sin(tick / 14 + x) * 2;

  const glow = ctx.createRadialGradient(sx + 15, sy + 16, 2, sx + 15, sy + 16, 26);
  glow.addColorStop(0, 'rgba(200, 240, 255, 0.34)');
  glow.addColorStop(1, 'rgba(200, 240, 255, 0)');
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

// Every non-blank cell of every standing column, with the dusk's shadows over them.
export function drawSpireTiles(ctx, game) {
  const { world } = game;

  for (let x = 0; x < world.count; x++) {
    if (world.chasms[x]) continue;

    for (let y = 0; y < ROWS; y++) {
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
      ctx.fillStyle = 'rgba(28, 20, 16, 0.42)';
      ctx.fillRect(x * TILE, shadowRow * TILE, TILE, TILE);
    }
  }
}

// A hooded walker with its lantern glow; a carried block rides over its head.
export function drawWalkerSprite(ctx, walker) {
  if (walker.dead) return;

  const sx = walker.x * TILE;
  const sy = walker.y * TILE;
  const bob = walker.leap ? Math.sin((1 - walker.leap.t / 0.26) * Math.PI) * 10 : 0;
  const lampX = sx + TILE / 2;
  const lampY = sy + 10 - bob;

  const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 26);
  glow.addColorStop(0, 'rgba(255, 226, 150, 0.4)');
  glow.addColorStop(1, 'rgba(255, 226, 150, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 14, sy - 14, TILE + 28, TILE + 28);

  // Cloak, hood band, sash, eye and strap.
  ctx.fillStyle = '#22301c';
  ctx.fillRect(sx + 4, sy + 7 - bob, TILE - 8, TILE - 9);

  ctx.fillStyle = PLAYER_GREEN;
  ctx.fillRect(sx + 4, sy + 3 - bob, TILE - 8, 9);

  ctx.fillStyle = '#1d2a1a';
  ctx.fillRect(sx + 7, sy + 10 - bob, TILE - 14, 4);

  ctx.fillStyle = '#fbf1c8';
  const eyeX = walker.facing <= 0 ? sx + 6 : sx + TILE - 10;
  ctx.fillRect(eyeX, sy + 9 - bob, 4, 4);

  ctx.fillStyle = '#d9b45c';
  const strapX = walker.facing <= 0 ? sx + 1 : sx + TILE - 3;
  ctx.fillRect(strapX, sy + 14 - bob, 2, 6);

  if (walker.carry) {
    ctx.fillStyle = CARRIED_WARM;
    ctx.fillRect(sx + 5, sy - 9 - bob, TILE - 10, 7);

    ctx.fillStyle = 'rgba(60, 34, 12, 0.6)';
    ctx.fillRect(sx + 5, sy - 4 - bob, TILE - 10, 2);
  }
}
