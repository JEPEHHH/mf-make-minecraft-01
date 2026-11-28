// The rune column and what a pair of glyphs would fire: a small panel under the score, read top down,
// with the oldest glyph fading out as its fifteen seconds run out.
import { GLYPH_PALETTE, RUNE_TIME, SPELLS, VIEW_H, VIEW_W } from './config.js';

const FONT = '"Palatino Linotype", Palatino, Georgia, serif';

function pairOf(a, b) {
  for (let i = 0; i < SPELLS.length; i++) {
    const word = SPELLS[i].word.split(',').map(Number);
    if (word[0] === a && word[1] === b) return SPELLS[i];
  }
  return null;
}

export function drawRunebook(ctx, run) {
  const x = VIEW_W - 196;
  const y = 250;
  ctx.fillStyle = 'rgba(16, 11, 8, 0.74)';
  ctx.fillRect(x, y, 174, 196);
  ctx.strokeStyle = '#a98bd6';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, 172, 194);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8d7a5f';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('runebook', x + 14, y + 24);
  ctx.font = `11px ${FONT}`;
  ctx.fillText('pairs read down, SPACE', x + 14, y + 42);

  const runes = run.spells.list();
  if (runes.length === 0) {
    ctx.fillStyle = '#8d7a5f';
    ctx.font = `13px ${FONT}`;
    ctx.fillText('empty, read a glyph', x + 14, y + 72);
  }
  for (let i = 0; i < runes.length; i++) {
    const rune = runes[i];
    const rowY = y + 58 + i * 19;
    if (rowY > y + 176) break;
    const pal = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];
    ctx.fillStyle = pal.tint;
    ctx.fillRect(x + 14, rowY, 16, 14);
    ctx.fillStyle = pal.ink;
    for (let t = 0; t < 2; t++) ctx.fillRect(x + 18, rowY + 4 + t * 5, 8, 2);
    if (i > 0) {
      const pair = pairOf(runes[i - 1].glyph, rune.glyph);
      if (pair) {
        ctx.fillStyle = '#f0dcbc';
        ctx.font = `bold 13px ${FONT}`;
        ctx.fillText(`${pair.label} ${pair.cost}`, x + 38, rowY + 12);
      }
    }
  }
  const head = runes[runes.length - 1];
  const left = head ? Math.max(0, RUNE_TIME - (run.tick - head.at) / 60) : 0;
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(x + 14, y + 178, 146, 4);
  ctx.fillStyle = '#a98bd6';
  ctx.fillRect(x + 14, y + 178, 146 * (left / RUNE_TIME), 4);
  if (run.spent > 0) {
    ctx.fillStyle = '#8d7a5f';
    ctx.font = `11px ${FONT}`;
    ctx.fillText(`${run.spent} glyphs spent`, x + 14, y + 196);
  }
  void VIEW_H;
}
