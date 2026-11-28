// The gate only takes a oneicle from a walker standing on the hero's own head, with empty hands and an
// empty book. Anything else, a block sitting in the doorway included, is refused.
import { MODE_RUN } from './modes.js';

// How many runes the book is holding; a book with any rune in it keeps the gate shut.
export function heldGlyphs(run) {
  return run.spells.list().length;
}

export function giveAtGate(run, note) {
  const w = run.walker;
  const playing = run.mode === MODE_RUN && !w.dead;
  if (!playing) return false;

  const standingOnHead = w.x === run.hero && w.y === run.goals.door();
  const handsFull = w.carry || heldGlyphs(run) > 0;
  if (!standingOnHead || handsFull) return false;

  const wasOpen = run.goals.gateOpen();
  const paid = run.goals.pay(w);

  // A pile over the doorway is worth saying out loud, but only once.
  if (!paid && run.goals.remaining > 0 && !wasOpen) {
    note('a block sits in the gate: lift it out');
  }

  return paid;
}
