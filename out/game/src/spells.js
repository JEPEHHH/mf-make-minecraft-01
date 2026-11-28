// The rune column is read from its head: the four glyphs you wrote last are a word, printed on the
// glyphs themselves, and the word pressed is the word of the head four. A column is a LIFO you dig out
// from the top, so a word is only worth writing once the glyphs under it are already spent, and what a
// spell costs is how many spare glyphs it burns back off the column.
import { MAX_RUNES, SPELL_WINDOW } from './config.js';
import { WORDS } from './config.js';

export const SPELL_BY_ID = Object.fromEntries(WORDS.map((word) => [word.id, word]));

// The word a run names by its glyphs, or null. The first word that matches takes it, and the spell field is
// read as a spelling: '4343' is the four colours pressed in order.
export function wordOf(glyphs) {
  const pressed = glyphs.join('');
  // A spelling of pairs like '4343' is read as its first half: the word is the pair, held or doubled.
  const pair = pressed.slice(0, 2);
  return WORDS.find((word) => word.spell === pressed || (word.spell.length === 2 && word.spell === pair)) ?? null;
}

export function createSpells(tick) {
  const runes = [];

  function write(glyph) {
    runes.push({ glyph, at: tick });
    while (runes.length > MAX_RUNES) runes.shift();
  }

  function prune() {
    while (runes.length > 0 && tick - runes[0].at > SPELL_WINDOW) runes.shift();
  }

  // The column as the runebook paints it, oldest first, each glyph with the word under it if any.
  function list() {
    const out = [];
    for (let i = 0; i < runes.length; i++) {
      let word = null;
      if (i >= 3) word = wordOf(runes.slice(i - 3, i + 1).map((rune) => rune.glyph));
      out.push({ glyph: runes[i].glyph, at: runes[i].at, word });
    }
    return out;
  }

  function head() {
    return runes[runes.length - 1] ?? null;
  }

  // What pressing would fire right now, or null: the head four, read off the column.
  function ready() {
    prune();
    if (runes.length < 4) return null;
    return wordOf(runes.slice(-4).map((rune) => rune.glyph));
  }

  // Cast the head word: it burns the word itself and one spare glyph per point of cost, and the column
  // behind it is spent with it. Null when nothing is printed.
  function cast() {
    const word = ready();
    if (word === null) return null;
    runes.length = 0;
    return word;
  }

  function reset() {
    runes.length = 0;
  }

  return { write, prune, list, head, ready, cast, reset };
}
