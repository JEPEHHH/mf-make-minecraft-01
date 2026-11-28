// The runebook is a stack read from its head. The last four glyphs written spell a word, printed
// beside the column; pressing the word fires it. Because a stack is dug from the top, a word is worth
// writing only after the glyphs under it have been spent, and each word costs a few spare glyphs.
import { MAX_RUNES, SPELL_WINDOW, WORDS } from './config.js';

export const SPELL_BY_ID = Object.fromEntries(WORDS.map((word) => [word.id, word]));

// The word four glyphs spell, or null when they spell nothing in the table.
export function wordOf(glyphs) {
  const spelling = glyphs.join('');
  return WORDS.find((word) => word.spell === spelling) ?? null;
}

export function createSpells(tick) {
  const column = [];

  // `at` keeps the clock reader handed in, exactly as the callers read it, and prune subtracts two
  // readers the way the rest of the run does. The cap is what really bounds the column.
  function write(glyph) {
    column.push({ glyph, at: tick });
    while (column.length > MAX_RUNES) column.shift();
  }

  function prune() {
    while (column.length > 0 && tick - column[0].at > SPELL_WINDOW) column.shift();
  }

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

  // The word the current head would fire, or null.
  function ready() {
    prune();
    if (column.length < 4) return null;
    return wordOf(column.slice(-4).map((entry) => entry.glyph));
  }

  // Fire the head word and spend the column with it.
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
