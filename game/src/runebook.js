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

// The panel box and the lines inside it, measured once.
const BOX = { x: VIEW_W - 218, y: 246, w: 196, h: 236 };
const ROW_TOP = BOX.y + 52;
const ROW_STEP = 18;
const STRIP_TOP = BOX.y + 200;
const BAR_TOP = BOX.y + 194;

// Set the panel's face at one size, with an optional weight.
function face(ctx, size, weight = '') {
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
}

function heading(ctx) {
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;

  face(ctx, 13);
  ctx.fillText('runebook', BOX.x + 12, BOX.y + 22);

  face(ctx, 11);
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
    face(ctx, 13, 'bold');
    ctx.fillText(`${rune.word.label} ${rune.word.cost}`, BOX.x + 34, rowY + 12);
  }

  if (isHead) {
    ctx.strokeStyle = HEAD_MARK;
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
    ctx.fillRect(BOX.x + 12 + index * 20, STRIP_TOP, 17, 9);
  });

  ctx.fillStyle = shown ? INK : FAINT;
  face(ctx, 12);
  ctx.fillText(shown ? shown.label : 'no word on the head', BOX.x + 12, BOX.y + 228);
}

// A slim bar showing how long the newest glyph has left.
function lifeBar(ctx, run, latest) {
  const life = latest ? Math.max(0, RUNE_TIME - (run.tick - latest.at) / 60) : 0;

  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(BOX.x + 12, BAR_TOP, BOX.w - 24, 4);

  ctx.fillStyle = GLOW;
  ctx.fillRect(BOX.x + 12, BAR_TOP, (BOX.w - 24) * (life / RUNE_TIME), 4);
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
    ctx.fillText('empty, read a glyph', BOX.x + 12, BOX.y + 66);
  }

  // Only the newest eight entries fit the panel.
  const first = Math.max(0, runes.length - 8);
  for (let index = first; index < runes.length; index++) {
    const newest = index === runes.length - 1;
    entry(ctx, runes[index], ROW_TOP + (index - first) * ROW_STEP, newest);
  }

  headStrip(ctx, run, runes);
  lifeBar(ctx, run, runes[runes.length - 1]);
}
