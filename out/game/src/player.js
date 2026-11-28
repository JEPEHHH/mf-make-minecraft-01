// The walker is a one-cell figure on top of a pillar. It can step up a single block, carry a block that
// lands on its head, lose its footing when the block under it goes, and fall; a fall from too high ends
// the run.
import { BEDROCK, BLANK, CEIL_ROW, FALL_LETHAL, GRAVITY, ROWS, WALK_SPEED } from './config.js';

export function createWalker(hero) {
  const walker = {
    x: hero, y: 0, vy: 0, carry: false, facing: 1, dead: false, why: '',
    leap: null, ground: true, from: undefined,
  };

  function fallShort(reason) {
    walker.dead = true;
    walker.why = reason;
  }

  // The head of a column is simply its highest blank cell.
  function columnHead(world, x) {
    for (let y = ROWS - 1; y > CEIL_ROW; y--) {
      if (world.at(x, y) === BLANK) return y;
    }
    return ROWS - 1;
  }

  const api = {
    walker,
    topOf: columnHead,

    // Stand on the hero's head with empty hands.
    relink(world) {
      walker.x = hero;
      walker.y = columnHead(world, hero);
      walker.vy = 0;
      walker.carry = false;
      walker.leap = null;
      walker.dead = false;
      walker.why = '';
      walker.ground = true;
    },

    // Drop whatever is held, staying put.
    clearHold() {
      walker.carry = false;
    },

    // A block has settled on the walker's head.
    land(kind) {
      walker.carry = true;
      return kind;
    },

    // The ground vanished from under the walker.
    release() {
      walker.ground = false;
      walker.carry = false;
    },

    // One deliberate sideways step, up a single block or across a level head.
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
      // Remember both columns so the gate knows whose oneicle is arriving.
      walker.from = walker.was;
      walker.was = next;
      return { moved: true };
    },

    // Start a hop over a scarred column.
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
      walker.y = columnHead(world, destination);
      walker.vy = 0;
      walker.ground = true;
      return destination;
    },

    // Gravity resolved a whole cell at a time, no more than four cells in a tick.
    fall(world, dt) {
      if (walker.dead || walker.leap) return;
      walker.vy = Math.min(walker.vy + GRAVITY * dt, 14);
      let cell = 0;
      while (walker.vy >= 1 && cell < 4) {
        cell += 1;
        walker.vy -= 1;

        const below = walker.y + 1 < ROWS ? world.at(walker.x, walker.y + 1) : BEDROCK;
        if (below !== BLANK) {
          if (walker.vy >= FALL_LETHAL) fallShort('fell down the shaft');
          walker.ground = true;
          walker.vy = 0;
          continue;
        }

        walker.y += 1;
        walker.ground = false;
        if (walker.y >= ROWS - 1) {
          fallShort('dropped off the cracked floor');
          return;
        }
      }
    },

    kill(reason) {
      fallShort(reason);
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

    // Place the walker on a column head without a step; spells use this to teleport it.
    snap(world, x) {
      walker.x = Math.max(0, Math.min(world.count - 1, x));
      walker.y = columnHead(world, walker.x);
      walker.vy = 0;
      walker.leap = null;
      walker.ground = true;
    },

    isDead: () => walker.dead,
  };

  return api;
}
