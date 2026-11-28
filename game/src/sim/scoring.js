// Score and storage. A won run scores glyphs read minus blocks spent, plus a flat finish bonus; the best
// score goes to local storage when it beats the old one, and a lost run only changes the mode.
import { BEST_KEY } from '../config.js';
import { MODE_LOST, MODE_WIN } from './modes.js';
import { sound } from '../audio.js';

const FINISH_BONUS = 40;
const GLYPH_VALUE = 3;

export function readBest(run) {
  try {
    const stored = window.localStorage.getItem(BEST_KEY) ?? '0';
    const parsed = Number.parseInt(stored, 10);
    run.best = parsed || 0;
  } catch {
    run.best = 0;
  }
}

// Keep a new best, if it really is one.
function rememberBest(run, note) {
  if (run.best !== 0 && run.score <= run.best) return;

  run.best = run.score;
  try {
    window.localStorage.setItem(BEST_KEY, String(run.score));
  } catch {
    note('score not kept, storage is off');
  }
}

export function closeRun(run, how, note) {
  // Losing pays nothing: the card simply replaces the field.
  if (how !== 'win') {
    run.mode = MODE_LOST;
    sound.fall();
    return;
  }

  run.mode = MODE_WIN;
  sound.win();
  run.score = Math.max(0, run.runed * GLYPH_VALUE - run.spent + FINISH_BONUS);
  rememberBest(run, note);
}
