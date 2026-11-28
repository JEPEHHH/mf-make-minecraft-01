// The walker on the pillar: one tile wide, standing on the top cell of a column and stepping up a glyph
// hello to the next one. A block that lands on its head is carried, a block that lands where it stands is
// jumped on, and a walker left with nothing under it falls, and falls out.
import { BEDROCK, BLANK, CEIL_ROW, FALL_LETHAL, GRAVITY, ROWS, WALK_SPEED } from './config.js';

export function createWalker(hero) {
  const walker = { x: hero, y: 0, vy: 0, carry: false, facing: 1, dead: false, why: '', leap: null, ground: true };

  function drop(why) {
    walker.dead = true;
    walker.why = why;
  }

  // The top cell of a column: the last blank above its first standing block.
  function topOf(world, x) {
    for (let y = ROWS - 1; y > CEIL_ROW; y--) {
      if (world.at(x, y) === BLANK) return y;
    }
    return ROWS - 1;
  }

  return {
    walker,
    topOf,

    // A fresh run: the walker on the head of the hero pillar with nothing in hand.
    relink(world) {
      walker.x = hero;
      walker.y = topOf(world, hero);
      walker.vy = 0;
      walker.carry = false;
      walker.leap = null;
      walker.dead = false;
      walker.why = '';
      walker.ground = true;
    },

    // The walker may set a block down without dropping it: a spell or the gate uses this.
    clearHold() {
      walker.carry = false;
    },

    // Something stood on the head of the walker: it is carried while the walker stands there.
    land(kind) {
      walker.carry = true;
      return kind;
    },
    release() {
      walker.ground = false;
      walker.carry = false;
    },

    // A step to the next column, onto the head of a glyph hello or onto an empty top cell.
    step(world, dir) {
      if (walker.dead || walker.leap) return { moved: false };
      walker.facing = dir;
      if (walker.carry) return { moved: false, carried: true };
      const next = walker.x + dir;
      if (!world.inBounds(next, 0) || world.chasms[next]) return { moved: false, chasm: true };
      const landing = world.at(next, walker.y) === BLANK ? walker.y : walker.y - 1;
      if (landing <= CEIL_ROW || world.at(next, landing) !== BLANK || world.at(next, landing + 1) === BLANK) {
        return { moved: false, wall: true };
      }
      walker.x = next;
      walker.y = landing;
      walker.vy = 0;
      walker.ground = true;
      return { moved: true };
    },

    // A leap over a chasm: the only way across short of a spiral.
    leap(world, dir) {
      const next = walker.x + dir;
      if (walker.leap || walker.dead || !world.chasms[next]) return false;
      walker.leap = { from: walker.x, to: next, t: 0 };
      return true;
    },

    leapStep(world, dt) {
      if (!walker.leap) return null;
      walker.leap.t += dt;
      if (walker.leap.t < 0.26) return null;
      const to = walker.leap.to;
      walker.leap = null;
      walker.x = to;
      walker.y = topOf(world, to);
      walker.vy = 0;
      walker.ground = true;
      return to;
    },

    // Gravity in whole cells, at most four a step, and a fall out of the grid is out.
    fall(world, dt) {
      if (walker.dead || walker.leap) return;
      walker.vy = Math.min(walker.vy + GRAVITY * dt, 14);
      let guard = 0;
      while (walker.vy >= 1 && guard < 4) {
        guard += 1;
        walker.vy -= 1;
        const under = walker.y + 1 < ROWS ? world.at(walker.x, walker.y + 1) : BEDROCK;
        if (under !== BLANK) {
          if (walker.vy >= FALL_LETHAL) drop('fell down the shaft');
          walker.ground = true;
          walker.vy = 0;
          continue;
        }
        walker.y += 1;
        walker.ground = false;
        if (walker.y >= ROWS - 1) {
          drop('dropped off the cracked floor');
          return;
        }
      }
    },

    kill(why) {
      drop(why);
    },

    speed: WALK_SPEED,
    alive: () => !walker.dead,
    standing: () => walker.ground,
    held: () => walker.carry,
    clearHold() {
      walker.carry = false;
    },
    hold() {
      walker.carry = true;
    },
    // A spell moves the walker without a step: it snaps to the head of a column.
    snap(world, x) {
      walker.x = Math.max(0, Math.min(world.count - 1, x));
      walker.y = topOf(world, walker.x);
      walker.vy = 0;
      walker.leap = null;
      walker.ground = true;
    },
    // Stuck under the ceiling with no way up is a fall out of the run.
    isDead: () => walker.dead,
  };
}
