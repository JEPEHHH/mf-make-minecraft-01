// Score and storage. A won run scores glyphs read minus blocks spent, plus a flat finish bonus; the best
// goes to local storage when it beats the old one, and a lost run only changes the mode.
import { BEST_KEY } from '../config.js';
import { MODE_LOST, MODE_WIN } from './modes.js';
import { sound } from '../audio.js';

export function readBest(run) {
  try {
    const raw = window.localStorage.getItem(BEST_KEY) ?? '0';
    run.best = Number.parseInt(raw, 10) || 0;
  } catch {
    run.best = 0;
  }
}

export function closeRun(run, how, note) {
  // Losing has no payout: the card simply replaces the field.
  if (how !== 'win') {
    run.mode = MODE_LOST;
    sound.fall();
    return;
  }

  run.mode = MODE_WIN;
  sound.win();
  run.score = Math.max(0, run.runed * 3 - run.spent + 40);

  const beaten = run.best === 0 || run.score > run.best;
  if (!beaten) return;

  run.best = run.score;
  try {
    window.localStorage.setItem(BEST_KEY, String(run.score));
  } catch {
    note('score not kept, storage is off');
  }
}
