// What the spire asks: one oneicle per pillar, dug and carried home to the gate, which stands at the
// ceiling over the hero pillar. The gate's cell is the cell a walker standing on the hero head is inside,
// and the gate pays for a body, not for one on the ground: a oneicle laid down there still leaves a gate
// worth coming back to. What a column keeps is its top block, so every pillar may be dug ten deep and
// still stand.
import { CEIL_ROW, COLS, ROWS, SHARD } from './config.js';


export function createGoals(world, hero) {
  const gate = { door: 0, by: hero };
  let remaining = COLS;

  function doorRow() {
    // The gate's cell is the last blank under the hero's own head: the cell a walker standing on the head
    // is inside, so it can never sit on a block.
    for (let y = world.groundRow[gate.by] - 1; y > CEIL_ROW; y--) {
      if (world.at(gate.by, y) === 0) return y;
    }
    return world.groundRow[gate.by] - 1;
  }

  gate.door = doorRow();

  return {
    gate,

    get remaining() {
      return remaining;
    },

    total: COLS,

    // Open while the gate cell holds a oneicle or nothing at all.
    gateOpen() {
      const kind = world.at(gate.by, gate.door);
      return kind === 0 || kind === SHARD;
    },

    // The gate pays from its own cell and only empty-handed.
    pay(walker) {
      if (!this.gateOpen() || walker.carry || remaining <= 0) return false;
      if (walker.x !== gate.by || walker.y !== gate.door) return false;
      remaining -= 1;
      walker.carry = false;
      return true;
    },

    // A staged shot opens with the spire already half won.
    skip(count) {
      remaining = Math.max(0, remaining - count);
    },

    // A run starts with the hero's own oneicle already home: floor the gate cell so the pillar above the
    // walker stays cut back and never seals it again with fresh grass.
    settleGate() {
      if (world.at(gate.by, gate.door) === 0) world.set(gate.by, gate.door, world.footKinds[gate.by]);
    },

    door: () => gate.door,
    hero: () => gate.by,
    within: (y) => y > CEIL_ROW && y < ROWS,
    rows: ROWS,
  };
}