// Score and storage. A won run scores glyphs read minus blocks spent, plus a flat finish bonus. A new best
// is written to local storage; a lost run only changes the mode.
import { BEST_KEY } from '../config.js';
import { MODE_LOST, MODE_WIN } from './modes.js';
import { sound } from '../audio.js';

export function readBest(run) {
  try {
    const stored = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10);
    run.best = stored || 0;
  } catch {
    run.best = 0;
  }
}

// A lost run ends quietly; a won run pays out and may set a new best.
export function closeRun(run, how, note) {
  if (how !== 'win') {
    run.mode = MODE_LOST;
    sound.fall();
    return;
  }

  run.mode = MODE_WIN;
  sound.win();
  run.score = Math.max(0, run.runed * 3 - run.spent + 40);

  const better = run.best === 0 || run.score > run.best;
  if (!better) return;

  run.best = run.score;
  try {
    window.localStorage.setItem(BEST_KEY, String(run.score));
  } catch {
    note('score not kept, storage is off');
  }
}
