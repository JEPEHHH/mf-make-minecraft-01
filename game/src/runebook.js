// The runebook panel: the glyph column oldest first, the word the newest four spell printed beside each
// row, a strip of the head four pigments, and a slim life bar for the newest glyph.
import { GLYPH_PALETTE, RUNE_TIME, VIEW_W } from './config.js';
import { wordOf } from './spells.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const PANEL_INK = 'rgba(16, 11, 8, 0.74)';
const FAINT = '#8d7a5f';
const BRIGHT = '#f0dcbc';
const VIOLET = '#a98bd6';

const LEFT = VIEW_W - 218;
const TOP = 246;
const WIDTH = 196;
const HEIGHT = 236;

// Rows begin below the heading; the head strip and the life bar sit near the foot.
const ROW_FIRST = TOP + 52;
const ROW_HEIGHT = 18;
const HEAD_STRIP = TOP + 200;
const LIFE_BAR = TOP + 194;

// A font line in the panel's own face.
function setFont(ctx, size, weight = '') {
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
}

function write(ctx, string, x, y) {
  ctx.fillText(string, x, y);
}

function title(ctx) {
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;

  setFont(ctx, 13);
  write(ctx, 'runebook', LEFT + 12, TOP + 22);

  setFont(ctx, 11);
  write(ctx, 'four glyphs on the head, SPACE', LEFT + 12, TOP + 39);
}

// One entry: a pigment chip cut with two ink bars, then the word it completes.
function row(ctx, rune, y, newest) {
  const dye = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length];

  ctx.fillStyle = dye.tint;
  ctx.fillRect(LEFT + 12, y, 15, 13);

  ctx.fillStyle = dye.ink;
  ctx.fillRect(LEFT + 16, y + 4, 7, 2);
  ctx.fillRect(LEFT + 16, y + 8, 7, 2);

  if (rune.word) {
    ctx.fillStyle = BRIGHT;
    setFont(ctx, 13, 'bold');
    write(ctx, `${rune.word.label} ${rune.word.cost}`, LEFT + 34, y + 12);
  }

  if (newest) {
    ctx.strokeStyle = '#f0c477';
    ctx.lineWidth = 2;
    ctx.strokeRect(LEFT + 11, y - 1, 17, 15);
  }
}

// The newest four pigments in a row, with the word they would fire.
function strip(ctx, run, runes) {
  if (runes.length === 0) return;

  const head = runes.slice(-4);
  const spelled = head.length === 4 ? wordOf(head.map((rune) => rune.glyph)) : null;
  const shown = spelled ?? (runes.length >= 4 ? run.lastWord ?? null : null);

  head.forEach((rune, slot) => {
    ctx.fillStyle = GLYPH_PALETTE[rune.glyph % GLYPH_PALETTE.length].tint;
    ctx.fillRect(LEFT + 12 + slot * 20, HEAD_STRIP, 17, 9);
  });

  ctx.fillStyle = shown ? BRIGHT : FAINT;
  setFont(ctx, 12);
  write(ctx, shown ? shown.label : 'no word on the head', LEFT + 12, TOP + 228);
}

// A thin bar for the newest glyph, fading with its age.
function life(ctx, run, newest) {
  const left = newest ? Math.max(0, RUNE_TIME - (run.tick - newest.at) / 60) : 0;

  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(LEFT + 12, LIFE_BAR, WIDTH - 24, 4);

  ctx.fillStyle = VIOLET;
  ctx.fillRect(LEFT + 12, LIFE_BAR, (WIDTH - 24) * (left / RUNE_TIME), 4);
}

export function drawRunebook(ctx, run) {
  ctx.fillStyle = PANEL_INK;
  ctx.fillRect(LEFT, TOP, WIDTH, HEIGHT);

  ctx.strokeStyle = VIOLET;
  ctx.lineWidth = 2;
  ctx.strokeRect(LEFT + 1, TOP + 1, WIDTH - 2, HEIGHT - 2);

  title(ctx);

  const runes = run.spells.list();
  if (runes.length === 0) {
    ctx.fillStyle = FAINT;
    setFont(ctx, 13);
    write(ctx, 'empty, read a glyph', LEFT + 12, TOP + 66);
  }

  // Only the newest eight rows fit the panel.
  const first = Math.max(0, runes.length - 8);
  for (let index = first; index < runes.length; index++) {
    row(ctx, runes[index], ROW_FIRST + (index - first) * ROW_HEIGHT, index === runes.length - 1);
  }

  strip(ctx, run, runes);
  life(ctx, run, runes[runes.length - 1]);
}
