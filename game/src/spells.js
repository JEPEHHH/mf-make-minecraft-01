// Runs are read positionally: the last cast glyph and the one before it name a spell, so every spell
// is a two-glyph word and the one one that fires is the one on the head of the run. Costs grow with
// how far the word sits from the head, the whole point of writing a short column.
import { MAX_RUNES, SPELLS, SPELL_WINDOW } from './config.js';

// The eight words, each a pair of glyphs in the order it reads: the first glyph is written low, the
// second one over it, and that second one is always the glyph you press. Pink clay fired last is a
// breach, pale ash over pink a mend, and so on round the palette.
const WORDS = {
  '0,1': 'breach',
  '2,1': 'mend',
  '3,2': 'lift',
  '4,3': 'pierce',
  '5,4': 'plank',
  '6,5': 'purge',
  '7,6': 'blaze',
  '1,0': 'quench',
};

export const SPELL_BY_ID = Object.fromEntries(SPELLS.map((spell) => [spell.id, spell]));

export function createSpells(tick) {
  const runes = [];

  function write(glyph) {
    runes.push({ glyph, at: tick });
    while (runes.length > MAX_RUNES) runes.shift();
  }

  function prune() {
    while (runes.length > 0 && tick - runes[0].at > SPELL_WINDOW) runes.shift();
  }

  // The run as the HUD and the primer read it, oldest first.
  function list() {
    return runes.slice();
  }

  function head() {
    return runes[runes.length - 1] ?? null;
  }

  // Cast the word on the head of the run: it returns the spell or null, and a fired word always
  // burns the run behind it, fired or not.
  function cast() {
    prune();
    if (runes.length < 2) return null;
    const top = runes[runes.length - 1].glyph;
    const under = runes[runes.length - 2].glyph;
    const spell = SPELL_BY_ID[WORDS[`${under},${top}`] ?? ''] ?? null;
    if (spell === null) return null;
    const depth = runes.length - 2;
    runes.length = 0;
    return { ...spell, cost: spell.cost + Math.max(0, depth - 1) };
  }

  function reset() {
    runes.length = 0;
  }

  return { write, prune, list, head, cast, reset };
}
