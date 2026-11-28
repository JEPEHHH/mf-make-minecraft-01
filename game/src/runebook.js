// The runebook panel: the glyph column oldest first, the word the last four spell printed beside each
// entry, a strip of the head four pigments, and a slim life bar for the newest glyph.
import { GLYPH_PALETTE, RUNE_TIME, VIEW_W } from './config.js';
import { wordOf } from './spells.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const CARD = 'rgba(16, 11, 8, 0.74)';
const MUTED = '#8d7a5f';
const INK = '#f0dcbc';

// The panel box and the lines inside it, measured once.
const BOX = { x: VIEW_W - 218, y: 246, w: 196, h: 236 };
const ROW_TOP = BOX.y + 52;
const ROW_STEP = 18;
const HEAD_STRIP_Y = BOX.y + 200;
const LIFE_BAR_Y = BOX.y + 194;

function heading(ctx) {
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `13px ${FACE}`;
  ctx.fillText('runebook', BOX.x + 12, BOX.y + 22);
  ctx.font = `11px ${FACE}`;
  ctx.fillText('four glyphs on the head, SPACE', BOX.x + 12, BOX.y + 39);
}

// One column entry: a pigment chip cut with two ink bars, then the word it completes.
function entry(ctx, rune, rowY, isHead) {
  const palette = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];

  ctx.fillStyle = palette.tint;
  ctx.fillRect(BOX.x + 12, rowY, 15, 13);
  ctx.fillStyle = palette.ink;
  ctx.fillRect(BOX.x + 16, rowY + 4, 7, 2);
  ctx.fillRect(BOX.x + 16, rowY + 8, 7, 2);

  if (rune.word) {
    ctx.fillStyle = INK;
    ctx.font = `bold 13px ${FACE}`;
    ctx.fillText(`${rune.word.label} ${rune.word.cost}`, BOX.x + 34, rowY + 12);
  }

  if (isHead) {
    ctx.strokeStyle = '#f0c477';
    ctx.lineWidth = 2;
    ctx.strokeRect(BOX.x + 11, rowY - 1, 17, 15);
  }
}

// The head four as a row of pigments, with the word they would fire.
function headStrip(ctx, run, runes) {
  if (runes.length === 0) return;

  const head = runes.slice(-4);
  const spelled = head.length === 4 ? wordOf(head.map((rune) => rune.glyph)) : null;
  const shown = spelled ?? (runes.length >= 4 ? run.lastWord ?? null : null);

  head.forEach((rune, index) => {
    ctx.fillStyle = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length].tint;
    ctx.fillRect(BOX.x + 12 + index * 20, HEAD_STRIP_Y, 17, 9);
  });

  ctx.fillStyle = shown ? INK : MUTED;
  ctx.font = `12px ${FACE}`;
  ctx.fillText(shown ? shown.label : 'no word on the head', BOX.x + 12, BOX.y + 228);
}

function lifeBar(ctx, run, latest) {
  const life = latest ? Math.max(0, RUNE_TIME - (run.tick - latest.at) / 60) : 0;
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(BOX.x + 12, LIFE_BAR_Y, BOX.w - 24, 4);
  ctx.fillStyle = '#a98bd6';
  ctx.fillRect(BOX.x + 12, LIFE_BAR_Y, (BOX.w - 24) * (life / RUNE_TIME), 4);
}

export function drawRunebook(ctx, run) {
  ctx.fillStyle = CARD;
  ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  ctx.strokeStyle = '#a98bd6';
  ctx.lineWidth = 2;
  ctx.strokeRect(BOX.x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2);

  heading(ctx);

  const runes = run.spells.list();
  if (runes.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.font = `13px ${FACE}`;
    ctx.fillText('empty, read a glyph', BOX.x + 12, BOX.y + 66);
  }

  // Only the newest eight entries fit the panel.
  const first = Math.max(0, runes.length - 8);
  for (let index = first; index < runes.length; index++) {
    entry(ctx, runes[index], ROW_TOP + (index - first) * ROW_STEP, index === runes.length - 1);
  }

  headStrip(ctx, run, runes);
  lifeBar(ctx, run, runes[runes.length - 1]);
}
