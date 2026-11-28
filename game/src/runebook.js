// The runebook panel: the glyph column oldest first, the word its last four spell printed beside each
// entry, a strip of the head four pigments, and a slim life bar for the newest glyph.
import { GLYPH_PALETTE, RUNE_TIME, VIEW_W } from './config.js';
import { wordOf } from './spells.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const CARD = 'rgba(16, 11, 8, 0.74)';
const MUTED = '#8d7a5f';
const INK = '#f0dcbc';

const PANEL_X = VIEW_W - 218;
const PANEL_Y = 246;
const PANEL_W = 196;

function heading(ctx) {
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `13px ${FACE}`;
  ctx.fillText('runebook', PANEL_X + 12, PANEL_Y + 22);
  ctx.font = `11px ${FACE}`;
  ctx.fillText('four glyphs on the head, SPACE', PANEL_X + 12, PANEL_Y + 39);
}

// One column entry: a pigment chip with two ink bars, then the word it completes.
function entry(ctx, rune, rowY, isHead) {
  const palette = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];

  ctx.fillStyle = palette.tint;
  ctx.fillRect(PANEL_X + 12, rowY, 15, 13);
  ctx.fillStyle = palette.ink;
  ctx.fillRect(PANEL_X + 16, rowY + 4, 7, 2);
  ctx.fillRect(PANEL_X + 16, rowY + 8, 7, 2);

  if (rune.word) {
    ctx.fillStyle = INK;
    ctx.font = `bold 13px ${FACE}`;
    ctx.fillText(`${rune.word.label} ${rune.word.cost}`, PANEL_X + 34, rowY + 12);
  }

  if (isHead) {
    ctx.strokeStyle = '#f0c477';
    ctx.lineWidth = 2;
    ctx.strokeRect(PANEL_X + 11, rowY - 1, 17, 15);
  }
}

// The head four as a row of pigments, with the word they would fire.
function headStrip(ctx, run, runes) {
  if (runes.length === 0) return;
  const head = runes.slice(-4);
  const word = head.length === 4 ? wordOf(head.map((rune) => rune.glyph)) : null;
  const shown = word ?? (runes.length >= 4 ? run.lastWord ?? null : null);

  head.forEach((rune, index) => {
    ctx.fillStyle = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length].tint;
    ctx.fillRect(PANEL_X + 12 + index * 20, PANEL_Y + 200, 17, 9);
  });

  ctx.fillStyle = shown ? INK : MUTED;
  ctx.font = `12px ${FACE}`;
  ctx.fillText(shown ? shown.label : 'no word on the head', PANEL_X + 12, PANEL_Y + 228);
}

function lifeBar(ctx, run, latest) {
  const life = latest ? Math.max(0, RUNE_TIME - (run.tick - latest.at) / 60) : 0;
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(PANEL_X + 12, PANEL_Y + 194, PANEL_W - 24, 4);
  ctx.fillStyle = '#a98bd6';
  ctx.fillRect(PANEL_X + 12, PANEL_Y + 194, (PANEL_W - 24) * (life / RUNE_TIME), 4);
}

export function drawRunebook(ctx, run) {
  ctx.fillStyle = CARD;
  ctx.fillRect(PANEL_X, PANEL_Y, PANEL_W, 236);
  ctx.strokeStyle = '#a98bd6';
  ctx.lineWidth = 2;
  ctx.strokeRect(PANEL_X + 1, PANEL_Y + 1, PANEL_W - 2, 234);

  heading(ctx);

  const runes = run.spells.list();
  if (runes.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.font = `13px ${FACE}`;
    ctx.fillText('empty, read a glyph', PANEL_X + 12, PANEL_Y + 66);
  }

  const first = Math.max(0, runes.length - 8);
  for (let index = first; index < runes.length; index++) {
    entry(ctx, runes[index], PANEL_Y + 52 + (index - first) * 18, index === runes.length - 1);
  }

  headStrip(ctx, run, runes);
  lifeBar(ctx, run, runes[runes.length - 1]);
}
