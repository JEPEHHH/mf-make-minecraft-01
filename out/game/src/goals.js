// The goal is ten oneicles home at the gate. The gate cell is the air directly above the hero's head,
// and only air or a oneicle can sit there; the walker must arrive empty-handed. A walker that arrives
// pays for the column it just left (or for the hero's own column on the first visit), and a column
// already paid never pays twice.
import { CEIL_ROW, COLS, ROWS, SHARD } from './config.js';

export function createGoals(world, hero) {
  const gate = { door: 0, by: hero };
  const home = new Array(COLS).fill(false);
  let remaining = COLS;
  // The hero's oneicle starts in the walker's hands, so its column counts as paid from the start.
  home[hero] = true;

  // The highest pair of open cells under the ceiling in the hero's column, skipping oneicles.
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

    // Open means the gate cell holds nothing but air or a oneicle.
    gateOpen() {
      const kind = world.at(gate.by, gate.door);
      return kind === 0 || kind === SHARD;
    },

    // Accept the oneicle a walker carried in, if the gate is open and this column still owes one.
    pay(walker) {
      const { x, y, carry } = walker;
      const open = this.gateOpen();
      const atGate = x === gate.by && y === gate.door && carry === false;
      const heroOwed = home[gate.by] === false;
      const column = heroOwed ? gate.by : walker.from;
      // Kept for debugging the gate from the console.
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

    // A screenshot take opens with most of the spire already won.
    skip(count) {
      remaining = Math.max(0, remaining - count);
    },

    door: () => gate.door,
    hero: () => gate.by,
    within: (y) => y > CEIL_ROW && y < ROWS,
    rows: ROWS,
  };
}
