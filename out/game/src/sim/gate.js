// The gate accepts a oneicle only from a walker standing on the hero's own head, hands empty and book
// empty. Anything else, including a block parked in the doorway, is turned away.
import { MODE_RUN } from './modes.js';

export function heldGlyphs(run) {
  return run.spells.list().length;
}

export function giveAtGate(run, note) {
  const w = run.walker;

  if (run.mode !== MODE_RUN) return false;
  if (w.dead) return false;
  if (w.x !== run.hero) return false;
  if (w.y !== run.goals.door()) return false;
  if (w.carry) return false;
  if (heldGlyphs(run) > 0) return false;

  const wasOpen = run.goals.gateOpen();
  const paid = run.goals.pay(w);

  if (!paid && run.goals.remaining > 0 && !wasOpen) {
    note('a block sits in the gate: lift it out');
  }
  return paid;
}
