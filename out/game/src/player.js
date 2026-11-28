// The walker: one cell wide, standing on the head of a column and stepping onto a one-block rise.
// A block that lands on its head is carried; a block taken from under it drops it. A walker with
// nothing beneath it falls, and a fall from too high is the end of the run.
import { BEDROCK, BLANK, CEIL_ROW, FALL_LETHAL, GRAVITY, ROWS, WALK_SPEED } from './config.js';

export function createWalker(hero) {
  const walker = {
    x: hero, y: 0, vy: 0, carry: false, facing: 1, dead: false, why: '',
    leap: null, ground: true, from: undefined,
  };

  function drop(reason) {
    walker.dead = true;
    walker.why = reason;
  }

  // The head cell of a column is its highest blank cell.
  function topOf(world, x) {
    for (let y = ROWS - 1; y > CEIL_ROW; y--) {
      if (world.at(x, y) === BLANK) return y;
    }
    return ROWS - 1;
  }

  return {
    walker,
    topOf,

    // Put the walker on the hero's head at the start of a run, hands empty.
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

    // Put down whatever is held without moving.
    clearHold() {
      walker.carry = false;
    },

    // A block came to rest on the walker's head.
    land(kind) {
      walker.carry = true;
      return kind;
    },

    // The floor was taken away from under the walker.
    release() {
      walker.ground = false;
      walker.carry = false;
    },

    // One deliberate step sideways: up a single block, or onto a level head.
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
      // Keep the column the walker came from, so the gate knows which oneicle just arrived.
      walker.from = walker.was;
      walker.was = next;
      return { moved: true };
    },

    // A hop across a scarred column.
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
      const destination = walker.leap.to;
      walker.leap = null;
      walker.x = destination;
      walker.y = topOf(world, destination);
      walker.vy = 0;
      walker.ground = true;
      return destination;
    },

    // Gravity resolved in whole cells, at most four falls in one tick.
    fall(world, dt) {
      if (walker.dead || walker.leap) return;
      walker.vy = Math.min(walker.vy + GRAVITY * dt, 14);
      let steps = 0;
      while (walker.vy >= 1 && steps < 4) {
        steps += 1;
        walker.vy -= 1;
        const below = walker.y + 1 < ROWS ? world.at(walker.x, walker.y + 1) : BEDROCK;
        if (below !== BLANK) {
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

    kill(reason) {
      drop(reason);
    },

    speed: WALK_SPEED,
    alive: () => !walker.dead,
    standing: () => walker.ground,
    held: () => walker.carry,
    getX: () => walker.x,
    getY: () => walker.y,
    getCarry: () => walker.carry,
    getFrom: () => walker.from,
    hold() {
      walker.carry = true;
    },
    // Move the walker without a step: spells use this to set it down on a column head.
    snap(world, x) {
      walker.x = Math.max(0, Math.min(world.count - 1, x));
      walker.y = topOf(world, walker.x);
      walker.vy = 0;
      walker.leap = null;
      walker.ground = true;
    },
    isDead: () => walker.dead,
  };
}
