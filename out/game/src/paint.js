// The picture. The backdrop is the dusk sky above the window, then the light map, then the tiles of the
// world, the walker, the aim and finally the embers of a dusk in flight.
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
// Above the last pillar row the sky takes over, so the window is always filled by the spire.
const HIGH_SKY = ['#161626', '#20203a', '#2c2a4c', '#3a3358', '#4a3d63'];

// A tiny hex blend, enough to darken the sky by the clock without a second palette.
function mix(from, to, t) {
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = parts(from);
  const b = parts(to);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
}

function dusk(level) {
  return SKY.map((stop, i) => mix('#161128', stop, Math.min(1, Math.max(0, level * 1.35 - i * 0.1))));
}

function highDusk(level) {
  return HIGH_SKY.map((stop, i) => mix('#0e0e1c', stop, Math.min(1, Math.max(0, level * 1.2 - i * 0.08))));
}

function bands(ctx, from, to, list) {
  const height = Math.max(1, to - from);
  list.forEach((fill, i) => {
    ctx.fillStyle = fill;
    ctx.fillRect(0, from + (height / list.length) * i, VIEW_W, height / list.length + 1);
  });
}

export function createPaint(canvas) {
  const ctx = canvas.getContext('2d');
  const light = createLightMap(VIEW_W / TILE, ROWS);

  function blockAt(game, x, y, top) {
    const pal = { head: game.world.footKinds[x], body: game.world.at(x, y) };
    const base = STONE[top ? pal.head : pal.body];
    const sx = x * TILE;
    const sy = y * TILE;
    ctx.fillStyle = base[0];
    ctx.fillRect(sx, sy, TILE, TILE);
    // Each block is a box of its own: a pale lit top, a face a shade down, and a hard shadow under it. The
    // gaps between blocks stay dark, so a stack reads as separate blocks and never one wall.
    ctx.fillStyle = base[2];
    ctx.fillRect(sx + 1, sy + 1, TILE - 2, 8);
    ctx.fillStyle = base[1];
    ctx.fillRect(sx + 1, sy + 9, TILE - 2, TILE - 13);
    ctx.fillStyle = 'rgba(12, 8, 6, 0.7)';
    ctx.fillRect(sx, sy + TILE - 3, TILE, 3);
    ctx.fillRect(sx, sy, 1, TILE);
    ctx.fillRect(sx + TILE - 1, sy, 1, TILE);
    ctx.fillStyle = 'rgba(255, 248, 225, 0.35)';
    ctx.fillRect(sx + 2, sy + 2, TILE - 4, 2);
    if (top) {
      ctx.fillStyle = PILLAR_TINT;
      for (let i = 0; i < 3; i++) ctx.fillRect(sx + 5 + i * 8, sy + TILE - 9, 5, 3);
    } else {
      ctx.fillStyle = base[2];
      for (let i = 0; i < 2; i++) {
        const h = hash3(x, y, i);
        ctx.fillRect(sx + 4 + (h % 16), sy + 13 + ((h >>> 6) % 10), 6, 2);
      }
    }
  }

  function glyphAt(x, y, glyph, aimed) {
    const pal = GLYPH_PALETTE[glyph % GLYPH_PALETTE.length];
    const sx = x * TILE;
    const sy = y * TILE;
    ctx.fillStyle = pal.tint;
    ctx.fillRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
    ctx.fillStyle = pal.ink;
    for (let i = 0; i < 3; i++) ctx.fillRect(sx + 5, sy + 7 + i * 7, TILE - 10, 3);
    ctx.strokeStyle = aimed ? '#fff4d6' : 'rgba(24, 14, 9, 0.5)';
    ctx.lineWidth = aimed ? 2 : 1;
    ctx.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
  }

  function shardAt(game, x, y) {
    const sx = x * TILE;
    const sy = y * TILE + Math.sin(game.tick / 14 + x) * 2;
    const glow = ctx.createRadialGradient(sx + 15, sy + 16, 2, sx + 15, sy + 16, 26);
    glow.addColorStop(0, 'rgba(200, 240, 255, 0.34)');
    glow.addColorStop(1, 'rgba(200, 240, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 12, sy - 12, TILE + 24, TILE + 24);
    SHARD_TILE.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === 'b') continue;
        ctx.fillStyle = ch === 'e' ? GLINT : INK[(r >> 1) % INK.length];
        ctx.fillRect(sx + c, sy + r, 1, 1);
      }
    });
  }

  function walkerAt(game) {
    const w = game.walker;
    if (w.dead) return;
    const sx = w.x * TILE;
    const sy = w.y * TILE;
    const bob = w.leap ? Math.sin((1 - w.leap.t / 0.26) * Math.PI) * 10 : 0;
    // A hooded walker: a dark cloak, a warm cowl, and a lantern of its own, so it is never lost on a block.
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

  // The sky: the dusk above the spire, the shaft's own light and a low moon, so the window is a place.
  function sky(level, lift) {
    const split = Math.max(0, lift - TILE * 3);
    bands(ctx, 0, split, highDusk(level));
    bands(ctx, split, VIEW_H, dusk(level));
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
    // The skyline of the far spires: heights and dashes of their own, never the playfield.
    for (let i = 0; i < 9; i++) {
      const w = 34 + (hash3(i, 3) % 46);
      const x = (i * 128 + (hash3(i, 4) % 60)) % (VIEW_W + 60) - 40;
      const top = 110 + (hash3(i, 5) % 210);
      ctx.fillStyle = 'rgba(8, 7, 18, 0.6)';
      ctx.fillRect(x, top, w, VIEW_H - top);
      ctx.fillStyle = 'rgba(255, 236, 190, 0.22)';
      for (let d = top + 12; d < VIEW_H; d += 18) {
        if (hash3(i, d, 6) % 3 !== 0) ctx.fillRect(x + 6 + (hash3(i, d) % (w - 12)), d, 4, 3);
      }
    }
  }

  function embers(game) {
    if (game.clockNight < 0.05) return;
    ctx.globalAlpha = Math.min(1, game.clockNight);
    for (let i = 0; i < 18; i++) {
      const h = hash3(i, Math.floor(game.tick / 3), 2);
      ctx.fillStyle = i % 2 ? '#f0b35e' : '#f6d79a';
      ctx.fillRect((h % 1000) * (VIEW_W / 1000), (h % 500) * (VIEW_H / 500), 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  // One frame: sky, world, light, walker, embers, and a red edge when the walker is knocked out.
  function drawFrame(game) {
    const camX = Math.round(game.camX ?? 0);
    const lift = Math.round(game.pan ?? 0);
    const level = game.clockNight ?? 0;

    sky(level, lift);
    light.bake(game.world, game.walker, level);

    ctx.save();
    ctx.translate(-camX, lift);
    // The ceiling slab over the whole run, one bar of stone with its crack line.
    ctx.fillStyle = '#3a332d';
    ctx.fillRect(0, TILE, game.world.count * TILE, TILE);
    ctx.fillStyle = '#221e1b';
    for (let x = 0; x < game.world.count; x++) ctx.fillRect(x * TILE + 4 + (hash3(x, 1, 4) % 3) * 6, TILE + 4, 10, 3);

    for (let x = 0; x < game.world.count; x++) {
      if (game.world.chasms[x]) continue;
      for (let y = 0; y < ROWS; y++) {
        const kind = game.world.at(x, y);
        if (kind === BLANK) continue;
        if (kind === GLYPH) glyphAt(x, y, game.world.glyphAt(x, y), game.aim !== null && game.aim.x === x && game.aim.y === y);
        else if (kind === SHARD) shardAt(game, x, y);
        else if (kind === BEDROCK) continue;
        else blockAt(game, x, y, game.world.at(x, y + 1) === BLANK);
      }
      // A scar reads as a soft shadow on the empty ground above the pillar.
      for (let s = 0; s < game.world.biteCount[x]; s++) {
        const y = game.world.groundRow[x] - 1 - s;
        if (y <= game.world.topRow[x]) break;
        ctx.fillStyle = 'rgba(28, 20, 16, 0.42)';
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }
    ctx.restore();

    light.blit(ctx, TILE, -camX, lift);

    ctx.save();
    ctx.translate(-camX, lift);
    walkerAt(game);
    ctx.restore();

    embers(game);
    if (game.hurt > 0) {
      ctx.fillStyle = `rgba(200, 40, 30, ${game.hurt * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  return { ctx, drawFrame };
}
