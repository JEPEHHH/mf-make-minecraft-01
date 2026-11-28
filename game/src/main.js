// Boot and the one loop. Input is collected into a small action record, the run advances in fixed
// 1/60 s steps, and the stage paints whatever is there. A `?shot=` query replays a take, paints two
// frames and raises `window.__shotReady` for the screenshot runner.
import { STEP, TAKES, VIEW_H, VIEW_W } from './config.js';
import { createRun, MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './run.js';
import { createPaint } from './paint.js';
import { drawHud } from './hud.js';
import { drawCard, stageShot, titleShot } from './screens.js';
import { openAudio, quietAudio } from './audio.js';

const MAX_FRAME = 0.25;
const canvas = document.getElementById('view');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedArg = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedArg) ? seedArg >>> 0 : Math.floor(Math.random() * 4294967296);

const run = createRun(seed);
// Console handles: useful for debugging, and the screenshot runner uses the same page.
window.__r = run;
window.__ready = false;

const paint = createPaint(canvas);
const keys = new Set();
let click = 0;
let clickCell = null;

// Translate a pointer event into stage pixels and a grid cell.
function point(event) {
  const box = canvas.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * VIEW_W;
  const y = ((event.clientY - box.top) / box.height) * VIEW_H;
  return { x, y, cell: run.cam.toCell(x, y) };
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  keys.add(event.code);
  openAudio();

  if (event.repeat) return;
  if (event.code === 'KeyA' || event.code === 'ArrowLeft') run.walk(-1);
  else if (event.code === 'KeyD' || event.code === 'ArrowRight') run.walk(1);
  else if (event.code === 'Space') {
    if (run.mode === MODE_RUN) run.jump();
    else run.confirm();
  } else if (event.code === 'KeyP') run.input({ pause: true });
});
window.addEventListener('keyup', (event) => keys.delete(event.code));

window.addEventListener('pointerdown', (event) => {
  openAudio();
  const at = point(event);
  run.setAim(at.cell);
  if (event.button === 0) {
    click = 1;
    clickCell = at.cell;
  } else if (event.button === 2) {
    click = 2;
    clickCell = at.cell;
  }
});
window.addEventListener('pointermove', (event) => run.setAim(point(event).cell));
window.addEventListener('contextmenu', (event) => event.preventDefault());

function gather() {
  const action = { click, cell: clickCell };
  click = 0;
  return action;
}

function paintFrame() {
  paint.drawFrame(run);
  if (run.mode === MODE_RUN) drawHud(paint.ctx, run);
  else drawCard(paint.ctx, run);
  window.__ready = !shot;
}

// Stage a take from shots.json: the run performs the recipe and the stage paints its real frame.
function playShot(name) {
  quietAudio(true);
  if (name === 'title') titleShot(run, TAKES.title.seed);
  else stageShot(run, TAKES[name] ?? TAKES.play);

  const head = run.world.topRow[run.hero];
  run.setAim({ x: run.hero, y: Math.max(3, head - 2) });

  let painted = 0;
  const frames = () => {
    paintFrame();
    painted += 1;
    if (painted < 2) requestAnimationFrame(frames);
    else window.__shotReady = true;
  };
  requestAnimationFrame(frames);
}

// The live game loop.
function foreground() {
  run.readBest();
  let last = performance.now();
  let carry = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    carry += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    run.input(gather());
    while (carry >= STEP) {
      run.step(STEP);
      carry -= STEP;
    }
    // A held block does not expire while the walker stands still on it.
    if (run.walker.carry && run.walker.ground) run.carryClock = Math.max(run.carryClock, 0.1);
    paintFrame();
  }
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && run.mode === MODE_RUN) run.mode = MODE_PAUSE;
});

const loader = document.getElementById('loader');
if (loader) loader.classList.add('gone');

if (shot) {
  playShot(shot);
} else {
  run.toTitle(seed);
  foreground();
}

export { run, MODE_TITLE, MODE_WIN, MODE_LOST };
