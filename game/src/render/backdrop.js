// The far layer: a dusk gradient split by the stage lift, a pale shaft, the moon, a lit skyline and the
// drifting embers. Nothing here reads the world, only the clock level and the lift.
import { TILE, VIEW_H, VIEW_W } from '../config.js';
import { hash3 } from '../rng.js';

const SKY_STOPS = ['#2a1c36', '#57314a', '#8f4a44', '#c47544', '#e5a95e'];
const SKY_NIGHT = '#161128';
const HIGH_STOPS = ['#161626', '#20203a', '#2c2a4c', '#3a3358', '#4a3d63'];
const HIGH_NIGHT = '#0e0e1c';

// Split a hex colour into its three channels.
function channel(hex) {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

function mix(from, to, t) {
  const a = channel(from);
  const b = channel(to);
  return `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * t)).join(',')})`;
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));

// A five-stop ramp; each stop fades in separately, so the horizon brightens before the zenith does.
function duskRamp(level) {
  return SKY_STOPS.map((stop, index) => mix(SKY_NIGHT, stop, clamp01(level * 1.35 - index * 0.1)));
}

function highRamp(level) {
  return HIGH_STOPS.map((stop, index) => mix(HIGH_NIGHT, stop, clamp01(level * 1.2 - index * 0.08)));
}

function bands(ctx, top, bottom, colours) {
  const height = Math.max(1, bottom - top);
  colours.forEach((colour, index) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, top + (height / colours.length) * index, VIEW_W, height / colours.length + 1);
  });
}

// Two ramps split by the stage lift, a pale shaft, a low moon and the lit far skyline.
export function drawBackdrop(ctx, level, lift) {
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

// Drifting specks whose position comes from the tick, so they move without any stored particles.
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
