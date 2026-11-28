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

// Draw one string in the HUD face.
function label(ctx, value, x, y, size, colour, weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
  ctx.fillText(value, x, y);
}

// A dark plate, a brass edge, and a small brass tab on the top edge.
function panel(ctx, x, y, width, height, accent) {
  ctx.fillStyle = CARD;
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);

  ctx.fillStyle = accent;
  ctx.fillRect(x + 6, y, 4, 3);
}

// Oneicles home, one lit square per pillar, and the daylight bar.
function tally(ctx, run) {
  panel(ctx, 18, 16, 250, 108, BRASS);
  label(ctx, 'oneicles home', 30, 38, 13, DIM);

  const home = run.goals.total - run.goals.remaining;
  label(ctx, `${home} / ${run.goals.total}`, 30, 68, 28, INK, 'bold');

  for (let column = 0; column < run.goals.total; column++) {
    ctx.fillStyle = column < home ? HERO_COLOUR : UNLIT;
    ctx.fillRect(30 + column * 21, 80, 14, 14);
  }

  const sun = Math.max(0, Math.min(1, run.grind / 31));
  ctx.fillStyle = TROUGH;
  ctx.fillRect(30, 104, 150, 9);

  ctx.fillStyle = sun > 0.4 ? DAYLIGHT : DUSK;
  ctx.fillRect(30, 104, 150 * sun, 9);

  label(ctx, sun > 0.4 ? 'daylight, heads grind at dusk' : 'dusk, two heads fall', 30, 129, 12, DIM);
}

// The running score, at the top right.
function points(ctx, run) {
  panel(ctx, VIEW_W - 196, 16, 174, 76, HERO_COLOUR);
  label(ctx, 'score', VIEW_W - 182, 38, 13, DIM);

  const value = Math.max(0, run.runed * 3 - run.spent + Math.round(run.goals.remaining * 4));
  label(ctx, String(value), VIEW_W - 182, 72, 30, INK, 'bold');
}

// What the walker holds, and what each button does.
function help(ctx, walker) {
  panel(ctx, 18, VIEW_H - 76, 340, 56, walker.carry ? HERO_COLOUR : '#a08a6a');

  const held = walker.carry ? HERO_COLOUR : INK;
  const state = walker.carry
    ? 'a block in hand: dig under it or lay it again'
    : 'left click reads a glyph, SPACE forges a word';

  label(ctx, state, 32, VIEW_H - 47, 15, held);
  label(ctx, 'A / D step, SPACE leaps a chasm, right click spirals', 32, VIEW_H - 28, 15, DIM);
}

// The latest event, in a strip above the help.
function eventLine(ctx, run) {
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

  tally(ctx, run);
  points(ctx, run);
  drawRunebook(ctx, run);
  help(ctx, run.walker);

  ctx.restore();

  eventLine(ctx, run);
}
