// The rune column and the word it prints: the head four glyphs of the column read as a word on the glyphs
// themselves, and the word under the head is the one SPACE would fire. Names are letters, the spelling is
// the four colours to press.
import { GLYPH_PALETTE, RUNE_TIME, VIEW_H, VIEW_W } from './config.js';
import { wordOf } from './spells.js';

const FONT = '"Palatino Linotype", Palatino, Georgia, serif';
const CARD = 'rgba(16, 11, 8, 0.74)';

export function drawRunebook(ctx, run) {
  const x = VIEW_W - 218;
  const y = 246;
  const width = 196;
  ctx.fillStyle = CARD;
  ctx.fillRect(x, y, width, 236);
  ctx.strokeStyle = '#a98bd6';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, 234);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8d7a5f';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('runebook', x + 12, y + 22);
  ctx.font = `11px ${FONT}`;
  ctx.fillText('four glyphs on the head, SPACE', x + 12, y + 39);

  const runes = run.spells.list();
  if (runes.length === 0) {
    ctx.fillStyle = '#8d7a5f';
    ctx.font = `13px ${FONT}`;
    ctx.fillText('empty, read a glyph', x + 12, y + 66);
  }
  const top = Math.max(0, runes.length - 8);
  for (let i = top; i < runes.length; i++) {
    const rune = runes[i];
    const rowY = y + 52 + (i - top) * 18;
    const pal = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];
    ctx.fillStyle = pal.tint;
    ctx.fillRect(x + 12, rowY, 15, 13);
    ctx.fillStyle = pal.ink;
    ctx.fillRect(x + 16, rowY + 4, 7, 2);
    ctx.fillRect(x + 16, rowY + 8, 7, 2);
    if (rune.word) {
      ctx.fillStyle = '#f0dcbc';
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText(`${rune.word.label} ${rune.word.cost}`, x + 34, rowY + 12);
    }
    if (i === runes.length - 1) {
      ctx.strokeStyle = '#f0c477';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 11, rowY - 1, 17, 15);
    }
  }
  // The word printed on the head of the column, or nothing: the portrait above the runebook draws it.
  // A shot that ran a spell keeps its word (run.word) so the press stays readable on the frame.
  if (runes.length > 0) {
    const four = runes.slice(-4);
    const word = four.length === 4 ? wordOf(four.map((rune) => rune.glyph)) : null;
    const shown = word ?? (runes.length >= 4 ? run.lastWord ?? null : null);
    four.forEach((rune, i) => {
      ctx.fillStyle = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length].tint;
      ctx.fillRect(x + 12 + i * 20, y + 200, 17, 9);
    });
    ctx.fillStyle = shown ? '#f0dcbc' : '#8d7a5f';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(shown ? shown.label : 'no word on the head', x + 12, y + 228);
  }
  const head = runes[runes.length - 1];
  const left = head ? Math.max(0, RUNE_TIME - (run.tick - head.at) / 60) : 0;
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(x + 12, y + 194, width - 24, 4);
  ctx.fillStyle = '#a98bd6';
  ctx.fillRect(x + 12, y + 194, (width - 24) * (left / RUNE_TIME), 4);
  void VIEW_H;
}
