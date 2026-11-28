// The HUD: oneicles home and the day clock on the left, the score at the right, the runebook down the
// right edge, and two help lines at the bottom. Every panel is dark parchment with a thin brass edge, so
// the readout reads as carved into the spire rather than laid over it.
import { HERO_COLOUR, VIEW_H, VIEW_W } from './config.js';
import { drawRunebook } from './runebook.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const INK = '#f0dcbc';
const DIM = '#8d7a5f';
const CARD = 'rgba(16, 11, 8, 0.72)';

// A dark plate, a brass edge, and a small brass tab at the top left.
function plate(ctx, x, y, width, height, accent) {
  ctx.fillStyle = CARD;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 6, y, 4, 3);
}

function text(ctx, value, x, y, size, colour, weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
  ctx.fillText(value, x, y);
}

// Oneicles home, one lit square per pillar, and the daylight bar.
function drawTally(ctx, run) {
  plate(ctx, 18, 16, 250, 108, '#d9ab63');
  text(ctx, 'oneicles home', 30, 38, 13, DIM);
  text(ctx, `${run.goals.total - run.goals.remaining} / ${run.goals.total}`, 30, 68, 28, INK, 'bold');

  for (let column = 0; column < run.goals.total; column++) {
    const done = column < run.goals.total - run.goals.remaining;
    ctx.fillStyle = done ? HERO_COLOUR : 'rgba(240, 220, 188, 0.2)';
    ctx.fillRect(30 + column * 21, 80, 14, 14);
  }

  const sun = Math.max(0, Math.min(1, run.grind / 31));
  ctx.fillStyle = '#2b1f16';
  ctx.fillRect(30, 104, 150, 9);
  ctx.fillStyle = sun > 0.4 ? '#e0a54f' : '#c0452f';
  ctx.fillRect(30, 104, 150 * sun, 9);
  text(ctx, sun > 0.4 ? 'daylight, heads grind at dusk' : 'dusk, two heads fall', 30, 129, 12, DIM);
}

function drawScore(ctx, run) {
  plate(ctx, VIEW_W - 196, 16, 174, 76, HERO_COLOUR);
  text(ctx, 'score', VIEW_W - 182, 38, 13, DIM);
  const value = Math.max(0, run.runed * 3 - run.spent + Math.round(run.goals.remaining * 4));
  text(ctx, String(value), VIEW_W - 182, 72, 30, INK, 'bold');
}

// What the walker holds, and what each button does.
function drawHelp(ctx, walker) {
  plate(ctx, 18, VIEW_H - 76, 340, 56, walker.carry ? HERO_COLOUR : '#a08a6a');
  text(
    ctx,
    walker.carry ? 'a block in hand: dig under it or lay it again' : 'left click reads a glyph, SPACE forges a word',
    32,
    VIEW_H - 47,
    15,
    walker.carry ? HERO_COLOUR : INK,
  );
  text(ctx, 'A / D step, SPACE leaps a chasm, right click spirals', 32, VIEW_H - 28, 15, DIM);
}

// The latest event, in a strip above the help.
function drawLine(ctx, run) {
  if (run.lineT <= 0 || !run.line) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.globalAlpha = Math.min(1, run.lineT * 2);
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

  drawTally(ctx, run);
  drawScore(ctx, run);
  drawRunebook(ctx, run);
  drawHelp(ctx, run.walker);

  ctx.restore();

  drawLine(ctx, run);
}
