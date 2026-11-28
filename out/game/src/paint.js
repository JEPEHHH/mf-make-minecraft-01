// The renderer is layered: the far dusk first, the spire's own tiles next, then the walker and the
// embers. Drawing helpers live at module scope so the factory only owns the canvas and the light sheet.
import { BLANK, BEDROCK, GLYPH, GLYPH_PALETTE, PILLAR_TINT, PLAYER_GREEN, ROWS, SHARD, TILE, VIEW_H, VIEW_W } from './config.js';
import { SHARD_TILE } from './tileart.js';
import { createLightMap } from './lightmap.js';
import { hash3 } from './rng.js';

const SKY_STOPS = ['#2a1c36', '#57314a', '#8f4a44', '#c47544', '#e5a95e'];
const SKY_NIGHT = '#161128';
const HIGH_STOPS = ['#161626', '#20203a', '#2c2a4c', '#3a3358', '#4a3d63'];
const HIGH_NIGHT = '#0e0e1c';
const SHARD_INK = ['#a9d9e8', '#8cc6dc', '#6eacc8', '#5490b0', '#3b7494'];
const GLINT = '#eaf7ff';
const WARM = '#f0c477';
const STONE_SHADES = {
  slate: ['#93a3b6', '#a9b9cc', '#d8e6f2'],
  ash: ['#c9b294', '#dfc8a8', '#f8e7c6'],
  clay: ['#c47a5c', '#db9375', '#fbb79a'],
};

const channel = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

function mix(from, to, t) {
  const a = channel(from);
  const b = channel(to);
  return `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * t)).join(',')})`;
}

// A five-stop ramp, each stop faded in separately so the horizon brightens before the zenith does.
function duskRamp(level) {
  return SKY_STOPS.map((stop, index) => mix(SKY_NIGHT, stop, Math.min(1, Math.max(0, level * 1.35 - index * 0.1))));
}

function highRamp(level) {
  return HIGH_STOPS.map((stop, index) => mix(HIGH_NIGHT, stop, Math.min(1, Math.max(0, level * 1.2 - index * 0.08))));
}

function bands(ctx, top, bottom, colours) {
  const height = Math.max(1, bottom - top);
  colours.forEach((colour, index) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, top + (height / colours.length) * index, VIEW_W, height / colours.length + 1);
  });
}

// Two dusk ramps split by the stage lift, a pale shaft, a low moon and the lit far skyline.
function drawBackdrop(ctx, level, lift) {
  const split = Math.max(0, lift - TILE * 3);
  bands(ctx, 0, split, highRamp(level));
  bands(ctx, split, VIEW_H, duskRamp(level));

  const shaft = ctx.createRadialGradient(VIEW_W / 2, 0, 20, VIEW_W / 2, 0, VIEW_H * 0.9);
  shaft.addColorStop(0, 'rgba(255, 238, 196, 0.16)');
  shaft.addColorStop(1, 'rgba(255, 238, 196, 0)');
  ctx.fillStyle = shaft;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const moon = ctx.createRadialGradient(VIEW_W * 0.78, 54, 6, VIEW_W * 0.78, 54, 70);
  moon.addColorStop(0, 'rgba(255, 250, 232, 0.85)');
  moon.addColorStop(0.28, 'rgba(255, 250, 232, 0.35)');
  moon.addColorStop(1, 'rgba(255, 250, 232, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(VIEW_W * 0.78, 54, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbf3dc';
  ctx.beginPath();
  ctx.arc(VIEW_W * 0.78, 54, 13, 0, Math.PI * 2);
  ctx.fill();

  for (let tower = 0; tower < 9; tower++) {
    const width = 34 + (hash3(tower, 3) % 46);
    const x = (tower * 128 + (hash3(tower, 4) % 60)) % (VIEW_W + 60) - 40;
    const top = 110 + (hash3(tower, 5) % 210);
    ctx.fillStyle = 'rgba(8, 7, 18, 0.6)';
    ctx.fillRect(x, top, width, VIEW_H - top);
    ctx.fillStyle = 'rgba(255, 236, 190, 0.22)';
    for (let d = top + 12; d < VIEW_H; d += 18) {
      if (hash3(tower, d, 6) % 3 !== 0) ctx.fillRect(x + 6 + (hash3(tower, d) % (width - 12)), d, 4, 3);
    }
  }
}

// The ceiling slab spans the whole spire, with a short notch under each column.
function drawCeiling(ctx, world) {
  ctx.fillStyle = '#3a332d';
  ctx.fillRect(0, TILE, world.count * TILE, TILE);
  ctx.fillStyle = '#221e1b';
  for (let x = 0; x < world.count; x++) {
    ctx.fillRect(x * TILE + 4 + (hash3(x, 1, 4) % 3) * 6, TILE + 4, 10, 3);
  }
}

// A stone block: bright lid, darker face, hard edges, and either head notches or carved grain.
function drawStone(ctx, world, x, y, head) {
  const kind = head ? world.footKinds[x] : world.at(x, y);
  const shades = STONE_SHADES[kind];
  const sx = x * TILE;
  const sy = y * TILE;

  ctx.fillStyle = shades[0];
  ctx.fillRect(sx, sy, TILE, TILE);
  ctx.fillStyle = shades[2];
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, 8);
  ctx.fillStyle = shades[1];
  ctx.fillRect(sx + 1, sy + 9, TILE - 2, TILE - 13);
  ctx.fillStyle = 'rgba(12, 8, 6, 0.7)';
  ctx.fillRect(sx, sy + TILE - 3, TILE, 3);
  ctx.fillRect(sx, sy, 1, TILE);
  ctx.fillRect(sx + TILE - 1, sy, 1, TILE);
  ctx.fillStyle = 'rgba(255, 248, 225, 0.35)';
  ctx.fillRect(sx + 2, sy + 2, TILE - 4, 2);

  if (head) {
    ctx.fillStyle = PILLAR_TINT;
    for (let notch = 0; notch < 3; notch++) ctx.fillRect(sx + 5 + notch * 8, sy + TILE - 9, 5, 3);
    return;
  }

  ctx.fillStyle = shades[2];
  for (let mark = 0; mark < 2; mark++) {
    const seed = hash3(x, y, mark);
    ctx.fillRect(sx + 4 + (seed % 16), sy + 13 + ((seed >>> 6) % 10), 6, 2);
  }
}

// A written glyph: pigmented face, three ink bars, and a bright outline when aimed at.
function drawGlyphTile(ctx, x, y, glyph, aimed) {
  const palette = GLYPH_PALETTE[glyph % GLYPH_PALETTE.length];
  const sx = x * TILE;
  const sy = y * TILE;

  ctx.fillStyle = palette.tint;
  ctx.fillRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
  ctx.fillStyle = palette.ink;
  for (let bar = 0; bar < 3; bar++) ctx.fillRect(sx + 5, sy + 7 + bar * 7, TILE - 10, 3);
  ctx.strokeStyle = aimed ? '#fff4d6' : 'rgba(24, 14, 9, 0.5)';
  ctx.lineWidth = aimed ? 2 : 1;
  ctx.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
}

// A drifting oneicle, one pixel per letter of its grid, with a cool halo behind it.
function drawCrystal(ctx, tick, x, y) {
  const sx = x * TILE;
  const sy = y * TILE + Math.sin(tick / 14 + x) * 2;

  const glow = ctx.createRadialGradient(sx + 15, sy + 16, 2, sx + 15, sy + 16, 26);
  glow.addColorStop(0, 'rgba(200, 240, 255, 0.34)');
  glow.addColorStop(1, 'rgba(200, 240, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 12, sy - 12, TILE + 24, TILE + 24);

  for (let row = 0; row < SHARD_TILE.length; row++) {
    const line = SHARD_TILE[row];
    for (let col = 0; col < line.length; col++) {
      const pixel = line[col];
      if (pixel === 'b') continue;
      ctx.fillStyle = pixel === 'e' ? GLINT : SHARD_INK[(row >> 1) % SHARD_INK.length];
      ctx.fillRect(sx + col, sy + row, 1, 1);
    }
  }
}

// A hooded walker with its lantern glow; a carried block rides over its head.
function drawWalkerSprite(ctx, walker) {
  if (walker.dead) return;
  const sx = walker.x * TILE;
  const sy = walker.y * TILE;
  const bob = walker.leap ? Math.sin((1 - walker.leap.t / 0.26) * Math.PI) * 10 : 0;

  const glow = ctx.createRadialGradient(sx + TILE / 2, sy + 10 - bob, 2, sx + TILE / 2, sy + 10 - bob, 26);
  glow.addColorStop(0, 'rgba(255, 226, 150, 0.4)');
  glow.addColorStop(1, 'rgba(255, 226, 150, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 14, sy - 14, TILE + 28, TILE + 28);

  ctx.fillStyle = '#22301c';
  ctx.fillRect(sx + 4, sy + 7 - bob, TILE - 8, TILE - 9);
  ctx.fillStyle = PLAYER_GREEN;
  ctx.fillRect(sx + 4, sy + 3 - bob, TILE - 8, 9);
  ctx.fillStyle = '#1d2a1a';
  ctx.fillRect(sx + 7, sy + 10 - bob, TILE - 14, 4);
  ctx.fillStyle = '#fbf1c8';
  ctx.fillRect(sx + (walker.facing > 0 ? TILE - 10 : 6), sy + 9 - bob, 4, 4);
  ctx.fillStyle = '#d9b45c';
  ctx.fillRect(sx + (walker.facing > 0 ? TILE - 3 : 1), sy + 14 - bob, 2, 6);

  if (walker.carry) {
    ctx.fillStyle = WARM;
    ctx.fillRect(sx + 5, sy - 9 - bob, TILE - 10, 7);
    ctx.fillStyle = 'rgba(60, 34, 12, 0.6)';
    ctx.fillRect(sx + 5, sy - 4 - bob, TILE - 10, 2);
  }
}

// Drifting specks whose position comes from the tick, so they move without any stored particles.
function drawEmbers(ctx, tick, night) {
  if (night < 0.05) return;
  ctx.globalAlpha = Math.min(1, night);
  for (let ember = 0; ember < 18; ember++) {
    const h = hash3(ember, Math.floor(tick / 3), 2);
    ctx.fillStyle = ember % 2 ? '#f0b35e' : '#f6d79a';
    ctx.fillRect((h % 1000) * (VIEW_W / 1000), (h % 500) * (VIEW_H / 500), 3, 3);
  }
  ctx.globalAlpha = 1;
}

export function createPaint(canvas) {
  const ctx = canvas.getContext('2d');
  const light = createLightMap(VIEW_W / TILE, ROWS);

  function drawFrame(game) {
    const camX = Math.round(game.camX ?? 0);
    const lift = Math.round(game.pan ?? 0);
    const level = game.clockNight ?? 0;

    drawBackdrop(ctx, level, lift);
    light.bake(game.world, game.walker, level);

    ctx.save();
    ctx.translate(-camX, lift);
    drawCeiling(ctx, game.world);

    for (let x = 0; x < game.world.count; x++) {
      if (game.world.chasms[x]) continue;
      for (let y = 0; y < ROWS; y++) {
        const kind = game.world.at(x, y);
        if (kind === BLANK) continue;
        if (kind === GLYPH) drawGlyphTile(ctx, x, y, game.world.glyphAt(x, y), game.aim !== null && game.aim.x === x && game.aim.y === y);
        else if (kind === SHARD) drawCrystal(ctx, game.tick, x, y);
        else if (kind === BEDROCK) continue;
        else drawStone(ctx, game.world, x, y, game.world.at(x, y + 1) === BLANK);
      }
      // Every block the dusk took leaves a faint shadow behind it.
      for (let scar = 0; scar < game.world.biteCount[x]; scar++) {
        const y = game.world.groundRow[x] - 1 - scar;
        if (y <= game.world.topRow[x]) break;
        ctx.fillStyle = 'rgba(28, 20, 16, 0.42)';
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }
    ctx.restore();

    light.blit(ctx, TILE, -camX, lift);

    ctx.save();
    ctx.translate(-camX, lift);
    drawWalkerSprite(ctx, game.walker);
    ctx.restore();

    drawEmbers(ctx, game.tick, game.clockNight);
    if (game.hurt > 0) {
      ctx.fillStyle = `rgba(200, 40, 30, ${game.hurt * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  return { ctx, drawFrame };
}
