// Every number the Spire runs on sits here so the tuning can be read in one place: the grid, the
// palettes, the block table, the spell table and the day clock.

export const TILE = 30;
export const COLS = 10;
export const ROWS = 33;
export const VIEW_W = 960;
export const VIEW_H = 600;
export const STEP = 1 / 60;

// The cracked floor is two rows deep and the ceiling slab row sits at the very top of the grid.
export const FLOOR_ROWS = 2;
export const CEIL_ROW = 1;
export const GUTTER = 45;
export const MARGIN = 20;
export const STEP_SECONDS = 0.075;
export const MAX_RUNES = 7;

export const BLANK = 0;
export const BEDROCK = 1;
export const GLYPH = 2;
export const SHARD = 3;

export const KIND_LABEL = { [BEDROCK]: 'cracked floor', slate: 'slate', ash: 'ash', clay: 'clay' };

// One row of quiet pigments: what you write, and what the pillar is made of down the middle.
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

// The eight words, each four glyphs read off the head of the rune column, with what it does and the extra
// glyphs past the word that pressing it burns. Colour is the thing to learn: fired clay opens, ash lifts,
// bone carries, dusk sends home.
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

export const SPELL_WINDOW = 78; // a run is read in the last fifteen seconds of glyphs read
export const RUNE_TIME = 10;
export const CARRIED_TIME = 14;
export const CHASM_HP = 4;
export const GLYPHS_PER_TURN = 4;

export const DAY_SECONDS = 62;
export const DUSK_SECONDS = 3.4;
export const GRIND_EVERY = 2;
export const SLY_EVERY = 3;
export const SCAR_GRACE = 2;

export const WALK_SPEED = 3.4;
export const SWING_TIME = 0.24;
export const GRAVITY = 34;
export const FALL_LETHAL = 9;
export const JUMP = 11.2;

// How many turns off a pillar's head a grave leaves: its foot and its two supports.
export const GRAVE_TURNS = 3;
// The most blocks a pillar may lose to a dusk before it is only a grave: bone ground stays standing.
export const GRIND_LIMIT = 9;

export const POCKET_DEPTH = 3;
export const POCKET_MIN = 8;
export const POCKET_MAX = 25;

export const LIGHT_LAMP = 7;
export const LIGHT_CAP = 8;

export const HERO_COLOUR = '#ffcf7a';
export const BEST_KEY = 'sandcipher.best';

// Screenshot takes. Each one is a seed-shaped world, a hero, the moves it has made and whether the
// colour is already back in the pillar, so a shot is the same picture every time.
export const TAKES = {
  title: { seed: 31 },
  play: { seed: 31, hero: 4, digs: '6:19,6:20,6:21,5:18,5:19,5:20,5:21,5:22', places: '4:27,4:26,4:25', runes: '0121', line: 'Mend: the gate pillar is lifted back out of its pile' },
  spell: { seed: 31, hero: 2, digs: '3:19,3:20,3:21,3:22,1:18,1:19,1:20,1:21,1:22', places: '2:26,2:25,2:24', runes: '4343', line: 'Pierce: drills a line three blocks down' },
  gate: { seed: 31, hero: 5, digs: '5:19,5:20,5:21,5:22,6:20,6:21,6:22,6:23,6:24', places: '5:26,5:25,6:26,6:25', runes: '0121', line: 'Mend: lifts the pile back out of your own gate' },
  lost: { seed: 31, hero: 3, lost: 'fell down the shaft', runes: '1526' },
  win: { seed: 31, hero: 5, digs: '5:19,5:20,5:21,5:22,5:23', places: '5:26,5:25,5:24', runes: '6161' },
};
