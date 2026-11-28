// The runebook panel: the glyph column oldest first, the word its last four spell printed beside each
// entry, a strip of the head four pigments, and a slim life bar for the newest glyph. Names are letters;
// the colours are the spelling.
import { GLYPH_PALETTE, RUNE_TIME, VIEW_W } from './config.js';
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

  const first = Math.max(0, runes.length - 8);
  for (let i = first; i < runes.length; i++) {
    const rune = runes[i];
    const rowY = y + 52 + (i - first) * 18;
    const palette = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];

    ctx.fillStyle = palette.tint;
    ctx.fillRect(x + 12, rowY, 15, 13);
    ctx.fillStyle = palette.ink;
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

  // The head four as a row of pigments, with the word they would fire.
  if (runes.length > 0) {
    const head = runes.slice(-4);
    const word = head.length === 4 ? wordOf(head.map((rune) => rune.glyph)) : null;
    const shown = word ?? (runes.length >= 4 ? run.lastWord ?? null : null);
    head.forEach((rune, i) => {
      ctx.fillStyle = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length].tint;
      ctx.fillRect(x + 12 + i * 20, y + 200, 17, 9);
    });
    ctx.fillStyle = shown ? '#f0dcbc' : '#8d7a5f';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(shown ? shown.label : 'no word on the head', x + 12, y + 228);
  }

  const latest = runes[runes.length - 1];
  const life = latest ? Math.max(0, RUNE_TIME - (run.tick - latest.at) / 60) : 0;
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(x + 12, y + 194, width - 24, 4);
  ctx.fillStyle = '#a98bd6';
  ctx.fillRect(x + 12, y + 194, (width - 24) * (life / RUNE_TIME), 4);
}
