// What the run does to the spire: reading, digging, spiralling, settling, the dusk clock, walking,
// jumping, and the fixed step that ties them together. Every function takes the live run.
import {
  BLANK, CARRIED_TIME, CEIL_ROW, CHASM_HP, COLS, DAY_SECONDS, DUSK_SECONDS, GLYPH, ROWS, SHARD,
  SLY_EVERY,
} from '../config.js';
import { sound } from '../audio.js';
import { giveAtGate } from './gate.js';
import { closeRun } from './scoring.js';
import { bindGlyph } from './spawn.js';
import { MODE_PAUSE, MODE_RUN } from './modes.js';

// The first solid cell of a column: what a free spiral would take.
export function headOf(run, column) {
  for (let y = CEIL_ROW + 1; y < ROWS; y++) {
    if (run.world.at(column, y) !== BLANK) return y;
  }
  return ROWS - 2;
}

// Reading a glyph puts it in the book and leaves the cell empty.
function readGlyph(run, x, y) {
  run.spells.write(run.world.glyphAt(x, y));
  run.world.set(x, y, BLANK);
  run.runed += 1;
  sound.rune();
}

// A oneicle comes straight into the hand.
function takeOneicle(run, x, y, note) {
  run.world.set(x, y, BLANK);
  run.carryClock = CARRIED_TIME;
  note('the oneicle is in hand: carry it home through the gate');
  sound.shard();

  // Pulling a oneicle out from under the walker leaves a hole to fall through.
  if (run.walker.x === x && run.walker.y + 1 === y) {
    run.walker.y += 1;
    run.walker.ground = false;
  }
}

// A new glyph in open air, where the light allows it.
function placeGlyph(run, x, y, note) {
  const allowed = x === run.hero || run.world.canBind(x, y);

  if (!allowed) {
    note('a glyph only holds in the light of the sky');
    sound.refuse();
    return;
  }

  bindGlyph(run, x, y);
  sound.bind();
}

// Left click: read a glyph, take a oneicle, place a glyph, or mine the block clicked.
export function attack(run, cell, note) {
  if (run.mode !== MODE_RUN || run.walker.dead) return;
  run.swing = 0;

  const { x, y } = cell;
  if (!run.world.inBounds(x, y)) return;
  if (y <= CEIL_ROW) return;

  const kind = run.world.at(x, y);

  if (kind === GLYPH) {
    readGlyph(run, x, y);
    return;
  }

  if (kind === SHARD) {
    takeOneicle(run, x, y, note);
    return;
  }

  if (kind === BLANK) {
    placeGlyph(run, x, y, note);
    return;
  }

  // Solid with room above: the glyph joins the top. Otherwise the block itself is mined.
  if (run.world.at(x, y - 1) === BLANK) {
    bindGlyph(run, x, y - 1);
    sound.bind();
    return;
  }

  breakBlock(run, x, y);
}

// Remove a block. Whatever sat on it comes down too, and the walker is never crushed by its own dig.
export function breakBlock(run, x, y) {
  const underFeet = run.walker.x === x && run.walker.y - 1 === y;
  run.world.set(x, y, BLANK);

  const above = run.world.at(x, y - 1);
  if (above === GLYPH) {
    breakBlock(run, x, y - 1);
  } else if (above === SHARD) {
    run.world.set(x, y - 1, BLANK);
  }

  if (run.walker.x === x && run.walker.y + 1 === y) run.mover.release();
  else if (underFeet) run.walker.carry = false;

  sound.bite();
}

// Right click: spiral one block off a pillar's head. A oneicle goes with it; a glyph holds the spiral back
// until it has been read.
export function spiral(run, cell, note) {
  if (run.mode !== MODE_RUN || run.walker.dead) return;
  run.swing = 0;

  if (run.world.chasms[cell.x]) {
    note('scared through, nothing to turn there');
    sound.refuse();
    return;
  }

  const head = headOf(run, cell.x);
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

  breakBlock(run, cell.x, head);
  note(`spiral: the head of pillar ${cell.x + 1} comes off`);
}

// Coming to rest solidifies whatever is under the walker.
export function settle(run) {
  if (run.mode !== MODE_RUN || run.walker.dead) return;

  const w = run.walker;
  if (!w.ground || w.leap) return;

  const under = w.y + 1;
  const kind = under < ROWS ? run.world.at(w.x, under) : BLANK;
  if (kind === BLANK || kind === GLYPH) run.world.set(w.x, under, run.world.footKinds[w.x]);
}

// The day clock. When it runs out, two different pillars each lose their highest body block.
export function dayClock(run, dt, note) {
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

    // The arm reaching for that head, for the painter to show while the clock runs down again.
    run.bite = { x: column, y: run.world.topRow[column], at: run.time };
  }
}

// Dropping into a chasm spends its mark.
export function chasmHit(run, note) {
  run.walker.carry = false;
  run.walker.hp = CHASM_HP;
  note('into the chasm: three blocks of the fall until the mark runs out');
}

// One key press is one deliberate step; a grounded walker holding a block cannot walk.
export function walk(run, dir, note) {
  if (run.mode === MODE_PAUSE) run.mode = MODE_RUN;
  if (run.mode !== MODE_RUN || run.walker.dead || run.walker.leap) return;

  if (run.walker.carry && run.walker.ground) {
    note('put the block down first: dig or lay it');
    return;
  }

  run.mover.step(run.world, dir);
  run.sway = 0.12;
  giveAtGate(run, note);
}

// Space on the field: leap the chasm ahead, or hop whatever is ahead.
export function jump(run, note) {
  if (run.mode !== MODE_RUN || run.walker.dead) return;

  const ahead = run.walker.x + run.walker.facing;
  if (!run.walker.leap && run.world.chasms[ahead]) {
    run.walker.carry = false;
    run.mover.leap(run.world, run.walker.facing);
    sound.leap();
    return;
  }

  const heightBefore = run.walker.y;
  run.walker.carry = false;
  run.mover.step(run.world, run.walker.facing);
  if (run.walker.y <= heightBefore) run.mover.land(0);
  giveAtGate(run, note);
}

// One fixed simulation step.
export function advance(run, dt, note) {
  run.tick += 1;
  if (run.mode !== MODE_RUN) return;

  // A dead walker only runs out the hurt wash before the lost card takes over.
  if (run.walker.dead) {
    run.hurt = Math.min(1, run.hurt + dt / 0.45);
    if (run.hurt >= 1) closeRun(run, 'lost', note);
    return;
  }

  run.swing = Math.min(9, run.swing + dt);
  run.sway *= 0.9;
  if (run.lineT > 0) run.lineT -= dt;

  dayClock(run, dt, note);
  if (run.mode !== MODE_RUN) return;

  // A block only stays in the hand for a little while.
  if (run.carryClock > 0) {
    run.carryClock -= dt;

    if (run.carryClock <= 0 && run.walker.carry) {
      run.walker.carry = false;
      note('the block slipped out of your hands');
    }
  }

  run.spells.prune();

  const landed = run.mover.leapStep(run.world, dt);
  if (landed !== null) giveAtGate(run, note);

  const wasGrounded = run.walker.ground;
  run.mover.fall(run.world, dt);

  // A drop that was not a leap counts as a hit on the chasm mark.
  const dropped = wasGrounded && !run.walker.ground && !run.walker.dead && !run.walker.leap;
  if (dropped) {
    run.walker.hp = (run.walker.hp ?? CHASM_HP) - 1;
    chasmHit(run, note);

    if (run.walker.hp <= 0) {
      run.mover.kill('the mark ran out under the fall');
      return;
    }

    return;
  }

  settle(run);
}
