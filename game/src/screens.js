// The four full-screen cards. Each one is painted over a real frame of the spire, so a staged screenshot
// is still the live game. The take stager below replays a shots.json recipe through the actual run.
import { BEST_KEY, HERO_COLOUR, TILE, VIEW_H, VIEW_W } from './config.js';
import { MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './sim/modes.js';

const FONT = '"Palatino Linotype", Palatino, Georgia, serif';
const BRASS = '#d9ab63';
const PARCHMENT = '#e7cfab';

// A dark card with a brass border and four bracket ticks.
function drawCardPlate(ctx, w = 560, h = 380) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;

  ctx.fillStyle = 'rgba(10, 7, 5, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  const arm = 14;
  ctx.fillStyle = BRASS;
  for (let corner = 0; corner < 4; corner++) {
    const cx = corner % 2 === 0 ? x + 8 : x + w - 8 - arm;
    const cy = corner < 2 ? y + 8 : y + h - 8 - arm;
    ctx.fillRect(cx, cy, arm, 2);
    ctx.fillRect(cx, cy, 2, arm);
  }
  return { x, y };
}

function centred(ctx, text, y, size, colour = '#f0dcbc', weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`.trim();
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y);
}

function rule(ctx, y, width = 300) {
  ctx.fillStyle = '#6b5638';
  ctx.fillRect(VIEW_W / 2 - width / 2, y, width, 1);
}

export function drawTitle(ctx, run) {
  const { y } = drawCardPlate(ctx, 620, 404);
  ctx.textAlign = 'center';
  ctx.fillStyle = BRASS;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('a glyph sandbox in the sealed spire', VIEW_W / 2, y + 34);
  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 62px ${FONT}`;
  ctx.fillText('SANDCIPHER', VIEW_W / 2, y + 104);
  rule(ctx, y + 124, 360);

  ctx.fillStyle = PARCHMENT;
  ctx.font = `17px ${FONT}`;
  const pitch = [
    'Ten pillars, ten oneicles, one run.',
    'Dig glyphs, spell words, carry the oneicles home.',
    'If the gate is open the sun pays you: keep its door bare.',
  ];
  pitch.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 160 + i * 26));

  ctx.fillStyle = '#a08a6a';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('left click reads a glyph · SPACE forges a word', VIEW_W / 2, y + 250);
  ctx.fillText('right click spirals a block · a oneicle buys two turns', VIEW_W / 2, y + 274);
  ctx.fillText('the dusk bites two head blocks every three seconds', VIEW_W / 2, y + 298);
  rule(ctx, y + 320, 360);

  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('click or press SPACE to open the spire', VIEW_W / 2, y + 352);
  if (run.best > 0) centred(ctx, `best score ${run.best}`, y + 384, 14, '#a08a6a');
}

export function drawPause(ctx) {
  drawCardPlate(ctx, 420, 200);
  centred(ctx, 'the spire waits', VIEW_H / 2 - 12, 34, HERO_COLOUR, 'bold');
  centred(ctx, 'press P or SPACE to go on', VIEW_H / 2 + 32, 16, PARCHMENT);
}

export function drawWin(ctx, run) {
  const { y } = drawCardPlate(ctx, 560, 300);
  centred(ctx, 'the ring is wound', y + 64, 40, HERO_COLOUR, 'bold');
  centred(ctx, `every oneicle came home in ${Math.floor(run.time / 60)}:${String(Math.floor(run.time % 60)).padStart(2, '0')}`, y + 104, 17);
  centred(ctx, `score ${run.score}   ·   glyphs read ${run.runed}   ·   blocks spent ${run.spent}`, y + 136, 16, PARCHMENT);
  centred(ctx, `best score ${run.best}`, y + 170, 15, '#a08a6a');
  centred(ctx, 'press SPACE for another spire', y + 226, 19, HERO_COLOUR, 'bold');
}

export function drawLost(ctx, run) {
  const { y } = drawCardPlate(ctx, 560, 300);
  centred(ctx, 'the walker is out', y + 64, 40, '#e07b5a', 'bold');
  centred(ctx, run.walker.why, y + 104, 17);
  centred(ctx, `${run.goals.total - run.goals.remaining} of ${run.goals.total} oneicles home · ${run.runed} glyphs read`, y + 136, 16, PARCHMENT);
  centred(ctx, 'press SPACE for another spire', y + 226, 19, HERO_COLOUR, 'bold');
}

export function drawCard(ctx, run) {
  if (run.mode === MODE_TITLE) drawTitle(ctx, run);
  else if (run.mode === MODE_PAUSE) drawPause(ctx);
  else if (run.mode === MODE_WIN) drawWin(ctx, run);
  else if (run.mode === MODE_LOST) drawLost(ctx, run);
}

// Read a "x:y,x:y" list into pairs of numbers, ignoring anything malformed.
function cellPairs(text) {
  return (text ?? '')
    .split(',')
    .filter((pair) => /^\d+:\d+$/.test(pair))
    .map((pair) => pair.split(':').map(Number));
}

// Replay a take on the real run: seed and hero, glyphs, digs, placements, then stand the walker over the
// hero's head and settle it. Nothing is applied outside the grid.
export function stageShot(run, take) {
  const runes = (take.runes ?? '').split('').filter((digit) => /^\d$/.test(digit));
  run.begin(take.seed, take.hero);

  const inside = (x, y) => run.world.inBounds(x, y);

  // Seven oneicles are already home, so the shot reads as a run in progress.
  run.goals.skip(7);

  for (const digit of runes) run.spells.write(Number(digit));
  for (const [x, y] of cellPairs(take.digs)) if (inside(x, y) && run.world.canCut(x, y)) run.dig(x, y);
  for (const [x, y] of cellPairs(take.places)) if (inside(x, y) && run.world.canBind(x, y)) run.bind(x, y);

  // Stand the walker in the thick of it, above the hero's head, with the gate there.
  run.walker.y = run.world.topRow[take.hero] - 1;
  run.walker.ground = true;
  run.goals.gate.door = run.walker.y;
  run.settle();
  run.mode = MODE_RUN;
  run.swing = 0.2;
  run.setAim(null);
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
  run.toTitle(seed);
  run.setAim(null);
  run.mode = MODE_TITLE;
  return run;
}

export const SHOT_MODE = MODE_RUN;
