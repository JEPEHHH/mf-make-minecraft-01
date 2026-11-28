// Every number the spire runs on lives here. The simulation, the painter and the staged screenshot
// recipes all read this sheet, so proportions, pigments, words and clock tuning are decided in one place.

// --- the grid ---------------------------------------------------------------------------------------
export const TILE = 30;
export const COLS = 10;
export const ROWS = 33;

// The stage holds thirty-two tiles across and twenty down.
export const VIEW_W = TILE * 32;
export const VIEW_H = TILE * 20;

export const STEP = 1 / 60;

// The cracked bed under everything is two tiles deep; the ceiling slab sits one row under the top.
export const FLOOR_ROWS = 2;
export const CEIL_ROW = 1;

// Older layout arithmetic still asks for these.
export const GUTTER = 45;
export const MARGIN = 20;
export const STEP_SECONDS = 0.075;

// --- what a cell can hold ---------------------------------------------------------------------------
export const BLANK = 0;
export const BEDROCK = 1;
export const GLYPH = 2;
export const SHARD = 3;

export const KIND_LABEL = { [BEDROCK]: 'cracked floor', slate: 'slate', ash: 'ash', clay: 'clay' };

// --- the eight pigments -----------------------------------------------------------------------------
// A glyph's face colour and the ink cut into it, in glyph order.
const PIGMENTS = [
  ['#c8563c', '#ffe6cf'],
  ['#d4a13a', '#2a1d0b'],
  ['#4fa5a2', '#0b2323'],
  ['#9c6bd4', '#f0e5ff'],
  ['#6cb257', '#10240d'],
  ['#e0dcc8', '#26211a'],
  ['#e07b3f', '#2b1408'],
  ['#7d8fa8', '#0e1620'],
];

export const GLYPH_PALETTE = PIGMENTS.map(([tint, ink]) => ({ tint, ink }));

export const PILLAR_TINT = '#8a7355';
export const PLAYER_GREEN = '#d8e36a';

// --- the eight words --------------------------------------------------------------------------------
// id, label, the four pigments it is written from, the spare glyphs it burns, and its line of help.
const WORD_SHEET = [
  ['breach', 'Breach', '1010', 2, 'punches the wall beside you open'],
  ['mend', 'Mend', '2121', 1, 'lifts the pile back out of your own gate'],
  ['lift', 'Lift', '3232', 3, 'hurls the walker three blocks up the shaft'],
  ['pierce', 'Pierce', '4343', 0, 'drills a line three blocks down'],
  ['plank', 'Plank', '5454', 1, 'sets a plank under you, and you carry it'],
  ['purge', 'Purge', '6565', 4, 'hurls the walker back to its own pillar'],
  ['blaze', 'Blaze', '7676', 3, 'melts the whole pillar to a chasm'],
  ['quench', 'Quench', '0101', 2, 'solidifies the chasm under you'],
];

export const WORDS = WORD_SHEET.map(([id, label, spell, cost, blurb]) => ({ id, label, spell, cost, blurb }));

// --- clocks and allowances --------------------------------------------------------------------------
export const SPELL_WINDOW = 78; // ticks a glyph may sit in the column before it would leave
export const RUNE_TIME = 10;
export const CARRIED_TIME = 14;
export const CHASM_HP = 4;
export const GLYPHS_PER_TURN = 4;
export const MAX_RUNES = 7;

export const DAY_SECONDS = 62;
export const DUSK_SECONDS = 3.4;
export const GRIND_EVERY = 2;
export const SLY_EVERY = 3;
export const SCAR_GRACE = 2;

// --- the walker -------------------------------------------------------------------------------------
export const WALK_SPEED = 3.4;
export const SWING_TIME = 0.24;
export const GRAVITY = 34;
export const FALL_LETHAL = 9;
export const JUMP = 11.2;

// A dusk leaves a pillar standing at its foot plus two supports.
export const GRAVE_TURNS = 3;
// Bites a pillar can take before it scars through on its own.
export const GRIND_LIMIT = 9;

export const POCKET_DEPTH = 3;
export const POCKET_MIN = 8;
export const POCKET_MAX = 25;

export const LIGHT_LAMP = 7;
export const LIGHT_CAP = 8;

export const HERO_COLOUR = '#ffcf7a';
export const BEST_KEY = 'sandcipher.best';

// --- staged takes -----------------------------------------------------------------------------------
// A take names a seed, the hero pillar, the cells dug or built, the glyphs already in the book, and
// either a line of narration or the reason the walker is already out.
export const TAKES = {
  title: { seed: 31 },
  play: {
    seed: 31,
    hero: 4,
    digs: '6:19,6:20,6:21,5:18,5:19,5:20,5:21,5:22',
    places: '4:27,4:26,4:25',
    runes: '0121',
    line: 'Mend: the gate pillar is lifted back out of its pile',
  },
  spell: {
    seed: 31,
    hero: 2,
    digs: '3:19,3:20,3:21,3:22,1:18,1:19,1:20,1:21,1:22',
    places: '2:26,2:25,2:24',
    runes: '2043',
    line: 'Pierce: drills a line three blocks down',
  },
  gate: {
    seed: 31,
    hero: 5,
    digs: '5:19,5:20,5:21,5:22,6:20,6:21,6:22,6:23,6:24',
    places: '5:26,5:25,6:26,6:25',
    runes: '0121',
    line: 'Mend: lifts the pile back out of your own gate',
  },
  lost: { seed: 31, hero: 3, lost: 'fell down the shaft', runes: '1526' },
  win: { seed: 31, hero: 5, digs: '5:19,5:20,5:21,5:22,5:23', places: '5:26,5:25,5:24', runes: '1010' },
};
