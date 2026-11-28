// The far layer: a dusk gradient split by the stage lift, a pale shaft, the moon, a lit skyline, and the
// drifting embers. It reads the clock level and the lift, never the world.
import { TILE, VIEW_H, VIEW_W } from '../config.js';
import { hash3 } from '../rng.js';

const DUSK_STOPS = ['#2a1c36', '#57314a', '#8f4a44', '#c47544', '#e5a95e'];
const DUSK_NIGHT = '#161128';
const HIGH_STOPS = ['#161626', '#20203a', '#2c2a4c', '#3a3358', '#4a3d63'];
const HIGH_NIGHT = '#0e0e1c';

// A hex colour as three channels.
function channels(hex) {
  const out = [];
  for (let at = 1; at < 6; at += 2) out.push(parseInt(hex.slice(at, at + 2), 16));
  return out;
}

function mix(from, to, t) {
  const a = channels(from);
  const b = channels(to);
  const parts = [];

  for (let i = 0; i < 3; i++) parts.push(Math.round(a[i] + (b[i] - a[i]) * t));
  return `rgb(${parts.join(',')})`;
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));

// Each stop of a ramp fades in on its own, so the horizon brightens before the zenith does.
function ramp(stops, night, level, rate, step) {
  const colours = [];
  for (let index = 0; index < stops.length; index++) {
    colours.push(mix(night, stops[index], clamp01(level * rate - index * step)));
  }
  return colours;
}

function bands(ctx, top, bottom, colours) {
  const height = Math.max(1, bottom - top);
  const slice = height / colours.length;

  for (let index = 0; index < colours.length; index++) {
    ctx.fillStyle = colours[index];
    ctx.fillRect(0, top + slice * index, VIEW_W, slice + 1);
  }
}

// Two ramps split by the stage lift, a pale shaft, a low moon and the lit far skyline.
export function drawBackdrop(ctx, level, lift) {
  const split = Math.max(0, lift - TILE * 3);
  bands(ctx, 0, split, ramp(HIGH_STOPS, HIGH_NIGHT, level, 1.2, 0.08));
  bands(ctx, split, VIEW_H, ramp(DUSK_STOPS, DUSK_NIGHT, level, 1.35, 0.1));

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
      if (hash3(tower, d, 6) % 3 !== 0) {
        ctx.fillRect(x + 6 + (hash3(tower, d) % (width - 12)), d, 4, 3);
      }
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
