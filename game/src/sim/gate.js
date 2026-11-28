// The gate only takes a oneicle from a walker standing on the hero's own head, with empty hands and an
// empty book. Everything else, including a block sitting in the doorway, is refused.
import { MODE_RUN } from './modes.js';

export function heldGlyphs(run) {
  return run.spells.list().length;
}

export function giveAtGate(run, note) {
  if (run.mode !== MODE_RUN || run.walker.dead) return false;
  if (run.walker.x !== run.hero || run.walker.y !== run.goals.door()) return false;
  if (run.walker.carry || heldGlyphs(run) > 0) return false;

  const open = run.goals.gateOpen();
  const paid = run.goals.pay(run.walker);
  if (!paid && run.goals.remaining > 0 && !open) note('a block sits in the gate: lift it out');
  return paid;
}
