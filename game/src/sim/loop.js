// The run object itself: its state, the word press, one effect per word, and the small input surface the
// boot loop and the staged takes call. World building, movement and scoring live in their own modules.
import {
  BLANK, CARRIED_TIME, CEIL_ROW, GLYPHS_PER_TURN, GLYPH, GLYPH_PALETTE, MAX_RUNES, ROWS,
  RUNE_TIME, SHARD, SPELL_WINDOW, STEP,
} from '../config.js';
import { sound } from '../audio.js';
import { createParticles } from '../render/particles.js';
import { MODE_RUN, MODE_TITLE } from './modes.js';
import { begin, bindGlyph, confirm, toTitle } from './spawn.js';
import { advance, attack, breakBlock, headOf, jump, settle, spiral, walk } from './physics.js';
import { giveAtGate } from './gate.js';
import { readBest } from './scoring.js';

// Breach: break the head of the column nearest the walker's facing.
const castBreach = (run) => {
  const w = run.walker;
  const columns = [w.x + w.facing, w.x - w.facing];

  for (const column of columns) {
    if (!run.world.inBounds(column, 0)) continue;

    const head = headOf(run, column);
    const bare = run.world.at(column, head) === BLANK && run.world.at(column, head + 1) === BLANK;
    if (bare) continue;

    breakBlock(run, column, head);
    return;
  }
};

// Mend: lift glyphs and oneicles out of the hero's pile, top first, leaving the gate cell clear.
const castMend = (run, note) => {
  const w = run.walker;
  const door = run.goals.door();

  for (let y = ROWS - 2; y > door; y--) {
    const kind = run.world.at(run.hero, y);
    if (kind !== GLYPH && kind !== SHARD) continue;

    const replacement = kind === SHARD ? SHARD : run.world.footKinds[run.hero];
    run.world.set(run.hero, y, BLANK);
    run.world.set(run.hero, door, replacement);
  }

  w.y = Math.min(w.y, door);
  note('the gate pillar is lifted back out of its pile');
};

// Lift: three blocks straight up the shaft.
const castLift = (run) => {
  const w = run.walker;
  w.y = Math.max(CEIL_ROW + 1, w.y - 3);
  w.vy = 0;
};

// Pierce: drill a short line down, taking any oneicle in it.
const castPierce = (run) => {
  const w = run.walker;
  const floor = Math.min(ROWS, w.y + 5);

  for (let y = w.y + 2; y < floor; y++) {
    if (run.world.at(w.x, y) === SHARD) {
      run.world.set(w.x, y, BLANK);
      run.carryClock = CARRIED_TIME;
      w.carry = true;
    } else if (run.world.canCut(w.x, y)) {
      run.world.set(w.x, y, BLANK);
    }
  }
};

// Plank: a block underfoot, carried rather than dropped.
const castPlank = (run) => {
  const w = run.walker;
  run.world.set(w.x, w.y + 1, run.world.footKinds[w.x]);
  w.carry = true;
  w.ground = true;
  run.carryClock = CARRIED_TIME;
};

// Purge: back to the hero's own pillar.
const castPurge = (run) => {
  run.mover.snap(run.world, run.hero);
};

// Blaze: the column underfoot becomes a chasm.
const castBlaze = (run, note) => {
  run.world.scar(run.walker.x);
  giveAtGate(run, note);
};

// Quench: solidify the chasm underfoot into a fresh head.
const castQuench = (run, note) => {
  const w = run.walker;

  if (!run.world.chasms[w.x]) {
    note('no chasm under you');
    return;
  }

  run.world.chasms[w.x] = false;
  run.world.ground[w.x] = true;
  run.world.biteCount[w.x] = 0;

  const bed = headOf(run, w.x);
  run.world.set(w.x, bed, run.world.footKinds[w.x]);
  w.y = Math.max(CEIL_ROW + 1, bed - 1);
  w.ground = true;
};

// One effect per word. Each reads the live walker and world, like the rest of the run.
const WORD_EFFECTS = {
  breach: castBreach,
  mend: castMend,
  lift: castLift,
  pierce: castPierce,
  plank: castPlank,
  purge: castPurge,
  blaze: castBlaze,
  quench: castQuench,
};

export function createRun(seed) {
  const run = {
    seed,
    mode: MODE_TITLE,
    tick: 0,
    time: 0,
    sway: 0,
    hero: 0,
    night: 0,
    grind: 0,
    rune: 0,
    carryClock: 0,
    swing: 9,
    runed: 0,
    spent: 0,
    casts: 0,
    fizzles: 0,
    score: 0,
    best: 0,
    hurt: 0,
    line: '',
    lineT: 0,
    aim: null,
    binds: 0,
    pan: 0,
    victim: '',
    camX: 0,
    lastWord: null,
    fx: createParticles(),
  };

  run.bite = null;

  // The run's one line of narration, which the HUD shows while it fades.
  function note(text) {
    run.line = text;
    run.lineT = 1.7;
  }

  run.say = note;
  run.begin = (worldSeed, hero) => begin(run, worldSeed, hero, note);
  run.toTitle = (worldSeed) => toTitle(run, worldSeed);
  run.confirm = () => confirm(run, note);
  run.readBest = () => readBest(run);
  run.readBest();

  run.bind = (x, y) => bindGlyph(run, x, y);

  // A field click. The pigment is read before the glyph leaves the grid, so the spark keeps its colour.
  run.attack = (cell) => {
    const pigment = cell ? run.world.glyphAt(cell.x, cell.y) : 0;
    const readBefore = run.runed;

    attack(run, cell, note);
    if (cell && run.runed > readBefore) run.fx.spark(cell.x, cell.y, GLYPH_PALETTE[pigment]?.tint);
  };

  run.dig = (x, y) => breakBlock(run, x, y);
  run.spiral = (cell) => spiral(run, cell, note);
  run.settle = () => settle(run);

  // A fixed step, with landing dust emitted as the walker finds its feet again.
  run.step = (dt) => {
    const walker = run.walker;
    const airborne = Boolean(walker) && (!walker.ground || walker.leap);

    advance(run, dt, note);

    if (airborne && walker.ground && !walker.leap && !walker.dead) run.fx.dust(walker.x, walker.y);

    run.fx.update(dt);
  };

  run.walk = (dir) => walk(run, dir, note);
  run.jump = () => jump(run, note);

  // Fire the word at the head of the book, or fizzle.
  run.press = () => {
    if (run.mode !== MODE_RUN) return;

    run.spells.prune();
    const runes = run.spells.list();

    if (runes.length < GLYPHS_PER_TURN) {
      note(`a word is four glyphs, you have ${runes.length}`);
      sound.fizzle();
      return;
    }

    const spell = run.spells.cast();
    if (spell === null) {
      note('no word printed there, the column is spent');
      sound.fizzle();
      run.fizzles += 1;
      return;
    }

    run.casts += 1;
    run.spent += spell.cost + GLYPHS_PER_TURN;
    run.lastWord = spell;
    sound.spell();

    const effect = WORD_EFFECTS[spell.id];
    if (effect) effect(run, note);

    note(`${spell.label}: ${spell.blurb}`);
  };

  // A click on the field, or on a card that can be dismissed.
  run.input = (act) => {
    if (run.mode !== MODE_RUN && act.click === 1) {
      run.confirm();
      return;
    }

    if (run.mode !== MODE_RUN || run.walker.dead) return;

    if (act.click === 1) run.attack(act.cell);
    if (act.click === 2) run.spiral(act.cell);
  };

  run.setAim = (cell) => {
    run.aim = cell;
  };

  // Cast the head word without a jump; the runebook's own controls call this.
  run.use = () => {
    if (run.mode !== MODE_RUN) return;
    run.press();
  };

  return run;
}

export const STAGE_STEP = STEP;
export const RUNE_CAP = MAX_RUNES;
export const RUNE_LIFE = RUNE_TIME;
export const RUNE_FADE = SPELL_WINDOW;
