// The HUD: the oneicle tally and the day clock on the left, the score on the right, the runebook down the
// right edge, and two lines of help at the foot. Every panel is dark parchment with a thin brass edge, so
// the readout reads as carved into the spire rather than laid over it.
import { HERO_COLOUR, VIEW_H, VIEW_W } from './config.js';
import { drawRunebook } from './runebook.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const PARCHMENT = 'rgba(16, 11, 8, 0.72)';
const INK = '#f0dcbc';
const BRASS_DIM = '#8d7a5f';
const BRASS = '#d9ab63';
const NO_LIGHT = 'rgba(240, 220, 188, 0.2)';
const TRACK = '#2b1f16';
const SUN = '#e0a54f';
const DUSK = '#c0452f';

// Print one string: colour, font weight, size, face.
function print(ctx, string, x, y, size, colour, weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
  ctx.fillText(string, x, y);
}

// A dark box, a brass outline one pixel in, and a three-pixel brass tab on its top edge.
function box(ctx, x, y, w, h, edge) {
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = edge;
  ctx.fillRect(x + 6, y, 4, 3);
}

function oneicleBox(ctx, run) {
  box(ctx, 18, 16, 250, 108, BRASS);
  print(ctx, 'oneicles home', 30, 38, 13, BRASS_DIM);

  const home = run.goals.total - run.goals.remaining;
  print(ctx, `${home} / ${run.goals.total}`, 30, 68, 28, INK, 'bold');

  for (let pillar = 0; pillar < run.goals.total; pillar++) {
    ctx.fillStyle = pillar < home ? HERO_COLOUR : NO_LIGHT;
    ctx.fillRect(30 + pillar * 21, 80, 14, 14);
  }

  const day = Math.max(0, Math.min(1, run.grind / 31));
  ctx.fillStyle = TRACK;
  ctx.fillRect(30, 104, 150, 9);
  ctx.fillStyle = day > 0.4 ? SUN : DUSK;
  ctx.fillRect(30, 104, 150 * day, 9);
  print(ctx, day > 0.4 ? 'daylight, heads grind at dusk' : 'dusk, two heads fall', 30, 129, 12, BRASS_DIM);
}

function scoreBox(ctx, run) {
  const x = VIEW_W - 196;
  box(ctx, x, 16, 174, 76, HERO_COLOUR);
  print(ctx, 'score', x + 14, 38, 13, BRASS_DIM);

  const points = run.runed * 3 - run.spent + Math.round(run.goals.remaining * 4);
  print(ctx, String(Math.max(0, points)), x + 14, 72, 30, INK, 'bold');
}

// What the walker holds now, and what each control does.
function helpBox(ctx, walker) {
  const edge = walker.carry ? HERO_COLOUR : '#a08a6a';
  box(ctx, 18, VIEW_H - 76, 340, 56, edge);
  print(
    ctx,
    walker.carry ? 'a block in hand: dig under it or lay it again' : 'left click reads a glyph, SPACE forges a word',
    32,
    VIEW_H - 47,
    15,
    walker.carry ? HERO_COLOUR : INK,
  );
  print(ctx, 'A / D step, SPACE leaps a chasm, right click spirals', 32, VIEW_H - 28, 15, BRASS_DIM);
}

// The latest event, in a strip above the help.
function narration(ctx, run) {
  if (run.lineT <= 0 || !run.line) return;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.globalAlpha = Math.min(1, run.lineT * 2);

  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(VIEW_W / 2 - 240, VIEW_H - 140, 480, 32);
  ctx.fillStyle = INK;
  ctx.font = `bold 16px ${FACE}`;
  ctx.fillText(run.line, VIEW_W / 2, VIEW_H - 118);

  ctx.restore();
}

export function drawHud(ctx, run) {
  ctx.save();
  ctx.textAlign = 'left';

  oneicleBox(ctx, run);
  scoreBox(ctx, run);
  drawRunebook(ctx, run);
  helpBox(ctx, run.walker);

  ctx.restore();

  narration(ctx, run);
}
