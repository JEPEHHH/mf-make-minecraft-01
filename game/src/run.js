// The run: world, walker, runebook, gate and clock joined into one playable scene. Every rule the
// spire bends lives here: glyphs that only hold in the light, words read from a stack, oneicles that
// come home only through the hero's bare head, and a dusk that keeps taking the tops.
import {
  BEST_KEY, BLANK, CARRIED_TIME, CEIL_ROW, CHASM_HP, COLS, DAY_SECONDS, DUSK_SECONDS, GLYPH,
  GLYPHS_PER_TURN, MAX_RUNES, ROWS, RUNE_TIME, SHARD, SLY_EVERY, SPELL_WINDOW, STEP,
} from './config.js';
import { createWalker } from './player.js';
import { createSpells } from './spells.js';
import { createCamera } from './camera.js';
import { createGoals } from './goals.js';
import { sound } from './audio.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_RUN = 'run';
export const MODE_PAUSE = 'pause';
export const MODE_WIN = 'win';
export const MODE_LOST = 'lost';

// The glyph a player writes on the hero's pillar is always the hero kind's own pigment.
const HERO_GLYPH = { slate: 7, ash: 5, clay: 6 };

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
    camX: 0,
    lastWord: null,
  };

  function makeWorld(worldSeed, hero) {
    run.world = createWorld(worldSeed);
    run.hero = hero;
    const bindable = run.world.canBind;
    // A glyph only holds in the open light, and never under an overhang.
    run.world.canBind = (x, y) => bindable(x, y) && run.world.clearedAbove(x, y);

    const mover = createWalker(hero);
    run.walker = mover.walker;
    run.mover = mover;
    mover.relink(run.world);

    run.spells = createSpells(() => run.tick);
    run.goals = createGoals(run.world, hero);
    run.cam = createCamera();
    run.pan = run.cam.pan(hero);
    run.camX = 0;
    run.heroKind = run.world.footKinds[hero];
    run.lastWord = null;
  }

  function say(text) {
    run.line = text;
    run.lineT = 1.7;
  }

  // The first solid cell above a column's rock: what a spiral would take.
  function topOf(column) {
    for (let y = CEIL_ROW + 1; y < ROWS; y++) {
      if (run.world.at(column, y) !== BLANK) return y;
    }
    return ROWS - 2;
  }

  const runeCount = () => run.spells.list().length;

  // Start a run: seeded world, walker on its own head carrying its own oneicle, gate on the head.
  run.begin = function begin(worldSeed, hero) {
    run.seed = worldSeed;
    run.time = 0;
    run.night = 0;
    run.grind = DAY_SECONDS / 2;
    run.runed = 0;
    run.spent = 0;
    run.casts = 0;
    run.fizzles = 0;
    run.carryClock = 0;
    run.hurt = 0;
    run.line = '';
    run.lineT = 0;
    run.swing = 9;

    makeWorld(worldSeed, hero ?? worldSeed % COLS);
    run.walker.hp = CHASM_HP;
    run.walker.y = run.world.groundRow[run.hero] - 1;
    run.walker.carry = true;
    run.carryClock = CARRIED_TIME;
    run.world.set(run.hero, run.world.shardRow[run.hero], BLANK);
    run.goals.gate.door = run.walker.y;
    run.mode = MODE_RUN;
    deliver();
  };

  // The title scene: the same spire with no run going on.
  run.toTitle = function toTitle(worldSeed) {
    makeWorld(worldSeed, worldSeed % COLS);
    run.mode = MODE_TITLE;
  };

  // A keyboard start, restart or unpause.
  run.confirm = function confirm() {
    if (run.mode === MODE_TITLE || run.mode === MODE_WIN || run.mode === MODE_LOST) {
      run.begin((run.seed * 7 + 13) >>> 0);
    } else if (run.mode === MODE_PAUSE) {
      run.mode = MODE_RUN;
    }
  };

  run.readBest = function readBest() {
    try {
      run.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      run.best = 0;
    }
  };
  run.readBest();

  // Pay the gate if the walker is standing in it, empty-handed, with an empty runebook.
  function deliver() {
    if (run.mode !== MODE_RUN || run.walker.dead) return false;
    if (run.walker.x !== run.hero || run.walker.y !== run.goals.door()) return false;
    if (run.walker.carry || runeCount() > 0) return false;
    const open = run.goals.gateOpen();
    const paid = run.goals.pay(run.walker);
    if (!paid && run.goals.remaining > 0 && !open) say('a block sits in the gate: lift it out');
    return paid;
  }

  // Write a fresh glyph into a cell. The world's own check has already decided it is allowed.
  function writeGlyph(x, y) {
    const glyph = Math.floor(Math.random() * 8);
    run.world.set(x, y, GLYPH, glyph);
    run.sway = 0.07;
    run.binds += 1;
    return glyph;
  }

  run.bind = function bindOnHero(x, y) {
    const glyph = writeGlyph(x, y);
    if (x === run.hero) run.world.glyphs[x][y] = HERO_GLYPH[run.heroKind];
    return glyph;
  };

  // The left button: read a glyph, pick up a oneicle, place a glyph, or break the block clicked.
  run.attack = function attack(cell) {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    run.swing = 0;
    const { x, y } = cell;
    if (!run.world.inBounds(x, y) || y <= CEIL_ROW) return;

    const kind = run.world.at(x, y);
    if (kind === GLYPH) {
      run.spells.write(run.world.glyphAt(x, y));
      run.world.set(x, y, BLANK);
      run.runed += 1;
      sound.rune();
      return;
    }
    if (kind === SHARD) {
      run.world.set(x, y, BLANK);
      run.carryClock = CARRIED_TIME;
      say('the oneicle is in hand: carry it home through the gate');
      sound.shard();
      // Taking a oneicle out from under the walker leaves a hole to drop through.
      if (run.walker.x === x && run.walker.y + 1 === y) {
        run.walker.y += 1;
        run.walker.ground = false;
      }
      return;
    }
    if (kind === BLANK) {
      const allowed = x === run.hero || run.world.canBind(x, y);
      if (!allowed) {
        say('a glyph only holds in the light of the sky');
        sound.refuse();
        return;
      }
      run.bind(x, y);
      sound.bind();
      return;
    }
    if (run.world.at(x, y - 1) === BLANK) {
      run.bind(x, y - 1);
      sound.bind();
      return;
    }
    dig(x, y);
  };

  // Break a block. Whatever stood on it comes down too; the walker is not a block and is not crushed.
  function dig(x, y) {
    const onHead = run.walker.x === x && run.walker.y - 1 === y;
    run.world.set(x, y, BLANK);
    const above = run.world.at(x, y - 1);
    if (above === GLYPH) dig(x, y - 1);
    else if (above === SHARD) run.world.set(x, y - 1, BLANK);

    if (run.walker.x === x && run.walker.y + 1 === y) run.mover.release();
    else if (onHead) run.walker.carry = false;
    sound.bite();
  }

  run.dig = dig;

  // The right button: spiral one block off a column's head. A oneicle on that head comes with it; a
  // glyph blocks the spiral until it has been read.
  run.spiral = function spiral(cell) {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    run.swing = 0;
    if (run.world.chasms[cell.x]) {
      say('scared through, nothing to turn there');
      sound.refuse();
      return;
    }

    const head = topOf(cell.x);
    const kind = run.world.at(cell.x, head);
    if (kind === GLYPH) {
      say('a glyph in the way: read it first');
      sound.refuse();
      return;
    }
    if (kind === SHARD) {
      run.world.set(cell.x, head, BLANK);
      run.carryClock = CARRIED_TIME;
      if (cell.x === run.walker.x && head === run.walker.y + 1) {
        run.walker.y += 1;
        run.walker.ground = false;
      }
      sound.shard();
      say(`spiral: pillar ${cell.x + 1} turns and its oneicle is in hand`);
      return;
    }
    dig(cell.x, head);
    say(`spiral: the head of pillar ${cell.x + 1} comes off`);
  };

  // The word under the runebook's head, or a fizzle.
  run.press = function press() {
    if (run.mode !== MODE_RUN) return;
    run.spells.prune();
    const runes = run.spells.list();
    if (runes.length < GLYPHS_PER_TURN) {
      say(`a word is four glyphs, you have ${runes.length}`);
      sound.fizzle();
      return;
    }
    const spell = run.spells.cast();
    if (spell === null) {
      say('no word printed there, the column is spent');
      sound.fizzle();
      run.fizzles += 1;
      return;
    }
    run.casts += 1;
    run.spent += spell.cost + GLYPHS_PER_TURN;
    run.lastWord = spell;
    sound.spell();
    castSpell(spell);
    say(`${spell.label}: ${spell.blurb}`);
  };

  function castSpell(spell) {
    const w = run.walker;
    switch (spell.id) {
      case 'breach': {
        // Open the pillar beside the walker, preferring the side it faces.
        const facing = w.x + w.facing;
        for (const column of [facing, w.x - w.facing]) {
          if (!run.world.inBounds(column, 0)) continue;
          const head = topOf(column);
          if (run.world.at(column, head) === BLANK && run.world.at(column, head + 1) === BLANK) continue;
          dig(column, head);
          break;
        }
        break;
      }
      case 'mend': {
        // Lift glyphs and oneicles out of the hero's pile, top first, leaving the gate cell clear.
        const door = run.goals.door();
        for (let y = ROWS - 2; y > door; y--) {
          const kind = run.world.at(run.hero, y);
          if (kind !== GLYPH && kind !== SHARD) continue;
          run.world.set(run.hero, y, BLANK);
          run.world.set(run.hero, door, kind === SHARD ? SHARD : run.world.footKinds[run.hero]);
        }
        w.y = Math.min(w.y, door);
        say('the gate pillar is lifted back out of its pile');
        break;
      }
      case 'lift':
        w.y = Math.max(CEIL_ROW + 1, w.y - 3);
        w.vy = 0;
        break;
      case 'pierce':
        for (let y = w.y + 2; y < Math.min(ROWS, w.y + 5); y++) {
          if (run.world.at(w.x, y) === SHARD) {
            run.world.set(w.x, y, BLANK);
            run.carryClock = CARRIED_TIME;
            w.carry = true;
          } else if (run.world.canCut(w.x, y)) {
            run.world.set(w.x, y, BLANK);
          }
        }
        break;
      case 'plank':
        run.world.set(w.x, w.y + 1, run.world.footKinds[w.x]);
        w.carry = true;
        w.ground = true;
        run.carryClock = CARRIED_TIME;
        break;
      case 'purge':
        run.mover.snap(run.world, run.hero);
        break;
      case 'blaze':
        run.world.scar(w.x);
        deliver();
        break;
      case 'quench': {
        if (!run.world.chasms[w.x]) {
          say('no chasm under you');
          break;
        }
        run.world.chasms[w.x] = false;
        run.world.ground[w.x] = true;
        run.world.biteCount[w.x] = 0;
        const bed = topOf(w.x);
        run.world.set(w.x, bed, run.world.footKinds[w.x]);
        w.y = Math.max(CEIL_ROW + 1, bed - 1);
        w.ground = true;
        break;
      }
      default:
        break;
    }
  }

  // Landing solidifies what is under the walker.
  run.settle = function settle() {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    const w = run.walker;
    if (!w.ground || w.leap) return;
    const under = w.y + 1;
    const kind = under < ROWS ? run.world.at(w.x, under) : BLANK;
    if (kind === BLANK || kind === GLYPH) run.world.set(w.x, under, run.world.footKinds[w.x]);
  };

  // The day clock. Every dusk takes the top of two different pillars.
  function clock(dt) {
    run.time += dt;
    run.night = Math.min(1, run.night + dt / DUSK_SECONDS);
    run.grind -= dt;
    if (run.grind > 0) return;

    run.grind = DUSK_SECONDS + DAY_SECONDS / 2;
    run.night = 0;
    sound.bite();
    for (let bite = 0; bite < 2; bite++) {
      run.rune = (run.rune + 1) % COLS;
      const column = (run.rune * SLY_EVERY + 1) % COLS;
      const result = run.world.bite(column);
      if (result === 'scared') say(`pillar ${column + 1} is scarred through`);
      else if (result === 'ground') say(`dusk: the top of pillar ${column + 1} falls`);
    }
  }

  // The walker is in a chasm: the fall spends its mark.
  function markFall() {
    run.walker.carry = false;
    run.walker.hp = CHASM_HP;
    say('into the chasm: three blocks of the fall until the mark runs out');
  }

  function finish(how) {
    if (how === 'win') {
      run.mode = MODE_WIN;
      sound.win();
      run.score = Math.max(0, run.runed * 3 - run.spent + 40);
      if (run.best === 0 || run.score > run.best) {
        run.best = run.score;
        try {
          window.localStorage.setItem(BEST_KEY, String(run.score));
        } catch {
          say('score not kept, storage is off');
        }
      }
      return;
    }
    run.mode = MODE_LOST;
    sound.fall();
  }

  function step(dt) {
    run.tick += 1;
    if (run.mode !== MODE_RUN) return;

    if (run.walker.dead) {
      run.hurt = Math.min(1, run.hurt + dt / 0.45);
      if (run.hurt >= 1) finish('lost');
      return;
    }

    run.swing = Math.min(9, run.swing + dt);
    run.sway *= 0.9;
    if (run.lineT > 0) run.lineT -= dt;

    clock(dt);
    if (run.mode !== MODE_RUN) return;

    if (run.carryClock > 0) {
      run.carryClock -= dt;
      if (run.carryClock <= 0 && run.walker.carry) {
        run.walker.carry = false;
        say('the block slipped out of your hands');
      }
    }

    run.spells.prune();
    const landed = run.mover.leapStep(run.world, dt);
    if (landed !== null) deliver();

    const wasGrounded = run.walker.ground;
    run.mover.fall(run.world, dt);
    // A drop that is not a leap is a hit on the chasm mark.
    const dropped = wasGrounded && !run.walker.ground && !run.walker.dead && !run.walker.leap;
    if (dropped) {
      run.walker.hp = (run.walker.hp ?? CHASM_HP) - 1;
      markFall();
      if (run.walker.hp <= 0) run.mover.kill('the mark ran out under the fall');
      return;
    }
    run.settle();
  }

  run.step = step;

  // A click on the field, or on a card that can be dismissed.
  run.input = function input(act) {
    if (run.mode !== MODE_RUN && act.click === 1) {
      run.confirm();
      return;
    }
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    if (act.click === 1) run.attack(act.cell);
    if (act.click === 2) run.spiral(act.cell);
  };

  // One key press is one deliberate step. A walker holding a block cannot walk while grounded.
  run.walk = function walk(dir) {
    if (run.mode === MODE_PAUSE) run.mode = MODE_RUN;
    if (run.mode !== MODE_RUN || run.walker.dead || run.walker.leap) return;
    if (run.walker.carry && run.walker.ground) {
      say('put the block down first: dig or lay it');
      return;
    }
    run.mover.step(run.world, dir);
    run.sway = 0.12;
    deliver();
  };

  // Space on the field: leap a chasm in front, or hop the pile ahead.
  run.jump = function jump() {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    const ahead = run.walker.x + run.walker.facing;
    if (!run.walker.leap && run.world.chasms[ahead]) {
      run.walker.carry = false;
      run.mover.leap(run.world, run.walker.facing);
      sound.leap();
      return;
    }
    const before = run.walker.y;
    run.walker.carry = false;
    run.mover.step(run.world, run.walker.facing);
    if (run.walker.y <= before) run.mover.land(0);
    deliver();
  };

  run.setAim = function setAim(cell) {
    run.aim = cell;
  };
  run.say = say;

  // Fire the head word without jumping: used by the runebook's own controls.
  run.use = function use() {
    if (run.mode !== MODE_RUN) return;
    run.press();
  };

  return run;
}

export const STAGE_STEP = STEP;
export const RUNE_CAP = MAX_RUNES;
export const RUNE_LIFE = RUNE_TIME;
export const RUNE_FADE = SPELL_WINDOW;
