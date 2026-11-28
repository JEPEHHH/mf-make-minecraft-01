// The goal: one oneicle from every pillar, brought back to the gate on the hero's own head. The gate
// cell is the air directly over that head; only air or a oneicle may occupy it. A walker arriving
// empty-handed hands over the oneicle of the column it just left (the hero's own column on the first
// visit), and a oneicle already recorded at that column pays nothing twice.
import { CEIL_ROW, COLS, ROWS, SHARD } from './config.js';

export function createGoals(world, hero) {
  const gate = { door: 0, by: hero };
  const home = new Array(COLS).fill(false);
  let remaining = COLS;
  // The hero's oneicle is removed from its sky stack at the start, so it is owed from the first visit.
  home[hero] = true;

  // The gate cell is the highest pair of blank cells under the hero's head block.
  function findDoor() {
    for (let y = world.groundRow[gate.by] - 1; y > CEIL_ROW; y--) {
      if (world.at(gate.by, y) === SHARD) continue;
      if (world.at(gate.by, y) === 0 && world.at(gate.by, y - 1) === 0) return y;
    }
    return world.groundRow[gate.by] - 1;
  }

  gate.door = findDoor();

  return {
    gate,

    get remaining() {
      return remaining;
    },

    total: COLS,

    // The gate stands open while its cell holds only air or a oneicle.
    gateOpen() {
      const kind = world.at(gate.by, gate.door);
      return kind === 0 || kind === SHARD;
    },

    // Hand over the oneicle the walker carried in. The column is the hero's while the hero's own
    // oneicle is still owed, otherwise the column the walker stepped out of.
    pay(walker) {
      const { x, y, carry } = walker;
      const open = this.gateOpen();
      const atGate = x === gate.by && y === gate.door && carry === false;
      const heroOwed = home[gate.by] === false;
      const column = heroOwed ? gate.by : walker.from;
      window.__pay = { open, here: atGate, left: remaining, heroOwed, column, cam: 'v5' };
      if (!open) return false;
      if (column === undefined || column < 0 || column >= COLS) return false;
      if (home[column] === true && heroOwed === false) return false;
      home[column] = true;
      remaining -= 1;
      walker.carry = false;
      return true;
    },

    paid: (column) => home[column] === true,

    // A staged take opens with most of the spire already won.
    skip(count) {
      remaining = Math.max(0, remaining - count);
    },

    door: () => gate.door,
    hero: () => gate.by,
    within: (y) => y > CEIL_ROW && y < ROWS,
    rows: ROWS,
  };
}
