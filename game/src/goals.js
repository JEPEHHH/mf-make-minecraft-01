// The goal is ten oneicles home at the gate. The gate cell is the air directly above the hero's head,
// and it may only hold air or a oneicle. A walker arrives empty-handed and pays for the column it just
// left (or for the hero's own column on the first visit); a column already paid never pays twice.
import { CEIL_ROW, COLS, ROWS, SHARD } from './config.js';

export function createGoals(world, hero) {
  const gate = { door: 0, by: hero };
  const paidColumns = new Array(COLS).fill(false);
  let remaining = COLS;

  // The hero's oneicle starts in the walker's hands, so that column counts as paid from the start.
  paidColumns[hero] = true;

  // The highest pair of open cells under the ceiling in the hero's column, skipping oneicles.
  function findDoor() {
    for (let y = world.groundRow[gate.by] - 1; y > CEIL_ROW; y--) {
      if (world.at(gate.by, y) === SHARD) continue;
      if (world.at(gate.by, y) === 0 && world.at(gate.by, y - 1) === 0) return y;
    }
    return world.groundRow[gate.by] - 1;
  }

  gate.door = findDoor();

  function gateOpen() {
    const kind = world.at(gate.by, gate.door);
    return kind === 0 || kind === SHARD;
  }

  return {
    gate,

    get remaining() {
      return remaining;
    },

    total: COLS,

    gateOpen,

    // Accept the oneicle a walker carried in, when the door is clear and this column still owes one.
    pay(walker) {
      const { x, y, carry } = walker;
      const open = gateOpen();
      const atGate = x === gate.by && y === gate.door && carry === false;
      const heroOwed = paidColumns[gate.by] === false;
      const column = heroOwed ? gate.by : walker.from;

      // Kept for poking at the gate from the console.
      window.__pay = { open, here: atGate, left: remaining, heroOwed, column, cam: 'v5' };

      if (!open) return false;
      if (column === undefined || column < 0 || column >= COLS) return false;
      if (paidColumns[column] === true && heroOwed === false) return false;

      paidColumns[column] = true;
      remaining -= 1;
      walker.carry = false;
      return true;
    },

    paid: (column) => paidColumns[column] === true,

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
