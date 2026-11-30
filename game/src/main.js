// Entry point. It takes the canvas, turns pointer and key events into a tiny action record, advances the
// run in fixed 1/60 s steps, and paints the result. Opening the page with `?shot=` replays a staged take,
// paints two frames, then signals the screenshot runner through `window.__shotReady`.
import { STEP, SETTLE_FRAMES, TAKES, VIEW_H, VIEW_W } from './config.js';
import { createRun } from './sim/loop.js';
import { MODE_LOST, MODE_PAUSE, MODE_RUN, MODE_TITLE, MODE_WIN } from './sim/modes.js';
import { createPaint } from './render/scene.js';
import { drawHud } from './hud.js';
import { drawCard, stageShot, titleShot } from './sim/cards.js';
import { openAudio, quietAudio } from './audio.js';

// No frame may simulate more than a quarter second of catch-up.
const MAX_FRAME = 0.25;

const canvas = document.getElementById('view');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam >>> 0 : Math.floor(Math.random() * 4294967296);

const run = createRun(seed);

// Debug handles, shared with the screenshot runner.
window.__r = run;
window.__ready = false;

const paint = createPaint(canvas);
const heldKeys = new Set();
const pendingClick = { button: 0, cell: null };

// A pointer event in stage pixels, plus the cell under it.
function stagePoint(event) {
  const box = canvas.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * VIEW_W;
  const y = ((event.clientY - box.top) / box.height) * VIEW_H;
  return { x, y, cell: run.cam.toCell(x, y) };
}

// One key press, one action. Space leaps on the field and confirms on a card.
function actOn(code) {
  switch (code) {
    case 'KeyA':
    case 'ArrowLeft':
      run.walk(-1);
      return;

    case 'KeyD':
    case 'ArrowRight':
      run.walk(1);
      return;

    case 'Space':
      if (run.mode === MODE_RUN) run.jump();
      else run.confirm();
      return;

    case 'KeyP':
      run.input({ pause: true });
      return;

    default:
      return;
  }
}

function bindInput() {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();

    heldKeys.add(event.code);
    openAudio();

    if (!event.repeat) actOn(event.code);
  });

  window.addEventListener('keyup', (event) => heldKeys.delete(event.code));

  window.addEventListener('pointerdown', (event) => {
    openAudio();

    const at = stagePoint(event);
    run.setAim(at.cell);

    // The button becomes an action number: 1 to read or build, 2 to spiral.
    if (event.button === 0 || event.button === 2) {
      pendingClick.button = event.button === 0 ? 1 : 2;
      pendingClick.cell = at.cell;
    }
  });

  window.addEventListener('pointermove', (event) => run.setAim(stagePoint(event).cell));
  window.addEventListener('contextmenu', (event) => event.preventDefault());
}

// Read and clear the pending click, so one press becomes one action.
function takeClick() {
  const action = { click: pendingClick.button, cell: pendingClick.cell };
  pendingClick.button = 0;
  return action;
}

function paintFrame() {
  // The stage is 960x640 stage pixels; the canvas takes whatever the served page gives it.
  const width = canvas.parentElement.clientWidth;
  const height = canvas.parentElement.clientHeight;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  run.scale = width / VIEW_W;

  paint.drawFrame(run);

  if (run.mode === MODE_RUN) drawHud(paint.ctx, run);
  else drawCard(paint.ctx, run);

  window.__ready = !shotName;
}

// A live keyboard press can land between two staged paints; the runner asks for one more frame instead.
function repaint() {
  paintFrame();
  window.__shotReady = true;
}

window.__shotRepaint = repaint;

// Stage a take from shots.json: the run performs the recipe, the walker settles onto its bed in whole
// fixed steps, then the stage paints its real frame. The falling and landing are the ones a player sees:
// blocks break under the hammer and the walker drops the blocks it holds into the gap.
function playShot(name) {
  quietAudio(true);

  if (name === 'title') titleShot(run, TAKES.title.seed);
  else {
    stageShot(run, TAKES[name] ?? TAKES.play);

    for (let frame = 0; frame < SETTLE_FRAMES; frame++) run.step(STEP);
  }

  const head = run.world.topRow[run.hero];
  run.setAim({ x: run.hero, y: Math.max(3, head - 2) });

  let painted = 0;

  function paintTwo() {
    paintFrame();
    painted += 1;

    if (painted < 2) requestAnimationFrame(paintTwo);
    else window.__shotReady = true;
  }

  requestAnimationFrame(paintTwo);
}

// The live loop: catch up in whole fixed steps, never more than a quarter second at a time.
function startLoop() {
  run.readBest();

  let previous = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);

    accumulator += Math.min((now - previous) / 1000, MAX_FRAME);
    previous = now;

    run.input(takeClick());
    while (accumulator >= STEP) {
      run.step(STEP);
      accumulator -= STEP;
    }

    // A block held while standing still does not run out of time.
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

bindInput();

if (shotName) {
  playShot(shotName);
} else {
  run.toTitle(seed);
  startLoop();
}

export { run, MODE_TITLE, MODE_WIN, MODE_LOST };
