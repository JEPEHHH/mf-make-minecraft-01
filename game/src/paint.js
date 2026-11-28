// The frame, in order: the dusk backdrop, the world's tiles shaded by the light sheet, the walker, the
// aim outline and the embers. The warm parchment-and-dusk palette is chosen once here and reused by
// every piece drawn on top of it.
import { BLANK, BEDROCK, GLYPH, GLYPH_PALETTE, PILLAR_TINT, PLAYER_GREEN, ROWS, SHARD, TILE, VIEW_H, VIEW_W } from './config.js';
import { SHARD_TILE } from './tileart.js';
import { createLightMap } from './lightmap.js';
import { hash3 } from './rng.js';

const SKY = ['#2a1c36', '#57314a', '#8f4a44', '#c47544', '#e5a95e'];
const INK = ['#a9d9e8', '#8cc6dc', '#6eacc8', '#5490b0', '#3b7494'];
const GLINT = '#eaf7ff';
const WARM = '#f0c477';
const STONE = {
  slate: ['#93a3b6', '#a9b9cc', '#d8e6f2'],
  ash: ['#c9b294', '#dfc8a8', '#f8e7c6'],
  clay: ['#c47a5c', '#db9375', '#fbb79a'],
};
// Above the last pillar row the sky turns colder and deeper, so the spire fills the window top to bottom.
const HIGH_SKY = ['#161626', '#20203a', '#2c2a4c', '#3a3358', '#4a3d63'];

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

function blend(from, to, t) {
  const a = rgb(from);
  const b = rgb(to);
  return `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * t)).join(',')})`;
}

function duskPalette(level) {
  return SKY.map((stop, index) => blend('#161128', stop, Math.min(1, Math.max(0, level * 1.35 - index * 0.1))));
}

function highPalette(level) {
  return HIGH_SKY.map((stop, index) => blend('#0e0e1c', stop, Math.min(1, Math.max(0, level * 1.2 - index * 0.08))));
}

function paintBands(ctx, top, bottom, colours) {
  const height = Math.max(1, bottom - top);
  colours.forEach((colour, index) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, top + (height / colours.length) * index, VIEW_W, height / colours.length + 1);
  });
}

export function createPaint(canvas) {
  const ctx = canvas.getContext('2d');
  const light = createLightMap(VIEW_W / TILE, ROWS);

  // One stone block: a bright lid, a face a shade darker, hard edges and a little carved grain.
  function paintStone(game, x, y, isHead) {
    const kind = isHead ? game.world.footKinds[x] : game.world.at(x, y);
    const shades = STONE[kind];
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

    if (isHead) {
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

  // A written glyph: pigmented face, three ink bars, and a bright outline when it is aimed at.
  function paintGlyph(x, y, glyph, aimed) {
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

  // A oneicle: a hovering crystal with a cool halo, drawn pixel by pixel from its letter grid.
  function paintOneicle(game, x, y) {
    const sx = x * TILE;
    const sy = y * TILE + Math.sin(game.tick / 14 + x) * 2;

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
        ctx.fillStyle = pixel === 'e' ? GLINT : INK[(row >> 1) % INK.length];
        ctx.fillRect(sx + col, sy + row, 1, 1);
      }
    }
  }

  // A hooded walker with a lantern glow. When it carries a block, a lit bar rides over its head.
  function paintWalker(game) {
    const w = game.walker;
    if (w.dead) return;
    const sx = w.x * TILE;
    const sy = w.y * TILE;
    const bob = w.leap ? Math.sin((1 - w.leap.t / 0.26) * Math.PI) * 10 : 0;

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
    ctx.fillRect(sx + (w.facing > 0 ? TILE - 10 : 6), sy + 9 - bob, 4, 4);
    ctx.fillStyle = '#d9b45c';
    ctx.fillRect(sx + (w.facing > 0 ? TILE - 3 : 1), sy + 14 - bob, 2, 6);

    if (w.carry) {
      ctx.fillStyle = WARM;
      ctx.fillRect(sx + 5, sy - 9 - bob, TILE - 10, 7);
      ctx.fillStyle = 'rgba(60, 34, 12, 0.6)';
      ctx.fillRect(sx + 5, sy - 4 - bob, TILE - 10, 2);
    }
  }

  // The backdrop: two dusk gradients split by the stage lift, a pale shaft, a low moon, and the far
  // skyline with its scattered firelit windows.
  function paintBackdrop(level, lift) {
    const split = Math.max(0, lift - TILE * 3);
    paintBands(ctx, 0, split, highPalette(level));
    paintBands(ctx, split, VIEW_H, duskPalette(level));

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

  function paintEmbers(game) {
    if (game.clockNight < 0.05) return;
    ctx.globalAlpha = Math.min(1, game.clockNight);
    for (let ember = 0; ember < 18; ember++) {
      const h = hash3(ember, Math.floor(game.tick / 3), 2);
      ctx.fillStyle = ember % 2 ? '#f0b35e' : '#f6d79a';
      ctx.fillRect((h % 1000) * (VIEW_W / 1000), (h % 500) * (VIEW_H / 500), 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  function drawFrame(game) {
    const camX = Math.round(game.camX ?? 0);
    const lift = Math.round(game.pan ?? 0);
    const level = game.clockNight ?? 0;

    paintBackdrop(level, lift);
    light.bake(game.world, game.walker, level);

    ctx.save();
    ctx.translate(-camX, lift);
    // The ceiling slab runs the width of the spire.
    ctx.fillStyle = '#3a332d';
    ctx.fillRect(0, TILE, game.world.count * TILE, TILE);
    ctx.fillStyle = '#221e1b';
    for (let x = 0; x < game.world.count; x++) {
      ctx.fillRect(x * TILE + 4 + (hash3(x, 1, 4) % 3) * 6, TILE + 4, 10, 3);
    }

    for (let x = 0; x < game.world.count; x++) {
      if (game.world.chasms[x]) continue;
      for (let y = 0; y < ROWS; y++) {
        const kind = game.world.at(x, y);
        if (kind === BLANK) continue;
        if (kind === GLYPH) paintGlyph(x, y, game.world.glyphAt(x, y), game.aim !== null && game.aim.x === x && game.aim.y === y);
        else if (kind === SHARD) paintOneicle(game, x, y);
        else if (kind === BEDROCK) continue;
        else paintStone(game, x, y, game.world.at(x, y + 1) === BLANK);
      }
      // Each block the dusk took leaves a faint shadow behind.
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
    paintWalker(game);
    ctx.restore();

    paintEmbers(game);
    if (game.hurt > 0) {
      ctx.fillStyle = `rgba(200, 40, 30, ${game.hurt * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  return { ctx, drawFrame };
}
