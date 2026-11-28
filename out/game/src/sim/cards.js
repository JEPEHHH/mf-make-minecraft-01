// The full-screen cards and the staged-take replay. A card is drawn over a real game frame, so a staged
// screenshot still shows the live spire behind the panel. The stager feeds a shots.json recipe through
// the actual run rather than faking a board.
import { HERO_COLOUR, VIEW_H, VIEW_W } from '../config.js';
import { MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './modes.js';

const FACE = '"Palatino Linotype", Palatino, Georgia, serif';
const BRASS = '#d9ab63';
const PARCHMENT = '#e7cfab';
const MUTED = '#a08a6a';
const INK = '#f0dcbc';

// A dark plate with a brass edge and four bracket ticks; returns where its top edge landed.
function plate(ctx, width = 560, height = 380) {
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

  return { left, top };
}

// One centred line.
function caption(ctx, text, y, size, colour = INK, weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FACE}`.trim();
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y);
}

function divider(ctx, y, width = 300) {
  ctx.fillStyle = '#6b5638';
  ctx.fillRect(VIEW_W / 2 - width / 2, y, width, 1);
}

export function drawTitle(ctx, run) {
  const { top } = plate(ctx, 620, 404);
  ctx.textAlign = 'center';

  ctx.fillStyle = BRASS;
  ctx.font = `13px ${FACE}`;
  ctx.fillText('a glyph sandbox in the sealed spire', VIEW_W / 2, top + 34);

  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 62px ${FACE}`;
  ctx.fillText('SANDCIPHER', VIEW_W / 2, top + 104);
  divider(ctx, top + 124, 360);

  ctx.fillStyle = PARCHMENT;
  ctx.font = `17px ${FACE}`;
  const pitch = [
    'Ten pillars, ten oneicles, one run.',
    'Dig glyphs, spell words, carry the oneicles home.',
    'If the gate is open the sun pays you: keep its door bare.',
  ];
  pitch.forEach((line, index) => ctx.fillText(line, VIEW_W / 2, top + 160 + index * 26));

  ctx.fillStyle = MUTED;
  ctx.font = `14px ${FACE}`;
  [
    'left click reads a glyph · SPACE forges a word',
    'right click spirals a block · a oneicle buys two turns',
    'the dusk bites two head blocks every three seconds',
  ].forEach((line, index) => ctx.fillText(line, VIEW_W / 2, top + 250 + index * 24));
  divider(ctx, top + 320, 360);

  ctx.fillStyle = HERO_COLOUR;
  ctx.font = `bold 20px ${FACE}`;
  ctx.fillText('click or press SPACE to open the spire', VIEW_W / 2, top + 352);

  if (run.best > 0) caption(ctx, `best score ${run.best}`, top + 384, 14, MUTED);
}

export function drawPause(ctx) {
  plate(ctx, 420, 200);
  caption(ctx, 'the spire waits', VIEW_H / 2 - 12, 34, HERO_COLOUR, 'bold');
  caption(ctx, 'press P or SPACE to go on', VIEW_H / 2 + 32, 16, PARCHMENT);
}

export function drawWin(ctx, run) {
  const { top } = plate(ctx, 560, 300);

  caption(ctx, 'the ring is wound', top + 64, 40, HERO_COLOUR, 'bold');
  const minutes = Math.floor(run.time / 60);
  const seconds = String(Math.floor(run.time % 60)).padStart(2, '0');
  caption(ctx, `every oneicle came home in ${minutes}:${seconds}`, top + 104, 17);
  caption(ctx, `score ${run.score}   ·   glyphs read ${run.runed}   ·   blocks spent ${run.spent}`, top + 136, 16, PARCHMENT);
  caption(ctx, `best score ${run.best}`, top + 170, 15, MUTED);
  caption(ctx, 'press SPACE for another spire', top + 226, 19, HERO_COLOUR, 'bold');
}

export function drawLost(ctx, run) {
  const { top } = plate(ctx, 560, 300);

  caption(ctx, 'the walker is out', top + 64, 40, '#e07b5a', 'bold');
  caption(ctx, run.walker.why, top + 104, 17);
  caption(
    ctx,
    `${run.goals.total - run.goals.remaining} of ${run.goals.total} oneicles home · ${run.runed} glyphs read`,
    top + 136,
    16,
    PARCHMENT,
  );
  caption(ctx, 'press SPACE for another spire', top + 226, 19, HERO_COLOUR, 'bold');
}

export function drawCard(ctx, run) {
  switch (run.mode) {
    case MODE_TITLE:
      drawTitle(ctx, run);
      break;
    case MODE_PAUSE:
      drawPause(ctx);
      break;
    case MODE_WIN:
      drawWin(ctx, run);
      break;
    case MODE_LOST:
      drawLost(ctx, run);
      break;
    default:
      break;
  }
}

// Read an "x:y,x:y" list into number pairs, ignoring anything malformed.
function coordinatePairs(text) {
  return (text ?? '')
    .split(',')
    .filter((pair) => /^\d+:\d+$/.test(pair))
    .map((pair) => pair.split(':').map(Number));
}

// Replay a take: seed and hero, glyphs, digs, placements, then stand the walker over the hero's head and
// settle it. Nothing outside the grid is applied.
export function stageShot(run, take) {
  const glyphs = (take.runes ?? '').split('').filter((digit) => /^\d$/.test(digit));
  run.begin(take.seed, take.hero);

  const inside = (x, y) => run.world.inBounds(x, y);

  // Seven oneicles are already home, so the shot reads as a run in progress.
  run.goals.skip(7);

  for (const digit of glyphs) run.spells.write(Number(digit));
  for (const [x, y] of coordinatePairs(take.digs)) {
    if (inside(x, y) && run.world.canCut(x, y)) run.dig(x, y);
  }
  for (const [x, y] of coordinatePairs(take.places)) {
    if (inside(x, y) && run.world.canBind(x, y)) run.bind(x, y);
  }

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
