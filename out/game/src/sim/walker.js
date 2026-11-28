// The walker: one cell tall, perched on a pillar head. It steps one block up or across, carries a block
// that settles on its head, falls when the floor under it goes, hops a chasm, and drops a cell at a time;
// a fall of nine cells or more ends the run.
import { BEDROCK, BLANK, CEIL_ROW, FALL_LETHAL, GRAVITY, ROWS, WALK_SPEED } from '../config.js';

export function createWalker(hero) {
  const body = {
    x: hero,
    y: 0,
    vy: 0,
    carry: false,
    facing: 1,
    dead: false,
    why: '',
    leap: null,
    ground: true,
    from: undefined,
  };

  function die(reason) {
    body.dead = true;
    body.why = reason;
  }

  // The highest blank cell of a column: where a standing walker belongs.
  function topOf(world, x) {
    for (let y = ROWS - 1; y > CEIL_ROW; y--) {
      if (world.at(x, y) === BLANK) return y;
    }
    return ROWS - 1;
  }

  // One deliberate sideways move: a single block up, or a level head across.
  function step(world, dir) {
    if (body.dead || body.leap) return { moved: false };

    body.facing = dir;
    if (body.carry) return { moved: false, carried: true };

    const next = body.x + dir;
    if (!world.inBounds(next, 0) || world.chasms[next]) return { moved: false, chasm: true };

    // Step up onto a block level with the head, otherwise move across at the same height.
    const landing = world.at(next, body.y) === BLANK ? body.y : body.y - 1;
    const blocked =
      landing <= CEIL_ROW ||
      world.at(next, landing) !== BLANK ||
      world.at(next, landing + 1) === BLANK;
    if (blocked) return { moved: false, wall: true };

    body.x = next;
    body.y = landing;
    body.vy = 0;
    body.ground = true;
    // Both columns are remembered, so the gate can tell whose oneicle is arriving.
    body.from = body.was;
    body.was = next;

    return { moved: true };
  }

  // Begin a hop over a scarred column.
  function leap(world, dir) {
    const next = body.x + dir;
    if (body.leap || body.dead || !world.chasms[next]) return false;

    body.leap = { from: body.x, to: next, t: 0 };
    return true;
  }

  // Carry the hop forward; returns the landing column once the arc is done.
  function leapStep(world, dt) {
    if (!body.leap) return null;

    body.leap.t += dt;
    if (body.leap.t < 0.26) return null;

    const destination = body.leap.to;
    body.leap = null;
    body.x = destination;
    body.y = topOf(world, destination);
    body.vy = 0;
    body.ground = true;

    return destination;
  }

  // Gravity in whole cells, at most four cells a tick.
  function fall(world, dt) {
    if (body.dead || body.leap) return;

    body.vy = Math.min(body.vy + GRAVITY * dt, 14);

    let cells = 0;
    while (body.vy >= 1 && cells < 4) {
      cells += 1;
      body.vy -= 1;

      const below = body.y + 1 < ROWS ? world.at(body.x, body.y + 1) : BEDROCK;
      if (below !== BLANK) {
        if (body.vy >= FALL_LETHAL) die('fell down the shaft');
        body.ground = true;
        body.vy = 0;
        continue;
      }

      body.y += 1;
      body.ground = false;

      if (body.y >= ROWS - 1) {
        die('dropped off the cracked floor');
        return;
      }
    }
  }

  return {
    walker: body,
    topOf,

    // Stand on the hero's head, hands empty.
    relink(world) {
      body.x = hero;
      body.y = topOf(world, hero);
      body.vy = 0;
      body.carry = false;
      body.leap = null;
      body.dead = false;
      body.why = '';
      body.ground = true;
    },

    // Let go of whatever is held, without moving.
    clearHold() {
      body.carry = false;
    },

    // A block has settled on the walker's head.
    land(kind) {
      body.carry = true;
      return kind;
    },

    // The ground vanished from under the walker.
    release() {
      body.ground = false;
      body.carry = false;
    },

    step,
    leap,
    leapStep,
    fall,

    kill(reason) {
      die(reason);
    },

    speed: WALK_SPEED,
    alive: () => !body.dead,
    standing: () => body.ground,
    held: () => body.carry,
    getX: () => body.x,
    getY: () => body.y,
    getCarry: () => body.carry,
    getFrom: () => body.from,

    hold() {
      body.carry = true;
    },

    // Put the walker on a column head without stepping there; spells teleport it this way.
    snap(world, x) {
      body.x = Math.max(0, Math.min(world.count - 1, x));
      body.y = topOf(world, body.x);
      body.vy = 0;
      body.leap = null;
      body.ground = true;
    },

    isDead: () => body.dead,
  };
}
