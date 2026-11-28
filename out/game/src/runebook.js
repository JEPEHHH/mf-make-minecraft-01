// The runebook panel: the glyph column oldest first, the word the last four spell printed beside each
// entry, a strip of the head four pigments, and a slim life bar for the newest glyph.
import { GLYPH_PALETTE, RUNE_TIME, VIEW_W } from './config.js';
import { wordOf } from './spells.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const SHEET = 'rgba(16, 11, 8, 0.74)';
const FAINT = '#8d7a5f';
const INK = '#f0dcbc';
const GLOW = '#a98bd6';
const HEAD_MARK = '#f0c477';

// The panel box, and every row measured off its top edge.
const BOX = { x: VIEW_W - 218, y: 246, w: 196, h: 236 };
const LIST_TOP = BOX.y + 52;
const LIST_STEP = 18;
const STRIP_Y = BOX.y + 200;
const BAR_Y = BOX.y + 194;
const INNER = BOX.x + 12;

// Set the panel's face at one size, with an optional weight.
function face(ctx, size, weight = '') {
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
}

function heading(ctx) {
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;

  face(ctx, 13);
  ctx.fillText('runebook', INNER, BOX.y + 22);

  face(ctx, 11);
  ctx.fillText('four glyphs on the head, SPACE', INNER, BOX.y + 39);
}

// One column entry: a pigment chip cut with two ink bars, then the word it completes.
function entry(ctx, rune, rowY, isHead) {
  const { tint, ink } = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];

  ctx.fillStyle = tint;
  ctx.fillRect(INNER, rowY, 15, 13);

  ctx.fillStyle = ink;
  ctx.fillRect(INNER + 4, rowY + 4, 7, 2);
  ctx.fillRect(INNER + 4, rowY + 8, 7, 2);

  if (rune.word) {
    ctx.fillStyle = INK;
    face(ctx, 13, 'bold');
    ctx.fillText(`${rune.word.label} ${rune.word.cost}`, BOX.x + 34, rowY + 12);
  }

  if (isHead) {
    ctx.strokeStyle = HEAD_MARK;
    ctx.lineWidth = 2;
    ctx.strokeRect(INNER - 1, rowY - 1, 17, 15);
  }
}

// The head four as a row of pigments, with the word they would fire.
function headStrip(ctx, run, runes) {
  if (runes.length === 0) return;

  const headFour = runes.slice(-4);
  const spelled = headFour.length === 4 ? wordOf(headFour.map((rune) => rune.glyph)) : null;
  const shown = spelled ?? (runes.length >= 4 ? run.lastWord ?? null : null);

  headFour.forEach((rune, index) => {
    ctx.fillStyle = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length].tint;
    ctx.fillRect(INNER + index * 20, STRIP_Y, 17, 9);
  });

  ctx.fillStyle = shown ? INK : FAINT;
  face(ctx, 12);
  ctx.fillText(shown ? shown.label : 'no word on the head', INNER, BOX.y + 228);
}

// A slim bar showing how long the newest glyph has left.
function lifeBar(ctx, run, latest) {
  const life = latest ? Math.max(0, RUNE_TIME - (run.tick - latest.at) / 60) : 0;
  const span = BOX.w - 24;

  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(INNER, BAR_Y, span, 4);

  ctx.fillStyle = GLOW;
  ctx.fillRect(INNER, BAR_Y, span * (life / RUNE_TIME), 4);
}

export function drawRunebook(ctx, run) {
  ctx.fillStyle = SHEET;
  ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);

  ctx.strokeStyle = GLOW;
  ctx.lineWidth = 2;
  ctx.strokeRect(BOX.x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2);

  heading(ctx);

  const runes = run.spells.list();

  if (runes.length === 0) {
    ctx.fillStyle = FAINT;
    face(ctx, 13);
    ctx.fillText('empty, read a glyph', INNER, BOX.y + 66);
  }

  // Only the newest eight entries fit the panel.
  const first = Math.max(0, runes.length - 8);
  let rowY = LIST_TOP;

  for (let index = first; index < runes.length; index++) {
    entry(ctx, runes[index], rowY, index === runes.length - 1);
    rowY += LIST_STEP;
  }

  headStrip(ctx, run, runes);
  lifeBar(ctx, run, runes[runes.length - 1]);
}
