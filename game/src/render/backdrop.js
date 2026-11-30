// The far layer: a dusk gradient split by the stage lift, a pale shaft, the moon, a lit skyline, and the
// drifting embers. It reads the clock level and the lift, never the world.
import { TILE, VIEW_H, VIEW_W } from '../config.js';
import { hash3 } from '../rng.js';

const DUSK_RAMP = ['#241733', '#4a2846', '#7d3c48', '#b05e42', '#e08a4c'];
const DUSK_DARK = '#120e22';
const UPPER_RAMP = ['#111022', '#191831', '#231f42', '#2e2a4c', '#3a3157'];
const UPPER_DARK = '#0a0a15';

// A hex colour as three channels, read once per call.
function rgbOf(hex) {
  const c = [];
  for (let at = 1; at < 6; at += 2) c.push(parseInt(hex.slice(at, at + 2), 16));
  return c;
}

// Blend two hex colours and hand the result back to the canvas.
function blend(from, to, t) {
  const a = rgbOf(from);
  const b = rgbOf(to);
  const parts = [];

  for (let i = 0; i < 3; i++) parts.push(Math.round(a[i] + (b[i] - a[i]) * t));
  return `rgb(${parts.join(',')})`;
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));

// Each stop of a ramp fades in on its own, so the horizon brightens before the zenith does.
function ramp(stops, dark, level, rate, step) {
  return stops.map((stop, index) => blend(dark, stop, clamp01(level * rate - index * step)));
}

// Paint a ramp into a vertical band as equal slices.
function bands(ctx, top, bottom, colours) {
  const slice = Math.max(1, bottom - top) / colours.length;

  colours.forEach((colour, index) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, top + slice * index, VIEW_W, slice + 1);
  });
}

// The sealed ceiling: a band of dark sky just under the top edge, and the vaulted lip that walls it off.
export function drawVault(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, TILE);

  sky.addColorStop(0, '#05040a');
  sky.addColorStop(1, '#100d1c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, TILE);

  ctx.fillStyle = '#4a3c3c';
  ctx.fillRect(0, TILE, VIEW_W, 3);

  for (let x = 24; x < VIEW_W; x += 48) {
    const h = 5 + (hash3(x, 2) % 4);
    ctx.fillStyle = '#312638';
    ctx.fillRect(x, TILE + 3, 8, h);
  }
}

// Two ramps split by the stage lift, a pale shaft, a low moon and the lit far skyline.
export function drawBackdrop(ctx, level, lift) {
  const split = Math.max(TILE * 3, lift - TILE * 3);
  bands(ctx, 0, split, ramp(UPPER_RAMP, UPPER_DARK, level, 1.2, 0.08));
  bands(ctx, split, VIEW_H, ramp(DUSK_RAMP, DUSK_DARK, level, 1.35, 0.1));

  const shaft = ctx.createRadialGradient(VIEW_W / 2, 0, 20, VIEW_W / 2, 0, VIEW_H * 0.9);
  shaft.addColorStop(0, 'rgba(255, 214, 170, 0.12)');
  shaft.addColorStop(1, 'rgba(255, 214, 170, 0)');
  ctx.fillStyle = shaft;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // The sky body: near black behind the lower columns, so every lit face reads at a glance.
  const body = ctx.createLinearGradient(0, VIEW_H * 0.38, 0, VIEW_H);
  body.addColorStop(0, 'rgba(5, 4, 11, 0)');
  body.addColorStop(1, 'rgba(5, 4, 11, 0.88)');
  ctx.fillStyle = body;
  ctx.fillRect(0, VIEW_H * 0.38, VIEW_W, VIEW_H * 0.62);

  const moonX = VIEW_W * 0.8;
  const moonY = TILE + 34;
  const halo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 62);
  halo.addColorStop(0, 'rgba(255, 250, 232, 0.8)');
  halo.addColorStop(0.28, 'rgba(255, 250, 232, 0.26)');
  halo.addColorStop(1, 'rgba(255, 250, 232, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fbf3dc';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 11, 0, Math.PI * 2);
  ctx.fill();

  // Nine dark towers, each with running rows of faint lit windows.
  for (let tower = 0; tower < 9; tower++) {
    const width = 34 + (hash3(tower, 3) % 46);
    const left = (tower * 128 + (hash3(tower, 4) % 60)) % (VIEW_W + 60) - 40;
    const top = 120 + (hash3(tower, 5) % 150);

    ctx.fillStyle = 'rgba(6, 5, 14, 0.55)';
    ctx.fillRect(left, top, width, VIEW_H - top);

    ctx.fillStyle = 'rgba(255, 236, 190, 0.18)';
    for (let row = top + 12; row < VIEW_H; row += 18) {
      if (hash3(tower, row, 6) % 3 === 0) continue;
      ctx.fillRect(left + 6 + (hash3(tower, row) % (width - 12)), row, 4, 3);
    }
  }
}

// Drifting specks and rising sparks, placed from the tick alone, so they move without a stored list.
export function drawEmbers(ctx, tick, night) {
  if (night < 0.05) return;

  ctx.globalAlpha = Math.min(1, night);

  // A two-tone sky: pale sparks climbing off the bed, darker specks drifting with it.
  for (let ember = 0; ember < 26; ember++) {
    const rise = (tick * 0.7 + ember * 23) % 320;
    const h = hash3(ember, Math.floor(tick / 4), 2);
    const fade = 1 - rise / 320;

    ctx.globalAlpha = Math.min(1, night) * (0.35 + fade * 0.65);
    ctx.fillStyle = ember % 2 ? '#f0b35e' : '#f6d79a';
    ctx.fillRect((h % 1000) * (VIEW_W / 1000), VIEW_H - 20 - rise, ember % 3 === 0 ? 3 : 2, 3);
  }

  ctx.globalAlpha = 1;
}
