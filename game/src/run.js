// The run is the whole playable scene: generated spire, walker, runebook, gate and day clock. It also
// holds the rules that make Sandcipher its own game: glyphs only bind in open sky, words live on a stack,
// the gate pays only through the hero's bare head, and each dusk eats two pillar tops.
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

// Glyphs written on the hero's own pillar always wear its kind's pigment.
const HERO_PIGMENT = { slate: 7, ash: 5, clay: 6 };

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

  // Build the world and everything that lives on it. Called both by a real run and by the title.
  function attachWorld(worldSeed, hero) {
    run.world = createWorld(worldSeed);
    run.hero = hero;
    const legalCell = run.world.canBind;
    // On top of the world's own check, a glyph needs clear sky from the ceiling down to it.
    run.world.canBind = (x, y) => legalCell(x, y) && run.world.clearedAbove(x, y);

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

  function note(text) {
    run.line = text;
    run.lineT = 1.7;
  }

  // The first solid cell of a column: the block a spiral would take if it were free.
  function headOf(column) {
    for (let y = CEIL_ROW + 1; y < ROWS; y++) {
      if (run.world.at(column, y) !== BLANK) return y;
    }
    return ROWS - 2;
  }

  const heldGlyphs = () => run.spells.list().length;

  // Start a run with a seeded world: the walker begins on the hero's head carrying that pillar's
  // oneicle, and the gate opens on the head beneath it.
  run.begin = (worldSeed, hero) => {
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

    attachWorld(worldSeed, hero ?? worldSeed % COLS);
    run.walker.hp = CHASM_HP;
    run.walker.y = run.world.groundRow[run.hero] - 1;
    run.walker.carry = true;
    run.carryClock = CARRIED_TIME;
    run.world.set(run.hero, run.world.shardRow[run.hero], BLANK);
    run.goals.gate.door = run.walker.y;
    run.mode = MODE_RUN;
    giveAtGate();
  };

  // The title shows the same spire with no run in progress.
  run.toTitle = (worldSeed) => {
    attachWorld(worldSeed, worldSeed % COLS);
    run.mode = MODE_TITLE;
  };

  // A keyboard start, restart, or resume.
  run.confirm = () => {
    if (run.mode === MODE_TITLE || run.mode === MODE_WIN || run.mode === MODE_LOST) {
      run.begin((run.seed * 7 + 13) >>> 0);
    } else if (run.mode === MODE_PAUSE) {
      run.mode = MODE_RUN;
    }
  };

  run.readBest = () => {
    try {
      run.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      run.best = 0;
    }
  };
  run.readBest();

  // Hand a oneicle to the gate when the walker is home, empty-handed, with nothing left in the book.
  function giveAtGate() {
    if (run.mode !== MODE_RUN || run.walker.dead) return false;
    if (run.walker.x !== run.hero || run.walker.y !== run.goals.door()) return false;
    if (run.walker.carry || heldGlyphs() > 0) return false;
    const open = run.goals.gateOpen();
    const paid = run.goals.pay(run.walker);
    if (!paid && run.goals.remaining > 0 && !open) note('a block sits in the gate: lift it out');
    return paid;
  }

  // Put a fresh random glyph in a cell the world has already approved.
  function scribbleGlyph(x, y) {
    const glyph = Math.floor(Math.random() * 8);
    run.world.set(x, y, GLYPH, glyph);
    run.sway = 0.07;
    run.binds += 1;
    return glyph;
  }

  run.bind = (x, y) => {
    const glyph = scribbleGlyph(x, y);
    if (x === run.hero) run.world.glyphs[x][y] = HERO_PIGMENT[run.heroKind];
    return glyph;
  };

  // Left button: read a glyph, take a oneicle, place a glyph, or break the clicked block.
  run.attack = (cell) => {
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
      note('the oneicle is in hand: carry it home through the gate');
      sound.shard();
      // Pulling a oneicle out from under the walker leaves a hole to fall through.
      if (run.walker.x === x && run.walker.y + 1 === y) {
        run.walker.y += 1;
        run.walker.ground = false;
      }
      return;
    }
    if (kind === BLANK) {
      const canPlace = x === run.hero || run.world.canBind(x, y);
      if (!canPlace) {
        note('a glyph only holds in the light of the sky');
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
    breakBlock(x, y);
  };

  // Remove a block. Whatever sat on it comes down too, and the walker is never crushed by its own dig.
  function breakBlock(x, y) {
    const underFeet = run.walker.x === x && run.walker.y - 1 === y;
    run.world.set(x, y, BLANK);
    const above = run.world.at(x, y - 1);
    if (above === GLYPH) breakBlock(x, y - 1);
    else if (above === SHARD) run.world.set(x, y - 1, BLANK);

    if (run.walker.x === x && run.walker.y + 1 === y) run.mover.release();
    else if (underFeet) run.walker.carry = false;
    sound.bite();
  }

  run.dig = breakBlock;

  // Right button: spiral one block off a pillar's head. A oneicle there comes with it; a glyph stops the
  // spiral until it has been read.
  run.spiral = (cell) => {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    run.swing = 0;
    if (run.world.chasms[cell.x]) {
      note('scared through, nothing to turn there');
      sound.refuse();
      return;
    }

    const head = headOf(cell.x);
    const kind = run.world.at(cell.x, head);
    if (kind === GLYPH) {
      note('a glyph in the way: read it first');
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
      note(`spiral: pillar ${cell.x + 1} turns and its oneicle is in hand`);
      return;
    }
    breakBlock(cell.x, head);
    note(`spiral: the head of pillar ${cell.x + 1} comes off`);
  };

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
    fire(spell);
    note(`${spell.label}: ${spell.blurb}`);
  };

  function fire(spell) {
    const effect = spellEffects[spell.id];
    if (effect) effect();
  }

  // One effect per word. Each reads the live walker and world, exactly like the rest of the run.
  const spellEffects = {
    breach() {
      const w = run.walker;
      // Prefer the side the walker faces, then the other one.
      for (const column of [w.x + w.facing, w.x - w.facing]) {
        if (!run.world.inBounds(column, 0)) continue;
        const head = headOf(column);
        if (run.world.at(column, head) === BLANK && run.world.at(column, head + 1) === BLANK) continue;
        breakBlock(column, head);
        break;
      }
    },
    mend() {
      const w = run.walker;
      // Lift glyphs and oneicles out of the hero's pile, top first, leaving the gate cell clear.
      const door = run.goals.door();
      for (let y = ROWS - 2; y > door; y--) {
        const kind = run.world.at(run.hero, y);
        if (kind !== GLYPH && kind !== SHARD) continue;
        run.world.set(run.hero, y, BLANK);
        run.world.set(run.hero, door, kind === SHARD ? SHARD : run.world.footKinds[run.hero]);
      }
      w.y = Math.min(w.y, door);
      note('the gate pillar is lifted back out of its pile');
    },
    lift() {
      const w = run.walker;
      w.y = Math.max(CEIL_ROW + 1, w.y - 3);
      w.vy = 0;
    },
    pierce() {
      const w = run.walker;
      for (let y = w.y + 2; y < Math.min(ROWS, w.y + 5); y++) {
        if (run.world.at(w.x, y) === SHARD) {
          run.world.set(w.x, y, BLANK);
          run.carryClock = CARRIED_TIME;
          w.carry = true;
        } else if (run.world.canCut(w.x, y)) {
          run.world.set(w.x, y, BLANK);
        }
      }
    },
    plank() {
      const w = run.walker;
      run.world.set(w.x, w.y + 1, run.world.footKinds[w.x]);
      w.carry = true;
      w.ground = true;
      run.carryClock = CARRIED_TIME;
    },
    purge() {
      run.mover.snap(run.world, run.hero);
    },
    blaze() {
      run.world.scar(run.walker.x);
      giveAtGate();
    },
    quench() {
      const w = run.walker;
      if (!run.world.chasms[w.x]) {
        note('no chasm under you');
        return;
      }
      run.world.chasms[w.x] = false;
      run.world.ground[w.x] = true;
      run.world.biteCount[w.x] = 0;
      const bed = headOf(w.x);
      run.world.set(w.x, bed, run.world.footKinds[w.x]);
      w.y = Math.max(CEIL_ROW + 1, bed - 1);
      w.ground = true;
    },
  };

  // Coming to rest solidifies whatever is under the walker.
  run.settle = () => {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    const w = run.walker;
    if (!w.ground || w.leap) return;
    const under = w.y + 1;
    const kind = under < ROWS ? run.world.at(w.x, under) : BLANK;
    if (kind === BLANK || kind === GLYPH) run.world.set(w.x, under, run.world.footKinds[w.x]);
  };

  // The day clock. When it runs out, two different pillars each lose their highest body block.
  function dayClock(dt) {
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
      if (result === 'scared') note(`pillar ${column + 1} is scarred through`);
      else if (result === 'ground') note(`dusk: the top of pillar ${column + 1} falls`);
    }
  }

  // Dropping into a chasm spends its mark.
  function chasmHit() {
    run.walker.carry = false;
    run.walker.hp = CHASM_HP;
    note('into the chasm: three blocks of the fall until the mark runs out');
  }

  function closeRun(how) {
    if (how === 'win') {
      run.mode = MODE_WIN;
      sound.win();
      run.score = Math.max(0, run.runed * 3 - run.spent + 40);
      if (run.best === 0 || run.score > run.best) {
        run.best = run.score;
        try {
          window.localStorage.setItem(BEST_KEY, String(run.score));
        } catch {
          note('score not kept, storage is off');
        }
      }
      return;
    }
    run.mode = MODE_LOST;
    sound.fall();
  }

  function advance(dt) {
    run.tick += 1;
    if (run.mode !== MODE_RUN) return;

    if (run.walker.dead) {
      run.hurt = Math.min(1, run.hurt + dt / 0.45);
      if (run.hurt >= 1) closeRun('lost');
      return;
    }

    run.swing = Math.min(9, run.swing + dt);
    run.sway *= 0.9;
    if (run.lineT > 0) run.lineT -= dt;

    dayClock(dt);
    if (run.mode !== MODE_RUN) return;

    if (run.carryClock > 0) {
      run.carryClock -= dt;
      if (run.carryClock <= 0 && run.walker.carry) {
        run.walker.carry = false;
        note('the block slipped out of your hands');
      }
    }

    run.spells.prune();
    const landed = run.mover.leapStep(run.world, dt);
    if (landed !== null) giveAtGate();

    const wasGrounded = run.walker.ground;
    run.mover.fall(run.world, dt);
    // A drop that was not a leap counts as a hit on the chasm mark.
    const dropped = wasGrounded && !run.walker.ground && !run.walker.dead && !run.walker.leap;
    if (dropped) {
      run.walker.hp = (run.walker.hp ?? CHASM_HP) - 1;
      chasmHit();
      if (run.walker.hp <= 0) run.mover.kill('the mark ran out under the fall');
      return;
    }
    run.settle();
  }

  run.step = advance;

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

  // One key press is one deliberate step; a grounded walker holding a block cannot walk.
  run.walk = (dir) => {
    if (run.mode === MODE_PAUSE) run.mode = MODE_RUN;
    if (run.mode !== MODE_RUN || run.walker.dead || run.walker.leap) return;
    if (run.walker.carry && run.walker.ground) {
      note('put the block down first: dig or lay it');
      return;
    }
    run.mover.step(run.world, dir);
    run.sway = 0.12;
    giveAtGate();
  };

  // Space on the field: leap the chasm ahead, or hop whatever is ahead.
  run.jump = () => {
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
    giveAtGate();
  };

  run.setAim = (cell) => {
    run.aim = cell;
  };
  run.say = note;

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
