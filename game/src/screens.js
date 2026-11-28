// The title, pause, win and lost cards, each drawn over a live frame of the spire so a screenshot is
// the game itself. The stager at the bottom replays a shots.json recipe through the real run.
import { BEST_KEY, HERO_COLOUR, TILE, VIEW_H, VIEW_W } from './config.js';
import { MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './run.js';

const FONT = '"Palatino Linotype", Palatino, Georgia, serif';

function card(ctx, w = 560, h = 380) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;

  ctx.fillStyle = 'rgba(10, 7, 5, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#d9ab63';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  // Small brass brackets in the four corners.
  ctx.fillStyle = '#d9ab63';
  const size = 14;
  for (let corner = 0; corner < 4; corner++) {
    const cx = corner % 2 === 0 ? x + 8 : x + w - 8 - size;
    const cy = corner < 2 ? y + 8 : y + h - 8 - size;
    ctx.fillRect(cx, cy, size, 2);
    ctx.fillRect(cx, cy, 2, size);
  }
  return { x, y };
}

function centre(ctx, text, y, size, colour = '#f0dcbc', weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`.trim();
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y);
}

function divider(ctx, y, width = 300) {
  ctx.fillStyle = '#6b5638';
  ctx.fillRect(VIEW_W / 2 - width / 2, y, width, 1);
}

export function drawTitle(ctx, run) {
  const { y } = card(ctx, 620, 404);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9ab63';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('a glyph sandbox in the sealed spire', VIEW_W / 2, y + 34);
  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 62px ${FONT}`;
  ctx.fillText('SANDCIPHER', VIEW_W / 2, y + 104);
  divider(ctx, y + 124, 360);

  ctx.fillStyle = '#e7cfab';
  ctx.font = `17px ${FONT}`;
  [
    'Ten pillars, ten oneicles, one run.',
    'Dig glyphs, spell words, carry the oneicles home.',
    'If the gate is open the sun pays you: keep its door bare.',
  ].forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 160 + i * 26));

  ctx.fillStyle = '#a08a6a';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('left click reads a glyph · SPACE forges a word', VIEW_W / 2, y + 250);
  ctx.fillText('right click spirals a block · a oneicle buys two turns', VIEW_W / 2, y + 274);
  ctx.fillText('the dusk bites two head blocks every three seconds', VIEW_W / 2, y + 298);
  divider(ctx, y + 320, 360);

  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('click or press SPACE to open the spire', VIEW_W / 2, y + 352);
  if (run.best > 0) centre(ctx, `best score ${run.best}`, y + 384, 14, '#a08a6a');
}

export function drawPause(ctx) {
  card(ctx, 420, 200);
  centre(ctx, 'the spire waits', VIEW_H / 2 - 12, 34, HERO_COLOUR, 'bold');
  centre(ctx, 'press P or SPACE to go on', VIEW_H / 2 + 32, 16, '#e7cfab');
}

export function drawWin(ctx, run) {
  const { y } = card(ctx, 560, 300);
  centre(ctx, 'the ring is wound', y + 64, 40, HERO_COLOUR, 'bold');
  centre(ctx, `every oneicle came home in ${Math.floor(run.time / 60)}:${String(Math.floor(run.time % 60)).padStart(2, '0')}`, y + 104, 17);
  centre(ctx, `score ${run.score}   ·   glyphs read ${run.runed}   ·   blocks spent ${run.spent}`, y + 136, 16, '#e7cfab');
  centre(ctx, `best score ${run.best}`, y + 170, 15, '#a08a6a');
  centre(ctx, 'press SPACE for another spire', y + 226, 19, HERO_COLOUR, 'bold');
}

export function drawLost(ctx, run) {
  const { y } = card(ctx, 560, 300);
  centre(ctx, 'the walker is out', y + 64, 40, '#e07b5a', 'bold');
  centre(ctx, run.walker.why, y + 104, 17);
  centre(ctx, `${run.goals.total - run.goals.remaining} of ${run.goals.total} oneicles home · ${run.runed} glyphs read`, y + 136, 16, '#e7cfab');
  centre(ctx, 'press SPACE for another spire', y + 226, 19, HERO_COLOUR, 'bold');
}

export function drawCard(ctx, run) {
  if (run.mode === MODE_TITLE) drawTitle(ctx, run);
  else if (run.mode === MODE_PAUSE) drawPause(ctx);
  else if (run.mode === MODE_WIN) drawWin(ctx, run);
  else if (run.mode === MODE_LOST) drawLost(ctx, run);
}

// Turn a take's "x:y,x:y" list into number pairs.
function cells(text) {
  return (text ?? '')
    .split(',')
    .filter((pair) => /^\d+:\d+$/.test(pair))
    .map((pair) => pair.split(':').map(Number));
}

// Replay a take through the real run: seed and hero, glyphs, dug cells, placed cells, then stand the
// walker on the hero's head and settle it. Nothing is ever applied outside the grid.
export function stageShot(run, take) {
  const runes = (take.runes ?? '').split('').filter((digit) => /^\d$/.test(digit));
  run.begin(take.seed, take.hero);

  const inside = (x, y) => run.world.inBounds(x, y);

  // A shot opens with seven oneicles already home, so it reads as a run in progress.
  run.goals.skip(7);

  for (const digit of runes) run.spells.write(Number(digit));
  for (const [x, y] of cells(take.digs)) if (inside(x, y) && run.world.canCut(x, y)) run.dig(x, y);
  for (const [x, y] of cells(take.places)) if (inside(x, y) && run.world.canBind(x, y)) run.bind(x, y);

  // The walker stands in the thick of it, above the hero's head, with the gate there.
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
