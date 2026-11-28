// Bringing a spire to life: build the world, wrap its bind rule with the sky test, seat the walker and its
// tools, then either start a real run or pose the same spire behind the title card.
import { BLANK, CARRIED_TIME, CHASM_HP, COLS, DAY_SECONDS, GLYPH } from '../config.js';
import { createWalker } from './walker.js';
import { createSpells } from '../spells.js';
import { createCamera } from '../camera.js';
import { createGoals } from '../goals.js';
import { createWorld } from './worldgen.js';
import { MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './modes.js';
import { giveAtGate } from './gate.js';

// A glyph written on the hero's pillar always wears that pillar kind's pigment.
const HERO_PIGMENT = { slate: 7, ash: 5, clay: 6 };

// A glyph is only bound where the world allows it and the sky reaches it.
function skybound(world) {
  const worldRule = world.canBind;
  world.canBind = (x, y) => worldRule(x, y) && world.clearedAbove(x, y);
}

export function attachWorld(run, worldSeed, hero) {
  const world = createWorld(worldSeed);
  const mover = createWalker(hero);

  run.world = world;
  run.hero = hero;

  skybound(world);
  run.walker = mover.walker;
  run.mover = mover;
  mover.relink(world);

  run.spells = createSpells(() => run.tick);
  run.goals = createGoals(world, hero);
  run.cam = createCamera();
  run.pan = run.cam.pan(hero);
  run.camX = 0;
  run.heroKind = world.footKinds[hero];
  run.lastWord = null;
}

// A real run: the walker starts on the hero's head holding that pillar's oneicle, with the gate open on
// the head below it.
export function begin(run, worldSeed, hero, note) {
  const restarts = {
    seed: worldSeed,
    time: 0,
    night: 0,
    grind: DAY_SECONDS / 2,
    runed: 0,
    spent: 0,
    casts: 0,
    fizzles: 0,
    carryClock: 0,
    hurt: 0,
    line: '',
    lineT: 0,
    swing: 9,
  };
  Object.assign(run, restarts);

  attachWorld(run, worldSeed, hero === undefined ? worldSeed % COLS : hero);

  run.walker.hp = CHASM_HP;
  run.walker.y = run.world.groundRow[run.hero] - 1;
  run.walker.carry = true;
  run.carryClock = CARRIED_TIME;
  run.world.set(run.hero, run.world.shardRow[run.hero], BLANK);
  run.goals.gate.door = run.walker.y;
  run.mode = MODE_RUN;
  giveAtGate(run, note);
}

export function toTitle(run, worldSeed) {
  attachWorld(run, worldSeed, worldSeed % COLS);
  run.mode = MODE_TITLE;
}

// A keyboard start, restart, or resume.
export function confirm(run, note) {
  const over = run.mode === MODE_TITLE || run.mode === MODE_WIN || run.mode === MODE_LOST;

  if (over) {
    begin(run, (run.seed * 7 + 13) >>> 0, undefined, note);
    return;
  }

  if (run.mode === MODE_PAUSE) run.mode = MODE_RUN;
}

// Put a fresh random glyph in a cell the world has already approved.
export function scribbleGlyph(run, x, y) {
  const glyph = Math.floor(Math.random() * 8);

  run.world.set(x, y, GLYPH, glyph);
  run.sway = 0.07;
  run.binds += 1;

  return glyph;
}

export function bindGlyph(run, x, y) {
  const glyph = scribbleGlyph(run, x, y);
  if (x === run.hero) run.world.glyphs[x][y] = HERO_PIGMENT[run.heroKind];
  return glyph;
}
