// The HUD: the oneicle tally and day clock on the left, the score on the right, the runebook down the
// right edge, and two help lines at the bottom. Every panel is dark parchment with a thin brass edge, so
// the readout feels carved into the spire rather than laid over it.
import { HERO_COLOUR, VIEW_H, VIEW_W } from './config.js';
import { drawRunebook } from './runebook.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const INK = '#f0dcbc';
const DIM = '#8d7a5f';
const CARD = 'rgba(16, 11, 8, 0.72)';
const BRASS = '#d9ab63';
const UNLIT = 'rgba(240, 220, 188, 0.2)';
const TROUGH = '#2b1f16';
const DAYLIGHT = '#e0a54f';
const DUSK = '#c0452f';

// Draw one string in the HUD face, left-aligned wherever it stands.
function write(ctx, value, x, y, size, colour, weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
  ctx.fillText(value, x, y);
}

// A dark plate with a brass edge and a small brass tab on its top edge.
function plate(ctx, x, y, width, height, accent) {
  ctx.fillStyle = CARD;
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);

  ctx.fillStyle = accent;
  ctx.fillRect(x + 6, y, 4, 3);
}

// The tally panel: oneicles home, a lit square per pillar, and the daylight bar.
function oneicles(ctx, run) {
  plate(ctx, 18, 16, 250, 108, BRASS);
  write(ctx, 'oneicles home', 30, 38, 13, DIM);

  const home = run.goals.total - run.goals.remaining;
  write(ctx, `${home} / ${run.goals.total}`, 30, 68, 28, INK, 'bold');

  // One square per pillar, filled from the left as the oneicles come home.
  for (let pillar = 0; pillar < run.goals.total; pillar++) {
    ctx.fillStyle = pillar < home ? HERO_COLOUR : UNLIT;
    ctx.fillRect(30 + pillar * 21, 80, 14, 14);
  }

  const sun = Math.max(0, Math.min(1, run.grind / 31));
  ctx.fillStyle = TROUGH;
  ctx.fillRect(30, 104, 150, 9);

  ctx.fillStyle = sun > 0.4 ? DAYLIGHT : DUSK;
  ctx.fillRect(30, 104, 150 * sun, 9);

  const mood = sun > 0.4 ? 'daylight, heads grind at dusk' : 'dusk, two heads fall';
  write(ctx, mood, 30, 129, 12, DIM);
}

// The running score, at the top right.
function score(ctx, run) {
  const left = VIEW_W - 196;
  plate(ctx, left, 16, 174, 76, HERO_COLOUR);
  write(ctx, 'score', VIEW_W - 182, 38, 13, DIM);

  const value = Math.max(0, run.runed * 3 - run.spent + Math.round(run.goals.remaining * 4));
  write(ctx, String(value), VIEW_W - 182, 72, 30, INK, 'bold');
}

// What the walker holds, and what each button does.
function controls(ctx, walker) {
  plate(ctx, 18, VIEW_H - 76, 340, 56, walker.carry ? HERO_COLOUR : '#a08a6a');

  const held = walker.carry ? HERO_COLOUR : INK;
  const state = walker.carry
    ? 'a block in hand: dig under it or lay it again'
    : 'left click reads a glyph, SPACE forges a word';

  write(ctx, state, 32, VIEW_H - 47, 15, held);
  write(ctx, 'A / D step, SPACE leaps a chasm, right click spirals', 32, VIEW_H - 28, 15, DIM);
}

// The latest event, in a strip above the help.
function latestEvent(ctx, run) {
  if (run.lineT <= 0 || !run.line) return;

  ctx.save();
  ctx.globalAlpha = Math.min(1, run.lineT * 2);
  ctx.textAlign = 'center';

  ctx.fillStyle = CARD;
  ctx.fillRect(VIEW_W / 2 - 240, VIEW_H - 140, 480, 32);

  ctx.fillStyle = INK;
  ctx.font = `bold 16px ${FACE}`;
  ctx.fillText(run.line, VIEW_W / 2, VIEW_H - 118);

  ctx.restore();
}

export function drawHud(ctx, run) {
  ctx.save();
  ctx.textAlign = 'left';

  oneicles(ctx, run);
  score(ctx, run);
  drawRunebook(ctx, run);
  controls(ctx, run.walker);

  ctx.restore();

  latestEvent(ctx, run);
}
