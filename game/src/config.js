// The tuning sheet of the spire. Grid measurements, pigments, the eight words, the clocks, and the recipes
// for the staged takes all sit here, so the simulation, the painter and the screenshot stager agree on
// every number.

// --- the grid --------------------------------------------------------------------------------------
export const TILE = 30;
export const COLS = 10;
export const ROWS = 33;

// The stage is thirty-two tiles wide and twenty tall.
export const VIEW_W = TILE * 32;
export const VIEW_H = TILE * 20;

// One simulation step, in seconds.
export const STEP = 1 / 60;

// The cracked bed is two rows deep; the ceiling slab hangs one row under the top.
export const FLOOR_ROWS = 2;
export const CEIL_ROW = 1;

// Layout arithmetic from older stages still expects these.
export const GUTTER = 45;
export const MARGIN = 20;
export const STEP_SECONDS = 0.075;

// Settles every staged take lands on the ground on, so two renders of one commit are the same bytes.
export const SETTLE_FRAMES = 18;

// --- what a cell can hold --------------------------------------------------------------------------
export const BLANK = 0;
export const BEDROCK = 1;
export const GLYPH = 2;
export const SHARD = 3;

export const KIND_LABEL = { [BEDROCK]: 'cracked floor', slate: 'slate', ash: 'ash', clay: 'clay' };

// --- pigments --------------------------------------------------------------------------------------
// One pair per glyph: the face colour, then the ink cut into it.
export const GLYPH_PALETTE = [
  { tint: '#c8563c', ink: '#ffe6cf' },
  { tint: '#d4a13a', ink: '#2a1d0b' },
  { tint: '#4fa5a2', ink: '#0b2323' },
  { tint: '#9c6bd4', ink: '#f0e5ff' },
  { tint: '#6cb257', ink: '#10240d' },
  { tint: '#e0dcc8', ink: '#26211a' },
  { tint: '#e07b3f', ink: '#2b1408' },
  { tint: '#7d8fa8', ink: '#0e1620' },
];

export const PILLAR_TINT = '#8a7355';
export const PLAYER_GREEN = '#d8e36a';

// The spire's four lit glyphs keep a colour of their own; a runebook column reads them left to right.
export const RUNE_INK = ['#ff6f91', '#ffd166', '#57e0d0', '#c79bff'];

// The dusk's own colour, used for the bite, the shoulder glow and the bloom it leaves on a head.
export const BLOOM = '#ff4f5e';
export const BLOOM_PALE = '#ffb0a0';

// --- words -----------------------------------------------------------------------------------------
// Each word names the spelling it needs, the spare glyphs it burns, and one line of help.
export const WORDS = [
  { id: 'breach', label: 'Breach', spell: '1010', cost: 2, blurb: 'punches the wall beside you open' },
  { id: 'mend', label: 'Mend', spell: '2121', cost: 1, blurb: 'lifts the pile back out of your own gate' },
  { id: 'lift', label: 'Lift', spell: '3232', cost: 3, blurb: 'hurls the walker three blocks up the shaft' },
  { id: 'pierce', label: 'Pierce', spell: '4343', cost: 0, blurb: 'drills a line three blocks down' },
  { id: 'plank', label: 'Plank', spell: '5454', cost: 1, blurb: 'sets a plank under you, and you carry it' },
  { id: 'purge', label: 'Purge', spell: '6565', cost: 4, blurb: 'hurls the walker back to its own pillar' },
  { id: 'blaze', label: 'Blaze', spell: '7676', cost: 3, blurb: 'melts the whole pillar to a chasm' },
  { id: 'quench', label: 'Quench', spell: '0101', cost: 2, blurb: 'solidifies the chasm under you' },
];

// --- clocks and allowances -------------------------------------------------------------------------
export const SPELL_WINDOW = 78; // ticks a glyph could sit in the column before it would leave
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

// --- the walker ------------------------------------------------------------------------------------
export const WALK_SPEED = 3.4;
export const SWING_TIME = 0.24;
export const GRAVITY = 34;
export const FALL_LETHAL = 9;
export const JUMP = 11.2;

// A dusk leaves a pillar at its foot plus two supports.
export const GRAVE_TURNS = 3;
// How many bites a pillar takes before the scar runs through it.
export const GRIND_LIMIT = 9;

export const POCKET_DEPTH = 3;
export const POCKET_MIN = 8;
export const POCKET_MAX = 25;

export const LIGHT_LAMP = 7;
export const LIGHT_CAP = 8;

export const HERO_COLOUR = '#ffcf7a';
export const BEST_KEY = 'sandcipher.best';

// --- staged takes ----------------------------------------------------------------------------------
// A take names a seed, the hero pillar, the cells to dig or build, the glyphs already written, and
// either a line of narration or the reason the walker is already out.
export const TAKES = {
  title: { seed: 31 },

  play: {
    seed: 31,
    hero: 4,
    digs: '6:19,6:20,6:21,6:22,5:26,5:22,4:26,4:25',
    places: '4:27,4:26',
    runes: '0121',
    carry: true,
    facing: -1,
    swing: true,
    bite: 3,
    sprigs: '6:24,5:23,9:25,2:23,8:24,6:23',
    line: 'a block over your own gate: it is shut, the dusk is already on pillar 4',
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
