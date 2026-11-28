// The cards: the title, the pause, the win and the lost scene. Each one is a drawn scene behind a board,
// so a screenshot is the game itself and never a mock. `stageShot` replays a take's moves so the cover
// screenshots land on real frames.
import { BEST_KEY, HERO_COLOUR, TILE, VIEW_H, VIEW_W } from './config.js';
import { MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './run.js';

const FONT = '"Palatino Linotype", Palatino, Georgia, serif';

function board(ctx, w = 560, h = 380) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(10, 7, 5, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#d9ab63';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#d9ab63';
  [0, 1, 2, 3].forEach((i) => {
    const s = 14;
    const cx = i % 2 === 0 ? x + 8 : x + w - 8 - s;
    const cy = i < 2 ? y + 8 : y + h - 8 - s;
    ctx.fillRect(cx, cy, s, 2);
    ctx.fillRect(cx, cy, 2, s);
  });
  return { x, y };
}

function centre(ctx, text, y, size, colour = '#f0dcbc', weight = '') {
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
  const { x, y } = board(ctx, 620, 404);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9ab63';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('a glyph sandbox in the sealed spire', VIEW_W / 2, y + 34);
  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 62px ${FONT}`;
  ctx.fillText('SANDCIPHER', VIEW_W / 2, y + 104);
  rule(ctx, y + 124, 360);
  ctx.fillStyle = '#e7cfab';
  ctx.font = `17px ${FONT}`;
  ['Ten pillars, ten oneicles, one run.', 'Dig glyphs, spell words, carry the oneicles home.', 'If the gate is open the sun pays you: keep its door bare.'].forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, y + 160 + i * 26);
  });
  ctx.fillStyle = '#a08a6a';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('left click reads a glyph · SPACE forges a word', VIEW_W / 2, y + 250);
  ctx.fillText('right click spirals a block · a oneicle buys two turns', VIEW_W / 2, y + 274);
  ctx.fillText('the dusk bites two head blocks every three seconds', VIEW_W / 2, y + 298);
  rule(ctx, y + 320, 360);
  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('click or press SPACE to open the spire', VIEW_W / 2, y + 352);
  if (run.best > 0) centre(ctx, `best score ${run.best}`, y + 384, 14, '#a08a6a');
  void x;
}

export function drawPause(ctx) {
  board(ctx, 420, 200);
  centre(ctx, 'the spire waits', VIEW_H / 2 - 12, 34, HERO_COLOUR, 'bold');
  centre(ctx, 'press P or SPACE to go on', VIEW_H / 2 + 32, 16, '#e7cfab');
}

export function drawWin(ctx, run) {
  const y = board(ctx, 560, 300).y;
  centre(ctx, 'the ring is wound', y + 64, 40, HERO_COLOUR, 'bold');
  centre(ctx, `every oneicle came home in ${Math.floor(run.time / 60)}:${String(Math.floor(run.time % 60)).padStart(2, '0')}`, y + 104, 17);
  centre(ctx, `score ${run.score}   ·   glyphs read ${run.runed}   ·   blocks spent ${run.spent}`, y + 136, 16, '#e7cfab');
  centre(ctx, `best score ${run.best}`, y + 170, 15, '#a08a6a');
  centre(ctx, 'press SPACE for another spire', y + 226, 19, HERO_COLOUR, 'bold');
}

export function drawLost(ctx, run) {
  const y = board(ctx, 560, 300).y;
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

// The takes: a seed, the hero column, the runes already in the column (one digit a glyph) and the blocks
// mined or placed at a stage cell. The oneicles skipped are already home, so a shot is mid-run.

const CELLS = (text) =>
  (text ?? '')
    .split(',')
    .filter((pair) => /^\d+:\d+$/.test(pair))
    .map((pair) => pair.split(':').map(Number));

export function stageShot(run, take) {
  const mark = (take.runes ?? '').split('').filter((d) => /^\d$/.test(d));
  run.begin(take.seed, take.hero);

  function reach(x, y) {
    // A cell the take names and the shaft actually has, so a take never walks off its own grid.
    if (!run.world.inBounds(x, y)) return false;
    return true;
  }

  // The oneicles are home here: a shot never opens on the three seconds the first one takes.
  run.goals.skip(7);

  for (const d of mark) run.spells.write(Number(d));
  for (const [x, y] of CELLS(take.digs)) if (reach(x, y) && run.world.canCut(x, y)) run.dig(x, y);
  for (const [x, y] of CELLS(take.places)) if (reach(x, y) && run.world.canBind(x, y)) run.bind(x, y);
  // A take walks its hero to the head of its own pillar and settles the landing there, so every shot shows
  // the walker on the place it is fighting for, never at the cracked floor.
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

