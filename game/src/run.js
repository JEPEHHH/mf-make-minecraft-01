// The run: the pillar, the walker, the rune column, the clock and the spells that bend each of them. A
// scene sits behind the title, the play and both end cards, so a screenshot of any card is a real frame
// of the game and never a mock. Everything here is seeded: the same seed and the same moves make the
// same picture.
import { BEST_KEY, BLANK, CARRIED_TIME, CEIL_ROW, CHASM_HP, COLS, DAY_SECONDS, DUSK_SECONDS, GLYPH, GLYPHS_PER_TURN,
  MAX_RUNES, ROWS, RUNE_TIME, SHARD, SLY_EVERY, SPELL_WINDOW, STEP } from './config.js';
import { createWalker } from './player.js';
import { createSpells } from './spells.js';
import { createCamera, GUTTER } from './camera.js';
import { createGoals } from './goals.js';
import { sound } from './audio.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_RUN = 'run';
export const MODE_PAUSE = 'pause';
export const MODE_WIN = 'win';
export const MODE_LOST = 'lost';

// The hero's three pillar kinds each write their own colour, so a player's own blocks never read as
// the pillar's.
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
  };

  function freshWorld(worldSeed, hero) {
    run.world = createWorld(worldSeed);
    run.hero = hero;
    const base = run.world.canBind;
    // A glyph takes hold under the sky, and never in a cell something still hangs under.
    run.world.canBind = (x, y) => base(x, y) && run.world.clearedAbove(x, y);
    const walker = createWalker(hero);
    run.walker = walker.walker;
    run.mover = walker;
    walker.relink(run.world);
    run.spells = createSpells(() => run.tick);
    run.goals = createGoals(run.world, hero);
    run.cam = createCamera();
    run.pan = run.cam.pan(hero);
    run.camX = 0;
    run.heroKind = run.world.footKinds[hero];
  }

  function say(text) {
    run.line = text;
    run.lineT = 1.7;
  }

  // The first standing cell of a column: what a spiral would take.
  function headOf(column) {
    for (let y = CEIL_ROW + 1; y < ROWS; y++) {
      if (run.world.at(column, y) !== BLANK) return y;
    }
    return ROWS - 2;
  }

  // The door the gate stands over: the hero's top standing block.
  function door() {
    for (let y = CEIL_ROW + 1; y < ROWS; y++) {
      const kind = run.world.at(run.hero, y);
      if (kind !== BLANK && kind !== SHARD) return { y, kind };
    }
    return { y: run.world.groundRow[run.hero], kind: run.world.footKinds[run.hero] };
  }

  // A run starts here: a fresh seeded world, the walker on the first pillar, the sun up.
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
    freshWorld(worldSeed, hero ?? worldSeed % COLS);
    run.walker.hp = CHASM_HP;
    // The walker starts on the head of the hero pillar, carrying its own oneicle: the gate's cell is the
    // cell it stands in, and the gate stands open the moment the block leaves the hands.
    run.walker.y = run.world.groundRow[run.hero] - 1;
    run.walker.carry = true;
    run.carryClock = CARRIED_TIME;
    run.night = 0;
    run.world.set(run.hero, run.world.shardRow[run.hero], BLANK);
    run.goals.gate.door = run.walker.y;
    run.mode = MODE_RUN;
    tride();
  };

  // The title scene: the same world, the walker at its head.
  run.toTitle = function toTitle(worldSeed) {
    freshWorld(worldSeed, worldSeed % COLS);
    run.mode = MODE_TITLE;
  };

  run.readBest = function readBest() {
    try {
      run.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      run.best = 0;
    }
  };
  run.readBest();

  function runeCount() {
    return run.spells.list().length;
  }

  // The gate pays from its own head, and only for an empty-handed walker: every oneicle left on the ground
  // by a spiral or a fall waits there, it is never home for free.
  // The gate is the head of the hero pillar. A oneicle brought there is home the moment the walker stands
  // in it empty-handed and does not pick the oneicle back up.
  function tride() {
    if (run.mode !== MODE_RUN || run.walker.dead) return false;
    if (run.walker.x !== run.hero || run.walker.y !== run.goals.door()) return false;
    if (run.walker.carry || runeCount() > 0) return false;
    if (!run.goals.pay(run.walker)) {
      say('a block sits in the gate: lift it out');
      sound.gate();
      return false;
    }
    sound.home();
    run.line = '';
    if (run.goals.remaining <= 0) {
      finish('win');
      return true;
    }
    say('oneicle home, the sun comes back up');
    run.night = 0;
    return true;
  }

  function bind(x, y) {
    const glyph = Math.floor(Math.random() * 8);
    run.world.set(x, y, GLYPH, glyph);
    run.sway = 0.07;
    run.binds += 1;
    return glyph;
  }

  // The oneicle is always painted in the hero's own colour.
  const bindPlain = bind;
  const bindHero = function bindOnHero(x, y) {
    const glyph = bindPlain(x, y);
    if (x === run.hero) run.world.glyphs[x][y] = HERO_GLYPH[run.heroKind];
    return glyph;
  };
  bind = bindHero;
  run.bind = bindHero;

  // Left click: a glyph tile is read into the rune column, a oneicle is picked up, a free cell gets a
  // glyph, a body block is built on, and anything under the sky with nothing to build on is broken.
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
      if (x === run.hero && run.goals.bare() && y === run.goals.door()) say('only glyphs in the door, the gate holds');
      return;
    }
    if (kind === SHARD) {
      run.world.set(x, y, BLANK);
      run.carryClock = CARRIED_TIME;
      say('the oneicle is in hand: carry it home through the gate');
      sound.shard();
      // A picked oneicle leaves a hole; the walker drops one cell and lands on the next block down.
      if (run.walker.x === x && run.walker.y + 1 === y) {
        run.walker.y += 1;
        run.walker.ground = false;
      }
      return;
    }
    if (kind === BLANK) {
      const free = x === run.hero || run.world.canBind(x, y);
      if (!free) {
        say('a glyph only holds in the light of the sky');
        sound.refuse();
        return;
      }
      bind(x, y);
      sound.bind();
      if (x === run.hero && run.goals.door() === y) say('a glyph in the gate: no oneicle comes through');
      return;
    }
    if (run.world.at(x, y - 1) === BLANK) {
      bind(x, y - 1);
      if (x === run.hero && run.goals.door() === y - 1) say('a glyph in the gate: no oneicle comes through');
      sound.bind();
      return;
    }
    dig(x, y);
  };

  // Breaking a block drops whatever stood on it, unless that is the walker itself.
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

  // Right click: the spiral. A oneicle spent for a turn takes the first standing block off a column's
  // head, and the walker cannot touch oneicles any other way.
  run.spiral = function spiral(cell) {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    run.swing = 0;
    if (run.world.chasms[cell.x]) {
      say('scared through, nothing to turn there');
      sound.refuse();
      return;
    }
    const head = headOf(cell.x);
    const kind = run.world.at(cell.x, head);
    if (kind === GLYPH) {
      say('a glyph in the way: read it first');
      sound.refuse();
      return;
    }
    run.spent += 1;
    // A oneicle on a head is dug out as well, so the walker may spiral by the gate's own door.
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

  // Space: cast the word on the head of the rune column, or fizzle the whole column away.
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
        // Open the pillar beside the walker, on the side it faces, else on the other.
        const side = w.x + w.facing;
        for (const column of [side, w.x - w.facing]) {
          if (!run.world.inBounds(column, 0)) continue;
          const head = headOf(column);
          if (run.world.at(column, head) === BLANK && run.world.at(column, head + 1) === BLANK) continue;
          dig(column, head);
          break;
        }
        break;
      }
      case 'mend': {
        // Lift every glyph and oneicle back out of the hero pillar above the gate, top of the pile first,
        // and leave the gate's own cell clear: the pillar comes back as it stood.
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
          } else if (run.world.canCut(w.x, y)) run.world.set(w.x, y, BLANK);
        }
        break;
      case 'plank':
        // A plank laid under the walker now, and the walker holds it up: it may not move until it is set.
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
        tride();
        break;
      case 'quench': {
        if (!run.world.chasms[w.x]) {
          say('no chasm under you');
          break;
        }
        run.world.chasms[w.x] = false;
        run.world.ground[w.x] = true;
        run.world.biteCount[w.x] = 0;
        const bed = headOf(w.x);
        run.world.set(w.x, bed, run.world.footKinds[w.x]);
        w.y = Math.max(CEIL_ROW + 1, bed - 1);
        w.ground = true;
        break;
      }
      default:
        break;
    }
  }

  // The carry: a picked oneicle or a laid plank rides on the walker's head for a while, then slips.
  run.carryOrHold = function carryOrHold() {
    run.walker.carry = true;
    run.carryClock = CARRIED_TIME;
  };

  // A landing settles what the walker stands on: anything but a oneicle under it is a floor, and a block
  // on its head is carried. The oneicle picked up leaves the head cell empty, so it is never a floor.
  run.settle = function settle() {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    const w = run.walker;
    if (!w.ground || w.leap) return;
    const under = w.y + 1;
    const underKind = under < ROWS ? run.world.at(w.x, under) : BLANK;
    if (underKind === BLANK || underKind === GLYPH) run.world.set(w.x, under, run.world.footKinds[w.x]);
  };

  // The clock: the dusk bites two pillars a dusk, the daybreak puts the sun back up.
  function clock(dt) {
    run.time += dt;
    run.night = Math.min(1, run.night + dt / DUSK_SECONDS);
    run.grind -= dt;
    if (run.grind > 0) return;
    run.grind = DUSK_SECONDS + DAY_SECONDS / 2;
    run.night = 0;
    sound.bite();
    for (let i = 0; i < 2; i++) {
      run.rune = (run.rune + 1) % COLS;
      const column = (run.rune * SLY_EVERY + 1) % COLS;
      const result = run.world.bite(column);
      if (result === 'scared') say(`pillar ${column + 1} is scarred through`);
      else if (result === 'ground') say(`dusk: the top of pillar ${column + 1} falls`);
    }
  }

  // The mark under the walker: a chasm takes three blocks of the fall off it before it is out.
  function mark() {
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
    if (landed !== null) tride();
    const wasUp = run.walker.ground;
    run.mover.fall(run.world, dt);
    // The walker never hung in the pillar: a drop that is not a leap is a hit on the mark.
    const leftGround = wasUp && !run.walker.ground && !run.walker.dead && !run.walker.leap;
    if (leftGround) {
      run.walker.hp = (run.walker.hp ?? CHASM_HP) - 1;
      mark();
      if (run.walker.hp <= 0) run.mover.kill('the mark ran out under the fall');
      return;
    }
    // Landing is a settle: a block on the head is carried, a glyph on the ground is a block to stand on.
    run.settle();
  }

  run.step = step;
  run.tickOnce = () => run.spells.prune();

  run.input = function input(act) {
    if (run.mode === MODE_TITLE) {
      if (act.confirm) run.begin((run.seed * 7 + 13) >>> 0);
      return;
    }
    if (run.mode === MODE_WIN || run.mode === MODE_LOST) {
      if (act.confirm) run.begin((run.seed * 7 + 13) >>> 0);
      return;
    }
    if (run.mode === MODE_PAUSE) {
      if (act.pause || act.confirm) run.mode = MODE_RUN;
      return;
    }
    if (run.walker.dead) return;
    if (act.pause) {
      run.mode = MODE_PAUSE;
      return;
    }
    const dir = act.right - act.left;
    if (dir !== 0 && run.walker.ground && !run.walker.leap && !run.walker.carry) {
      run.mover.step(run.world, Math.sign(dir));
      run.sway = 0.12;
      tride();
    }
    if (act.press) run.press();
    if (act.click === 1) run.attack(act.cell);
    if (act.click === 2) run.spiral(act.cell);
  };

  // One held key is one deliberate step, so a tap is a tap.
  run.walk = function walk(dir) {
    if (run.mode !== MODE_RUN || run.walker.dead || run.walker.leap) return;
    if (run.walker.carry) {
      say('put the block down first');
      return;
    }
    run.mover.step(run.world, dir);
    run.sway = 0.12;
    tride();
  };

  run.jump = function jump() {
    if (run.mode !== MODE_RUN || run.walker.dead) return;
    const ahead = run.walker.x + run.walker.facing;
    if (!run.walker.leap && run.world.chasms[ahead]) {
      run.mover.leap(run.world, run.walker.facing);
      sound.leap();
      return;
    }
    // Nothing to leap: the walker hops the one pile in front and steps over it.
    const now = run.walker.y;
    run.mover.step(run.world, run.walker.facing);
    if (run.walker.y <= now) run.mover.land(0);
  };

  run.setAim = function setAim(cell) {
    run.aim = cell;
  };
  run.say = say;

  run.pocketTiles = () => run.goals.pocketTiles;
  return run;
}

// The takes are typed as they are read in config: casts and cells are strings, so a stage never needs a
// cast table here.
export const STAGE_STEP = STEP;
