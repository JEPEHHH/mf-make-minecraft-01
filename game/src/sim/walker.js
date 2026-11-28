// The walker: one cell tall, perched on a pillar head. It steps one block up or across, carries a block
// that lands on its head, falls when the block under it goes, hops a chasm, and drops a cell at a time; a
// fall of nine cells or more ends the run.
import { BEDROCK, BLANK, CEIL_ROW, FALL_LETHAL, GRAVITY, ROWS, WALK_SPEED } from '../config.js';

export function createWalker(hero) {
  const self = {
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

  function perish(reason) {
    self.dead = true;
    self.why = reason;
  }

  // The highest blank cell in a column: where a standing walker belongs.
  function topOf(world, x) {
    for (let y = ROWS - 1; y > CEIL_ROW; y--) {
      if (world.at(x, y) === BLANK) return y;
    }
    return ROWS - 1;
  }

  // One deliberate sideways move: a single block up, or a level head across.
  function step(world, dir) {
    if (self.dead || self.leap) return { moved: false };

    self.facing = dir;
    if (self.carry) return { moved: false, carried: true };

    const next = self.x + dir;
    if (!world.inBounds(next, 0) || world.chasms[next]) return { moved: false, chasm: true };

    const landing = world.at(next, self.y) === BLANK ? self.y : self.y - 1;
    const wall =
      landing <= CEIL_ROW ||
      world.at(next, landing) !== BLANK ||
      world.at(next, landing + 1) === BLANK;
    if (wall) return { moved: false, wall: true };

    self.x = next;
    self.y = landing;
    self.vy = 0;
    self.ground = true;
    // Remember both columns, so the gate can tell whose oneicle is arriving.
    self.from = self.was;
    self.was = next;

    return { moved: true };
  }

  // Begin a hop over a scarred column.
  function leap(world, dir) {
    const next = self.x + dir;
    if (self.leap || self.dead || !world.chasms[next]) return false;

    self.leap = { from: self.x, to: next, t: 0 };
    return true;
  }

  function leapStep(world, dt) {
    if (!self.leap) return null;

    self.leap.t += dt;
    if (self.leap.t < 0.26) return null;

    const destination = self.leap.to;
    self.leap = null;
    self.x = destination;
    self.y = topOf(world, destination);
    self.vy = 0;
    self.ground = true;

    return destination;
  }

  // Gravity in whole cells, at most four cells a tick.
  function fall(world, dt) {
    if (self.dead || self.leap) return;

    self.vy = Math.min(self.vy + GRAVITY * dt, 14);

    let cells = 0;
    while (self.vy >= 1 && cells < 4) {
      cells += 1;
      self.vy -= 1;

      const below = self.y + 1 < ROWS ? world.at(self.x, self.y + 1) : BEDROCK;
      if (below !== BLANK) {
        if (self.vy >= FALL_LETHAL) perish('fell down the shaft');
        self.ground = true;
        self.vy = 0;
        continue;
      }

      self.y += 1;
      self.ground = false;

      if (self.y >= ROWS - 1) {
        perish('dropped off the cracked floor');
        return;
      }
    }
  }

  return {
    walker: self,
    topOf,

    // Stand on the hero's head, hands empty.
    relink(world) {
      self.x = hero;
      self.y = topOf(world, hero);
      self.vy = 0;
      self.carry = false;
      self.leap = null;
      self.dead = false;
      self.why = '';
      self.ground = true;
    },

    // Let go of whatever is held, without moving.
    clearHold() {
      self.carry = false;
    },

    // A block has settled on the walker's head.
    land(kind) {
      self.carry = true;
      return kind;
    },

    // The ground vanished from under the walker.
    release() {
      self.ground = false;
      self.carry = false;
    },

    step,
    leap,
    leapStep,
    fall,

    kill(reason) {
      perish(reason);
    },

    speed: WALK_SPEED,
    alive: () => !self.dead,
    standing: () => self.ground,
    held: () => self.carry,
    getX: () => self.x,
    getY: () => self.y,
    getCarry: () => self.carry,
    getFrom: () => self.from,

    hold() {
      self.carry = true;
    },

    // Put the walker on a column head without stepping there; spells teleport it this way.
    snap(world, x) {
      self.x = Math.max(0, Math.min(world.count - 1, x));
      self.y = topOf(world, self.x);
      self.vy = 0;
      self.leap = null;
      self.ground = true;
    },

    isDead: () => self.dead,
  };
}
