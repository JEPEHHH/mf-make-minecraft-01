// Boot, input and the one loop. Keys and clicks are gathered into a single action record a step reads,
// the run advances in fixed 1/60 s steps and the stage paints what is there. `?shot=` stages a take
// instead of running, paints twice and lifts window.__shotReady for a screenshot.
import { STEP, TAKES, VIEW_H, VIEW_W } from './config.js';
import { createRun, MODE_RUN } from './run.js';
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
const paint = createPaint(canvas);
const keys = new Set();
let click = 0;
let clickCell = null;
let lastShot = '';

function cellAt(event) {
  const box = canvas.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * VIEW_W;
  const y = ((event.clientY - box.top) / box.height) * VIEW_H;
  return run.cam.toCell(x, y + run.pan);
}

function onKey(event, down) {
  if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  if (!down) {
    keys.delete(event.code);
    return;
  }
  openAudio();
}

window.addEventListener('keydown', (event) => {
  if (run.mode === 'run' && (event.code === 'ArrowLeft' || event.code === 'KeyA')) run.walk(-1);
  if (run.mode === 'run' && (event.code === 'ArrowRight' || event.code === 'KeyD')) run.walk(1);
  if (run.mode === 'run' && event.code === 'Space' && !event.repeat) run.jump();
  onKey(event, true);
});
window.addEventListener('keyup', (event) => onKey(event, false));

window.addEventListener('pointerdown', (event) => {
  openAudio();
  const cell = cellAt(event);
  run.setAim(cell);
  click = event.button === 0 ? 1 : event.button === 2 ? 2 : 0;
  clickCell = cell;
});
window.addEventListener('pointermove', (event) => run.setAim(cellAt(event)));
window.addEventListener('contextmenu', (event) => event.preventDefault());

function gather() {
  const act = {
    left: keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0,
    right: keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0,
    press: keys.has('Space'),
    pause: keys.has('KeyP'),
    confirm: keys.has('Space') || click === 1,
    aim: clickCell,
    click,
  };
  if (act.press) keys.delete('Space');
  click = 0;
  return act;
}

function paintFrame() {
  paint.drawFrame(run);
  if (run.mode === MODE_RUN) drawHud(paint.ctx, run);
  else drawCard(paint.ctx, run);
}

// A staged shot: the take runs its moves, the stage paints a real frame of it.
function playShot(name) {
  quietAudio(true);
  if (name === 'title') titleShot(run, TAKES.title.seed);
  else stageShot(run, TAKES[name] ?? TAKES.play);
  run.setAim({ x: run.hero, y: Math.max(3, run.world.topRow[run.hero] - 2) });
  let painted = 0;
  const frames = () => {
    paintFrame();
    painted += 1;
    if (painted < 2) requestAnimationFrame(frames);
    else window.__shotReady = true;
  };
  requestAnimationFrame(frames);
}

function foreground() {
  run.readBest();
  const firstSeed = seed;
  let last = performance.now();
  let carry = 0;
  let started = false;
  function frame(now) {
    requestAnimationFrame(frame);
    carry += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const act = gather();
    if (started) {
      run.input(act);
      while (carry >= STEP) {
        run.step(STEP);
        carry -= STEP;
      }
      // The walker keeps its carry while it stands: the countdown only runs once it moves on.
      if (run.walker.carry && run.walker.ground) run.carryClock = Math.max(run.carryClock, 0.1);
    }
    paintFrame();
  }
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && run.mode === MODE_RUN) run.mode = 'pause';
});

const loader = document.getElementById('loader');
if (loader) loader.classList.add('gone');
if (shot) {
  lastShot = shot;
  playShot(shot);
} else {
  run.readBest();
  run.toTitle(seed);
  foreground();
}

export { run };
