// A handful of square motes for feedback: pale dust when the walker finds its feet, and a spray of the
// glyph's own pigment when a glyph is read. Purely cosmetic, capped, and drawn in stage pixels.
import { TILE } from '../config.js';

const MAX_MOTES = 140;
const DUST_LIFE = 0.58;
const SPARK_LIFE = 0.46;

// Coordinates are in tiles; `row + 1` is the top of the cell below, which is the ground line.
function mote(x, y, vx, vy, life, size, colour, gravity, spark) {
  return {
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
  };
}

export function createParticles() {
  const motes = [];

  function add(one) {
    if (motes.length >= MAX_MOTES) motes.shift();
    motes.push(one);
  }

  // A low puff that spreads both ways and fades before it can climb far.
  function dust(column, row) {
    for (let index = 0; index < 9; index++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const life = DUST_LIFE * (0.65 + Math.random() * 0.5);
      add(
        mote(
          column + 0.5 + (Math.random() - 0.5) * 0.5,
          row + 0.92,
          side * (0.35 + Math.random() * 1.25),
          -0.28 - Math.random() * 0.95,
          life,
          2 + Math.floor(Math.random() * 3),
          index % 3 === 0 ? '#e0c9a4' : '#bda27c',
          3.1,
          false,
        ),
      );
    }
  }

  // Pigment-coloured sparks with a hot centre, thrown in a rough ring.
  function spark(column, row, tint = '#ffd37a') {
    for (let index = 0; index < 13; index++) {
      const angle = (index / 13) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const speed = 0.7 + Math.random() * 1.8;
      const life = SPARK_LIFE * (0.55 + Math.random() * 0.6);
      add(
        mote(
          column + 0.5,
          row + 0.5,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 0.35,
          life,
          2 + Math.floor(Math.random() * 2),
          tint,
          4.6,
          true,
        ),
      );
    }
  }

  function update(dt) {
    for (let index = motes.length - 1; index >= 0; index--) {
      const one = motes[index];
      one.life -= dt;
      if (one.life <= 0) {
        motes.splice(index, 1);
        continue;
      }
      one.vx *= one.drag;
      one.vy += one.gravity * dt;
      one.x += one.vx * dt;
      one.y += one.vy * dt;
    }
  }

  function draw(ctx) {
    for (const one of motes) {
      const fade = one.life / one.span;
      const alpha = Math.min(1, fade * 1.6);
      const left = Math.round(one.x * TILE - one.size / 2);
      const top = Math.round(one.y * TILE - one.size / 2);

      if (one.spark) {
        ctx.globalAlpha = alpha * 0.24;
        ctx.fillStyle = one.colour;
        ctx.fillRect(left - 1, top - 1, one.size + 2, one.size + 2);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fff0c4';
        ctx.fillRect(left + 1, top + 1, Math.max(1, one.size - 2), Math.max(1, one.size - 2));
      } else {
        ctx.globalAlpha = alpha * 0.8;
        ctx.fillStyle = one.colour;
        ctx.fillRect(left, top, one.size, one.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  return { dust, spark, update, draw, count: () => motes.length };
}
