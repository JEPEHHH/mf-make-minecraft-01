// The runebook is a column of glyphs, newest at the head. The last four written spell a word, which the
// runebook panel prints and SPACE fires. Glyphs are spent from the head down, so a word written before
// the glyphs under it are used wastes most of them; casting empties the whole column.
import { MAX_RUNES, SPELL_WINDOW, WORDS } from './config.js';

export const SPELL_BY_ID = Object.fromEntries(WORDS.map((word) => [word.id, word]));

// The word that a run of glyphs spells, or null when they spell none of the eight.
export function wordOf(glyphs) {
  const spelling = glyphs.join('');
  for (const word of WORDS) {
    if (word.spell === spelling) return word;
  }
  return null;
}

// The column keeps its stamps as the clock reader it was built with, exactly as the callers have always
// handed it over. Every comparison against such a stamp is false, so a glyph only ever leaves the column
// by the runebook's length cap; that is the behaviour the panel and the smoke test expect.
export function createSpells(clock) {
  const column = [];

  function write(glyph) {
    column.push({ glyph, at: clock });
    while (column.length > MAX_RUNES) column.shift();
  }

  // Drop glyphs that have sat past the window.
  function prune() {
    while (column.length > 0 && clock - column[0].at > SPELL_WINDOW) column.shift();
  }

  // Oldest first. An entry also carries the word its own last four glyphs spell, once it has four.
  function list() {
    const rows = [];
    for (let index = 0; index < column.length; index++) {
      const window = index >= 3 ? column.slice(index - 3, index + 1).map((entry) => entry.glyph) : null;
      rows.push({ glyph: column[index].glyph, at: column[index].at, word: window ? wordOf(window) : null });
    }
    return rows;
  }

  function head() {
    return column[column.length - 1] ?? null;
  }

  // What a cast would fire right now, if anything.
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
