// The gate only takes a oneicle from a walker standing on the hero's own head, with empty hands and an
// empty book. Anything else, a block sitting in the doorway included, is refused.
import { MODE_RUN } from './modes.js';

export function heldGlyphs(run) {
  return run.spells.list().length;
}

export function giveAtGate(run, note) {
  if (run.mode !== MODE_RUN || run.walker.dead) return false;

  const w = run.walker;
  const onHead = w.x === run.hero && w.y === run.goals.door();
  if (!onHead || w.carry || heldGlyphs(run) > 0) return false;

  const openBefore = run.goals.gateOpen();
  const paid = run.goals.pay(w);

  if (!paid && run.goals.remaining > 0 && !openBefore) {
    note('a block sits in the gate: lift it out');
  }

  return paid;
}
