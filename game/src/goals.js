// What the spire asks: one shard per column, carried home on foot. The gate stands open in the hero
// column under the ceiling, and one block under it closes it, so the hero column stays clean of blocks
// and every shard has a way home. The gate pays a shard, and only an empty-handed walker goes through.
import { BLANK, CEIL_ROW, COLS, ROWS } from './config.js';

export function createGoals(world, hero) {
  const gate = { open: true, door: world.topRow[hero] - 1, by: hero };
  let remaining = COLS;

  function refresh() {
    gate.open = world.at(gate.by, gate.door) === BLANK && world.skyAbove(gate.by, gate.door);
    return gate.open;
  }

  return {
    gate,

    get remaining() {
      return remaining;
    },

    total: COLS,

    gateOpen() {
      return refresh();
    },

    // The gate pays: the walker comes home by it with one shard and no block in hand.
    pay(walker) {
      const open = refresh();
      if (!open || walker.carry || remaining <= 0) return false;
      remaining -= 1;
      walker.clearHold();
      return true;
    },

    doorHint() {
      return gate.open ? '' : 'door shut: a block sits in the hero door';
    },

    open: () => gate.open,
    door: () => gate.door,
    hero: () => gate.by,
    bare: () => world.at(gate.by, gate.door) === BLANK,
    within: (y) => y > CEIL_ROW && y < ROWS,
    rows: ROWS,
  };
}
