// The HUD: the oneicle tally and the dusk clock down the left gutter, the run against the clock along the
// top, the score under the tally, the runebook down the right edge, and two help lines at the bottom.
// Every panel is dark parchment with a thin brass edge, so the readout feels carved into the spire.
import { DAY_SECONDS, DUSK_SECONDS, HERO_COLOUR, VIEW_H, VIEW_W } from './config.js';
import { drawRunebook } from './runebook.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const INK = '#f6e6c6';
const DIM = '#a7946f';
const CARD = 'rgba(10, 7, 6, 0.84)';
const BRASS = '#e0b56c';
const UNLIT = 'rgba(246, 230, 198, 0.22)';
const TROUGH = '#2b1f16';
const DAYLIGHT = '#e0a54f';
const DUSK = '#ff5c62';

// The left gutter and the top band the panels live in; the field itself stays clear.
const LEFT = 16;
const WIDTH = 192;
const RUNEBOOK_LEFT = VIEW_W - 230;

// Draw one string in the HUD face, left-aligned wherever it stands.
function write(ctx, value, x, y, size, colour, weight = '') {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
  ctx.fillText(value, x, y);
  ctx.restore();
}

// A dark plate with a brass edge and a small brass tab on its top edge.
function plate(ctx, x, y, width, height, accent) {
  ctx.fillStyle = CARD;
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);

  ctx.fillStyle = accent;
  ctx.fillRect(x + 6, y, 4, 4);
}

// A thin bar: a dark trough filled to `part` of its width.
function bar(ctx, x, y, width, height, fill, part) {
  ctx.fillStyle = TROUGH;
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width * Math.max(0, Math.min(1, part)), height);
}

// The tally: oneicles home, a lit square per pillar, and the bar toward the next dusk.
function oneicles(ctx, run) {
  plate(ctx, LEFT, 40, WIDTH, 132, BRASS);
  write(ctx, 'oneicles home', LEFT + 12, 62, 15, DIM);

  const home = run.goals.total - run.goals.remaining;
  write(ctx, `${home} / ${run.goals.total}`, LEFT + 12, 98, 34, INK, 'bold');

  // One square per pillar, filled from the left as the oneicles come home.
  for (let pillar = 0; pillar < run.goals.total; pillar++) {
    ctx.fillStyle = pillar < home ? HERO_COLOUR : UNLIT;
    ctx.fillRect(LEFT + 12 + (pillar % 5) * 24, 110 + Math.floor(pillar / 5) * 20, 18, 15);
  }

  const untilDusk = Math.max(0, Math.min(1, run.grind / (DUSK_SECONDS + DAY_SECONDS / 2)));
  bar(ctx, LEFT + 12, 154, WIDTH - 24, 8, untilDusk > 0.34 ? DAYLIGHT : DUSK, untilDusk);

  write(ctx, untilDusk > 0.34 ? 'dusk in' : 'dusk, two heads', LEFT + 12, 176, 14, DIM);
}

// The running score, under the tally.
function score(ctx, run) {
  plate(ctx, LEFT, 182, WIDTH, 78, HERO_COLOUR);
  write(ctx, 'score', LEFT + 12, 204, 15, DIM);

  const value = Math.max(0, run.runed * 3 - run.spent + Math.round(run.goals.remaining * 4));
  write(ctx, String(value), LEFT + 12, 244, 34, INK, 'bold');
}

// The run against the clock, along the top between the tally and the score.
function clock(ctx, run) {
  const left = 224;
  const width = RUNEBOOK_LEFT - left - 16;

  plate(ctx, left, 8, width, 34, DUSK);
  write(ctx, 'SPIRE III · THE SEALED ROUND', left + 12, 30, 14, BRASS);

  const minutes = Math.floor(run.time / 60);
  const seconds = String(Math.floor(run.time % 60)).padStart(2, '0');
  write(ctx, `time ${minutes}:${seconds}`, left + width - 92, 30, 14, INK);
}

// What the walker holds, and what each button does.
function controls(ctx, walker) {
  plate(ctx, 16, VIEW_H - 74, 392, 58, walker.carry ? HERO_COLOUR : DIM);

  const held = walker.carry ? HERO_COLOUR : INK;
  const state = walker.carry
    ? 'a block in hand: dig under it or lay it again'
    : 'left click reads a glyph, SPACE forges a word';

  write(ctx, state, 30, VIEW_H - 45, 16, held);
  write(ctx, 'right click spirals a head · A / D step · keep the gate bare', 30, VIEW_H - 25, 14, DIM);
}

// The latest event, in a strip above the help.
function latestEvent(ctx, run) {
  if (run.lineT <= 0 || !run.line) return;

  ctx.save();
  ctx.globalAlpha = Math.min(1, run.lineT * 2);
  ctx.textAlign = 'center';

  const width = 470;
  const left = 430 - width / 2;

  ctx.fillStyle = CARD;
  ctx.fillRect(left, VIEW_H - 128, width, 34);
  ctx.strokeStyle = DUSK;
  ctx.lineWidth = 1;
  ctx.strokeRect(left, VIEW_H - 128, width, 34);

  ctx.fillStyle = INK;
  ctx.font = `bold 16px ${FACE}`;
  ctx.fillText(run.line, 430, VIEW_H - 105);

  ctx.restore();
}

// The dusk's last bite, stated under the score so the two always read together.
function lastBite(ctx, run) {
  if (!run.bite) return;

  write(ctx, 'last bite', LEFT + 12, 284, 14, DIM);
  write(ctx, `pillar ${run.bite.x + 1}, its head`, LEFT + 12, 304, 15, DUSK, 'bold');
}

export function drawHud(ctx, run) {
  oneicles(ctx, run);
  score(ctx, run);
  lastBite(ctx, run);
  clock(ctx, run);
  drawRunebook(ctx, run);
  controls(ctx, run.walker);

  latestEvent(ctx, run);
}
