// The full-screen cards and the staged-take replay. A card is drawn over a real game frame, so even a
// staged screenshot shows the live spire behind the panel. The stager feeds a shots.json recipe through
// the actual run rather than faking a board.
import { COLS, HERO_COLOUR, STEP, VIEW_H, VIEW_W } from '../config.js';
import { MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './modes.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const BRASS = '#d9ab63';
const PARCHMENT = '#e7cfab';
const MUTED = '#a08a6a';
const INK = '#f0dcbc';

// Draw the dark plate with its brass edge and four bracket ticks. Returns the plate's top edge.
function frame(ctx, width = 560, height = 380) {
  const left = (VIEW_W - width) / 2;
  const top = (VIEW_H - height) / 2;

  ctx.fillStyle = 'rgba(10, 7, 5, 0.78)';
  ctx.fillRect(left, top, width, height);

  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.strokeRect(left + 1, top + 1, width - 2, height - 2);

  const arm = 14;
  ctx.fillStyle = BRASS;
  for (let corner = 0; corner < 4; corner++) {
    const cx = corner % 2 === 0 ? left + 8 : left + width - 8 - arm;
    const cy = corner < 2 ? top + 8 : top + height - 8 - arm;
    ctx.fillRect(cx, cy, arm, 2);
    ctx.fillRect(cx, cy, 2, arm);
  }

  return top;
}

// One centred line of text.
function print(ctx, text, y, size, colour = INK, weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y);
}

// A hairline divider across the middle of the card.
function divider(ctx, y, width = 300) {
  ctx.fillStyle = '#6b5638';
  ctx.fillRect(VIEW_W / 2 - width / 2, y, width, 1);
}

export function drawTitle(ctx, run) {
  // The plate hangs from the vault above, so the spire's own foot stays in view underneath it.
  const width = 700;
  const height = 300;
  const left = (VIEW_W - width) / 2;

  const plate = ctx.createLinearGradient(0, 0, 0, height + 24);
  plate.addColorStop(0, 'rgba(10, 7, 5, 0.9)');
  plate.addColorStop(1, 'rgba(10, 7, 5, 0.55)');
  ctx.fillStyle = plate;
  ctx.fillRect(left, 0, width, height + 24);

  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.strokeRect(left + 1, 1, width - 2, height - 2);

  ctx.fillStyle = BRASS;
  for (const [cx, cy] of [[left + 8, 8], [left + width - 22, 8], [left + 8, height - 22], [left + width - 22, height - 22]]) {
    ctx.fillRect(cx, cy, 14, 2);
    ctx.fillRect(cx, cy, 2, 14);
  }

  const top = 0;

  print(ctx, 'a glyph sandbox in the sealed spire', top + 30, 13, BRASS);
  print(ctx, 'SANDCIPHER', top + 94, 60, HERO_COLOUR, 'bold');
  divider(ctx, top + 112, 360);

  const pitch = [
    'Ten pillars. Each summit holds a oneicle.',
    'The dusk eats two summits every three seconds.',
    'Build on your own head and your gate shuts.',
  ];
  pitch.forEach((sentence, index) => print(ctx, sentence, top + 144 + index * 24, 17, PARCHMENT));

  const rules = [
    'right click spirals a summit · SPACE spells with four glyphs',
    'a oneicle pays only at a bare gate',
    'dig past a scar and the whole column drops into the void',
  ];
  rules.forEach((sentence, index) => print(ctx, sentence, top + 218 + index * 21, 13, MUTED));
  divider(ctx, top + 274, 360);

  print(ctx, 'click or press SPACE to open the spire', top + 290 + 8, 20, HERO_COLOUR, 'bold');

  if (run.best > 0) print(ctx, `best score ${run.best}`, VIEW_H - 26, 14, PARCHMENT);
}

export function drawPause(ctx) {
  frame(ctx, 420, 200);
  print(ctx, 'the spire waits', VIEW_H / 2 - 12, 34, HERO_COLOUR, 'bold');
  print(ctx, 'press P or SPACE to go on', VIEW_H / 2 + 32, 16, PARCHMENT);
}

export function drawWin(ctx, run) {
  const top = frame(ctx, 560, 300);

  print(ctx, 'the ring is wound', top + 64, 40, HERO_COLOUR, 'bold');

  const minutes = Math.floor(run.time / 60);
  const seconds = String(Math.floor(run.time % 60)).padStart(2, '0');
  print(ctx, `every oneicle came home in ${minutes}:${seconds}`, top + 104, 17);
  print(ctx, `score ${run.score}   ·   glyphs read ${run.runed}   ·   blocks spent ${run.spent}`, top + 136, 16, PARCHMENT);
  print(ctx, `best score ${run.best}`, top + 170, 15, MUTED);
  print(ctx, 'press SPACE for another spire', top + 226, 19, HERO_COLOUR, 'bold');
}

export function drawLost(ctx, run) {
  const top = frame(ctx, 560, 300);

  print(ctx, 'the walker is out', top + 64, 40, '#e07b5a', 'bold');
  print(ctx, run.walker.why, top + 104, 17);

  const home = run.goals.total - run.goals.remaining;
  print(
    ctx,
    `${home} of ${run.goals.total} oneicles home · ${run.runed} glyphs read`,
    top + 136,
    16,
    PARCHMENT,
  );
  print(ctx, 'press SPACE for another spire', top + 226, 19, HERO_COLOUR, 'bold');
}

export function drawCard(ctx, run) {
  if (run.mode === MODE_TITLE) drawTitle(ctx, run);
  else if (run.mode === MODE_PAUSE) drawPause(ctx);
  else if (run.mode === MODE_WIN) drawWin(ctx, run);
  else if (run.mode === MODE_LOST) drawLost(ctx, run);
}

// Read an "x:y,x:y" list into number pairs, ignoring anything malformed.
function parsePairs(text) {
  const pairs = [];

  for (const token of (text ?? '').split(',')) {
    if (/^\d+:\d+$/.test(token)) pairs.push(token.split(':').map(Number));
  }

  return pairs;
}

// Replay a take: seed and hero, glyphs, digs, placements, then stand the walker over the hero's head and
// settle it. Nothing outside the grid is applied. `eyes` aims the last placement, `pose` sets the facing,
// `swing` unpauses the hammer and `bite` arms the dusk's next bite.
export function stageShot(run, take) {
  const glyphs = (take.runes ?? '').split('').filter((digit) => /^\d$/.test(digit));
  run.begin(take.seed, take.hero);

  const inside = (x, y) => run.world.inBounds(x, y);

  // Seven oneicles are already home, so the shot reads as a run in progress.
  run.goals.skip(7);

  for (const digit of glyphs) run.spells.write(Number(digit));

  for (const [x, y] of parsePairs(take.digs)) {
    if (inside(x, y) && run.world.canCut(x, y)) run.dig(x, y);
  }

  for (const [x, y] of parsePairs(take.places)) {
    if (inside(x, y) && run.world.canBind(x, y)) run.bind(x, y);
  }

  // Sprigs: glyphs the walker bound into the air above other summits.
  for (const [x, y] of parsePairs(take.sprigs)) {
    if (inside(x, y) && run.world.canBind(x, y)) run.bind(x, y);
  }

  const eyes = parsePairs(take.eyes);
  if (eyes.length > 0) run.setAim({ x: eyes[0][0], y: eyes[0][1] });

  // Stand the walker in the thick of it, above the hero's head, with the gate there.
  run.walker.y = run.world.topRow[take.hero] - 1;
  run.walker.ground = true;
  run.goals.gate.door = (take.gatesTo ?? run.hero) === run.hero ? run.walker.y : run.goals.door();
  run.settle();
  run.mode = MODE_RUN;
  run.swing = take.swing ? 0.2 : 9;
  run.walker.carry = Boolean(take.carry);
  run.walker.facing = take.facing ?? 1;
  run.setAim(null);

  if (take.bite !== undefined) run.bite = { x: take.bite, y: run.world.topRow[take.bite], at: 0 };
  if (take.line) run.say(take.line);

  if (take.lost) {
    run.walker.why = take.lost;
    run.walker.dead = true;
    run.hurt = 1;
    run.mode = MODE_LOST;
  }

  return run;
}

export function titleShot(run, seed) {
  run.begin(seed, seed % COLS);

  // The cover is a spire mid-dusk: two arms already reaching, the walker at the foot of the gate.
  run.tick = 240;
  run.night = 0.55;
  run.grind = 1.4;
  run.bite = { x: 2, y: run.world.topRow[2], at: 0 };
  run.walker.facing = 1;

  // A few small heads are already spent, so the scars and the blooms both read on the cover.
  for (const column of [4, 7]) run.world.bite(column);

  for (let frame = 0; frame < 24; frame++) run.step(STEP);

  run.setAim(null);
  run.mode = MODE_TITLE;
  return run;
}

export const SHOT_MODE = MODE_RUN;
