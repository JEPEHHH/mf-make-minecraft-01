// The runebook is a stack of glyphs, newest at the head. The last four written spell a word, which the
// panel prints and SPACE fires. Because glyphs are spent from the head down, writing a word before the
// glyphs beneath it are used up wastes most of it; casting empties the whole column.
import { MAX_RUNES, SPELL_WINDOW, WORDS } from './config.js';

export const SPELL_BY_ID = Object.fromEntries(WORDS.map((word) => [word.id, word]));

// The word four glyphs spell, or null if they spell none of the eight.
export function wordOf(glyphs) {
  const spelling = glyphs.join('');
  return WORDS.find((word) => word.spell === spelling) ?? null;
}

export function createSpells(tick) {
  const column = [];

  // Each entry remembers the clock reader handed in, as the callers rely on it, and the column is kept
  // at most MAX_RUNES long by dropping the oldest glyph.
  function write(glyph) {
    column.push({ glyph, at: tick });
    while (column.length > MAX_RUNES) column.shift();
  }

  // Drop glyphs that have sat in the book past the window.
  function prune() {
    while (column.length > 0 && tick - column[0].at > SPELL_WINDOW) column.shift();
  }

  // Oldest first; an entry also carries the word its last four glyphs spell, when it has four.
  function list() {
    const rows = [];
    for (let i = 0; i < column.length; i++) {
      const glyphs = i >= 3 ? column.slice(i - 3, i + 1).map((entry) => entry.glyph) : null;
      rows.push({ glyph: column[i].glyph, at: column[i].at, word: glyphs ? wordOf(glyphs) : null });
    }
    return rows;
  }

  function head() {
    return column[column.length - 1] ?? null;
  }

  // What firing the head would cast right now, if anything.
  function ready() {
    prune();
    if (column.length < 4) return null;
    return wordOf(column.slice(-4).map((entry) => entry.glyph));
  }

  // Fire the head word, spending the column with it.
  function cast() {
    const word = ready();
    if (word === null) return null;
    column.length = 0;
    return word;
  }

  function reset() {
    column.length = 0;
  }

  return { write, prune, list, head, ready, cast, reset };
}
