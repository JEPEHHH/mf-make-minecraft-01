// The numbers on the stage: oneicles home, the day clock, the score at the top right, the runebook down
// the right side and the two lines of help along the bottom. Paper panels on dark card, so the HUD is
// part of the look and never a sticker.
import { HERO_COLOUR, VIEW_H, VIEW_W } from './config.js';
import { drawRunebook } from './runebook.js';

const FONT = '"Palatino Linotype", Palatino, Georgia, serif';
const INK = '#f0dcbc';
const DIM = '#8d7a5f';
const CARD = 'rgba(16, 11, 8, 0.72)';

function panel(ctx, x, y, w, h, accent) {
  ctx.fillStyle = CARD;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 6, y, 4, 3);
}

export function drawHud(ctx, run) {
  const w = run.walker;
  ctx.save();
  ctx.textAlign = 'left';

  // Oneicles home, the score and the day clock, top left.
  panel(ctx, 18, 16, 250, 108, '#d9ab63');
  ctx.fillStyle = DIM;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('oneicles home', 30, 38);
  ctx.fillStyle = INK;
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillText(`${run.goals.total - run.goals.remaining} / ${run.goals.total}`, 30, 68);
  for (let i = 0; i < run.goals.total; i++) {
    const done = i < run.goals.total - run.goals.remaining;
    ctx.fillStyle = done ? HERO_COLOUR : 'rgba(240, 220, 188, 0.2)';
    ctx.fillRect(30 + i * 21, 80, 14, 14);
  }
  const sun = Math.max(0, Math.min(1, run.grind / 31));
  ctx.fillStyle = '#2b1f16';
  ctx.fillRect(30, 104, 150, 9);
  ctx.fillStyle = sun > 0.4 ? '#e0a54f' : '#c0452f';
  ctx.fillRect(30, 104, 150 * sun, 9);
  ctx.fillStyle = DIM;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(sun > 0.4 ? 'daylight, heads grind at dusk' : 'dusk, two heads fall', 30, 129);

  // The score, top right, over the runebook.
  panel(ctx, VIEW_W - 196, 16, 174, 76, HERO_COLOUR);
  ctx.fillStyle = DIM;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('score', VIEW_W - 182, 38);
  ctx.fillStyle = INK;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(Math.max(0, run.runed * 3 - run.spent + Math.round(run.goals.remaining * 4))), VIEW_W - 182, 72);

  drawRunebook(ctx, run);

  // What is in hand and what the two clicks do, bottom left.
  panel(ctx, 18, VIEW_H - 76, 340, 56, w.carry ? HERO_COLOUR : '#a08a6a');
  ctx.fillStyle = w.carry ? HERO_COLOUR : INK;
  ctx.font = `15px ${FONT}`;
  ctx.fillText(w.carry ? 'a block in hand: dig under it or lay it again' : 'left click reads a glyph, SPACE forges a word', 32, VIEW_H - 47);
  ctx.fillStyle = DIM;
  ctx.fillText('A / D step, SPACE leaps a chasm, right click spirals', 32, VIEW_H - 28);
  ctx.restore();

  if (run.lineT > 0 && run.line) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, run.lineT * 2);
    ctx.fillStyle = CARD;
    ctx.fillRect(VIEW_W / 2 - 240, VIEW_H - 140, 480, 32);
    ctx.fillStyle = INK;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(run.line, VIEW_W / 2, VIEW_H - 118);
    ctx.restore();
  }
}
