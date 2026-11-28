// The far layer: a dusk gradient split by the stage lift, a pale shaft, the moon, a lit skyline, and the
// drifting embers. It reads the clock level and the lift, never the world.
import { TILE, VIEW_H, VIEW_W } from '../config.js';
import { hash3 } from '../rng.js';

const DUSK_RAMP = ['#2a1c36', '#57314a', '#8f4a44', '#c47544', '#e5a95e'];
const DUSK_DARK = '#161128';
const UPPER_RAMP = ['#161626', '#20203a', '#2c2a4c', '#3a3358', '#4a3d63'];
const UPPER_DARK = '#0e0e1c';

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

// Two ramps split by the stage lift, a pale shaft, a low moon and the lit far skyline.
export function drawBackdrop(ctx, level, lift) {
  const split = Math.max(0, lift - TILE * 3);
  bands(ctx, 0, split, ramp(UPPER_RAMP, UPPER_DARK, level, 1.2, 0.08));
  bands(ctx, split, VIEW_H, ramp(DUSK_RAMP, DUSK_DARK, level, 1.35, 0.1));

  const shaft = ctx.createRadialGradient(VIEW_W / 2, 0, 20, VIEW_W / 2, 0, VIEW_H * 0.9);
  shaft.addColorStop(0, 'rgba(255, 238, 196, 0.16)');
  shaft.addColorStop(1, 'rgba(255, 238, 196, 0)');
  ctx.fillStyle = shaft;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const moonX = VIEW_W * 0.78;
  const halo = ctx.createRadialGradient(moonX, 54, 6, moonX, 54, 70);
  halo.addColorStop(0, 'rgba(255, 250, 232, 0.85)');
  halo.addColorStop(0.28, 'rgba(255, 250, 232, 0.35)');
  halo.addColorStop(1, 'rgba(255, 250, 232, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, 54, 70, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fbf3dc';
  ctx.beginPath();
  ctx.arc(moonX, 54, 13, 0, Math.PI * 2);
  ctx.fill();

  // Nine dark towers, each with running rows of faint lit windows.
  for (let tower = 0; tower < 9; tower++) {
    const width = 34 + (hash3(tower, 3) % 46);
    const left = (tower * 128 + (hash3(tower, 4) % 60)) % (VIEW_W + 60) - 40;
    const top = 110 + (hash3(tower, 5) % 210);

    ctx.fillStyle = 'rgba(8, 7, 18, 0.6)';
    ctx.fillRect(left, top, width, VIEW_H - top);

    ctx.fillStyle = 'rgba(255, 236, 190, 0.22)';
    for (let row = top + 12; row < VIEW_H; row += 18) {
      if (hash3(tower, row, 6) % 3 === 0) continue;
      ctx.fillRect(left + 6 + (hash3(tower, row) % (width - 12)), row, 4, 3);
    }
  }
}

// Drifting specks placed from the tick alone, so they move without a stored particle list.
export function drawEmbers(ctx, tick, night) {
  if (night < 0.05) return;

  ctx.globalAlpha = Math.min(1, night);

  for (let ember = 0; ember < 18; ember++) {
    const h = hash3(ember, Math.floor(tick / 3), 2);
    ctx.fillStyle = ember % 2 ? '#f0b35e' : '#f6d79a';
    ctx.fillRect((h % 1000) * (VIEW_W / 1000), (h % 500) * (VIEW_H / 500), 3, 3);
  }

  ctx.globalAlpha = 1;
}
