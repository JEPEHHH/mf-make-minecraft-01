// The runebook panel: the glyph column oldest first, the word the last four spell printed beside each
// entry, a strip of the head four pigments, and a slim life bar for the newest glyph.
import { GLYPH_PALETTE, RUNE_TIME, VIEW_W } from './config.js';
import { wordOf } from './spells.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const SHEET = 'rgba(10, 7, 6, 0.84)';
const FAINT = '#a7946f';
const INK = '#f6e6c6';
const GLOW = '#b79be0';
const HEAD_MARK = '#f6c477';

// The panel box, and every row measured off its top edge.
const BOX = { x: VIEW_W - 220, y: 52, w: 204, h: 288 };
const LIST_TOP = BOX.y + 70;
const LIST_STEP = 27;
const INNER = BOX.x + 14;

// Set the panel's face at one size, with an optional weight.
function face(ctx, size, weight = '') {
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
}

function heading(ctx) {
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;

  face(ctx, 16);
  ctx.fillText('runebook', INNER, BOX.y + 28);

  face(ctx, 13);
  ctx.fillText('four glyphs make a word', INNER, BOX.y + 48);
}

// One column entry: a pigment chip cut with two ink bars, then the word it completes.
function entry(ctx, rune, rowY, isHead) {
  const { tint, ink } = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];

  ctx.fillStyle = tint;
  ctx.fillRect(INNER, rowY, 20, 18);

  ctx.fillStyle = ink;
  ctx.fillRect(INNER + 5, rowY + 5, 10, 3);
  ctx.fillRect(INNER + 5, rowY + 11, 10, 3);

  if (rune.word) {
    ctx.fillStyle = INK;
    face(ctx, 16, 'bold');
    ctx.fillText(`${rune.word.label} ${rune.word.cost}`, INNER + 28, rowY + 15);
  }

  if (isHead) {
    ctx.strokeStyle = HEAD_MARK;
    ctx.lineWidth = 2;
    ctx.strokeRect(INNER - 2, rowY - 2, 24, 22);
  }
}

// The head four as a row of pigments, with the word they would fire.
function headStrip(ctx, run, runes) {
  const stripY = BOX.y + BOX.h - 54;

  if (runes.length === 0) {
    ctx.fillStyle = FAINT;
    face(ctx, 15);
    ctx.fillText('empty, read a glyph', INNER, LIST_TOP + 15);
    return;
  }

  const headFour = runes.slice(-4);
  const spelled = headFour.length === 4 ? wordOf(headFour.map((rune) => rune.glyph)) : null;
  const shown = spelled ?? (runes.length >= 4 ? run.lastWord ?? null : null);

  headFour.forEach((rune, index) => {
    ctx.fillStyle = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length].tint;
    ctx.fillRect(INNER + index * 26, stripY, 22, 12);
  });

  ctx.fillStyle = shown ? INK : FAINT;
  face(ctx, 16, shown ? 'bold' : '');
  ctx.fillText(shown ? shown.label.toUpperCase() : 'no word on the head', INNER, stripY + 34);
}

// A slim bar showing how long the newest glyph has left.
function lifeBar(ctx, run, latest) {
  const life = latest ? Math.max(0, RUNE_TIME - (run.tick - latest.at) / 60) : 0;
  const span = BOX.w - 28;

  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(INNER, BOX.y + BOX.h - 70, span, 5);

  ctx.fillStyle = GLOW;
  ctx.fillRect(INNER, BOX.y + BOX.h - 70, span * (life / RUNE_TIME), 5);
}

export function drawRunebook(ctx, run) {
  ctx.fillStyle = SHEET;
  ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);

  ctx.strokeStyle = GLOW;
  ctx.lineWidth = 2;
  ctx.strokeRect(BOX.x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2);

  ctx.fillStyle = GLOW;
  ctx.fillRect(BOX.x + 8, BOX.y, 5, 4);

  heading(ctx);

  const runes = run.spells.list();

  // Only the newest seven entries fit the panel.
  const first = Math.max(0, runes.length - 7);
  let rowY = LIST_TOP;

  for (let index = first; index < runes.length; index++) {
    entry(ctx, runes[index], rowY, index === runes.length - 1);
    rowY += LIST_STEP;
  }

  lifeBar(ctx, run, runes[runes.length - 1]);
  headStrip(ctx, run, runes);
}
