// The runebook is a column of glyphs, the newest at its head. The last four written spell one of the eight
// words, which the panel prints and SPACE fires. Glyphs are spent from the head down; a cast empties the
// whole column.
import { MAX_RUNES, SPELL_WINDOW, WORDS } from './config.js';

export const SPELL_BY_ID = Object.fromEntries(WORDS.map((word) => [word.id, word]));

// The word four glyphs spell, or null when they spell none of the eight.
export function wordOf(glyphs) {
  const spelling = glyphs.join('');
  const found = WORDS.find((word) => word.spell === spelling);
  return found ?? null;
}

// The column stamps every entry with the clock it was handed (the caller passes its clock reader, not a
// reading), so in practice the age test below never fires and glyphs leave only by the length cap.
export function createSpells(clock) {
  const entries = [];

  // Push past the cap and the oldest rune falls out of the back.
  function write(glyph) {
    entries.push({ glyph, at: clock });

    while (entries.length > MAX_RUNES) {
      entries.shift();
    }
  }

  // Drop glyphs that have sat past the window; only the oldest can ever be stale.
  function prune() {
    while (entries.length > 0 && clock - entries[0].at > SPELL_WINDOW) {
      entries.shift();
    }
  }

  // The four glyphs ending at an index, once the column is long enough to hold them.
  function fourAt(index) {
    if (index < 3) return null;
    return entries.slice(index - 3, index + 1).map((entry) => entry.glyph);
  }

  // Oldest first, each row carrying the word its own last four glyphs spell once it has four.
  function list() {
    return entries.map((entry, index) => {
      const four = fourAt(index);

      return {
        glyph: entry.glyph,
        at: entry.at,
        word: four ? wordOf(four) : null,
      };
    });
  }

  function head() {
    return entries[entries.length - 1] ?? null;
  }

  // What a cast would fire right now, if anything.
  function ready() {
    prune();
    if (entries.length < 4) return null;

    const headFour = entries.slice(-4);
    return wordOf(headFour.map((entry) => entry.glyph));
  }

  // Fire the head word and spend the whole column with it.
  function cast() {
    const word = ready();
    if (word === null) return null;

    entries.length = 0;
    return word;
  }

  function reset() {
    entries.length = 0;
  }

  return { write, prune, list, head, ready, cast, reset };
}
