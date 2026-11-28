// A handful of square motes for feedback: pale dust when the walker finds its feet, and a ring of the
// glyph's own pigment when one is read. Cosmetic, capped, drawn in stage pixels.
import { TILE } from '../config.js';

const LIMIT = 140;
const DUST_SECONDS = 0.58;
const SPARK_SECONDS = 0.46;

export function createParticles() {
  const motes = [];

  // A mote lives in tile coordinates; `row + 0.92` sits on the ground line of the cell below it.
  function newMote(x, y, vx, vy, life, size, colour, gravity, spark) {
    motes.push({
      x,
      y,
      vx,
      vy,
      life,
      span: life,
      size,
      colour,
      gravity,
      spark,
      drag: 0.92 + Math.random() * 0.04,
    });

    // The list is capped by dropping the oldest mote first.
    if (motes.length > LIMIT) motes.shift();
  }

  // A low puff that spreads both ways and fades before it can climb far.
  function dust(column, row) {
    let index = 0;

    while (index < 9) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const life = DUST_SECONDS * (0.65 + Math.random() * 0.5);
      const x = column + 0.5 + (Math.random() - 0.5) * 0.5;
      const y = row + 0.92;
      const vx = side * (0.35 + Math.random() * 1.25);
      const vy = -0.28 - Math.random() * 0.95;
      const size = 2 + Math.floor(Math.random() * 3);
      const colour = index % 3 === 0 ? '#e0c9a4' : '#bda27c';

      newMote(x, y, vx, vy, life, size, colour, 3.1, false);
      index += 1;
    }
  }

  // Pigment-coloured sparks with a hot centre, thrown in a rough ring.
  function spark(column, row, tint = '#ffd37a') {
    for (let index = 0; index < 13; index++) {
      const angle = (index / 13) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const speed = 0.7 + Math.random() * 1.8;
      const life = SPARK_SECONDS * (0.55 + Math.random() * 0.6);
      const x = column + 0.5;
      const y = row + 0.5;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed - 0.35;
      const size = 2 + Math.floor(Math.random() * 2);

      newMote(x, y, vx, vy, life, size, tint, 4.6, true);
    }
  }

  // Age every mote; the spent ones leave the list.
  function update(dt) {
    let index = motes.length - 1;

    while (index >= 0) {
      const mote = motes[index];
      mote.life -= dt;

      if (mote.life <= 0) {
        motes.splice(index, 1);
      } else {
        mote.vx *= mote.drag;
        mote.vy += mote.gravity * dt;
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;
      }

      index -= 1;
    }
  }

  function draw(ctx) {
    for (const mote of motes) {
      const fade = mote.life / mote.span;
      const alpha = Math.min(1, fade * 1.6);
      const left = Math.round(mote.x * TILE - mote.size / 2);
      const top = Math.round(mote.y * TILE - mote.size / 2);

      if (mote.spark) {
        // A pigment halo with a hot core inside it.
        ctx.globalAlpha = alpha * 0.24;
        ctx.fillStyle = mote.colour;
        ctx.fillRect(left - 1, top - 1, mote.size + 2, mote.size + 2);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fff0c4';
        ctx.fillRect(left + 1, top + 1, Math.max(1, mote.size - 2), Math.max(1, mote.size - 2));
        continue;
      }

      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = mote.colour;
      ctx.fillRect(left, top, mote.size, mote.size);
    }

    ctx.globalAlpha = 1;
  }

  return { dust, spark, update, draw, count: () => motes.length };
}
