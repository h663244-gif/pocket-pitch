// Pocket Pitch boot: canvas loop, fixed-step simulation, buttons, and the
// ?shot= screenshot states. No network requests; no sound; offline only.
// In screenshot mode the staged frame is drawn every frame and the clock
// never advances, so a headless capture is stable and reproducible.

import { AGAIN_BUTTON, START_BUTTON, STEP } from './config.js';
import { createInput, moveVector } from './input.js';
import { drawWorld } from './render.js';
import { createWorld, resetMatch, stepWorld } from './world.js';
import { stageShot } from './shots.js';
import { hashSeed } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
const world = createWorld(hashSeed(`pocket-pitch-${seed}`));
let shotMode = false;
if (shot) {
  stageShot(shot, world, seed);
  shotMode = true;
  // Keep the aim guide short in staged frames: point the cursor just
  // ahead of the ball instead of leaving it at the canvas centre.
  input.mouse.x = world.ball.x + 120;
  input.mouse.y = world.ball.y;
}

let pendingShoot = null;

function inside(point, rect) {
  return point && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function handleButtons() {
  if (input.startPressed) {
    input.startPressed = false;
    if (world.phase === 'title' || world.phase === 'fulltime') resetMatch(world);
    return;
  }
  if (input.clicked) {
    const click = input.clicked;
    input.clicked = null;
    if (world.phase === 'title' && inside(click, START_BUTTON)) {
      resetMatch(world);
      return;
    }
    if (world.phase === 'fulltime' && inside(click, AGAIN_BUTTON)) {
      resetMatch(world);
      return;
    }
    if (world.phase === 'play') {
      // A click during play is a shot toward the clicked point.
      pendingShoot = { x: click.x, y: click.y };
    }
  }
}

let last = performance.now();
let acc = 0;
let frames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleButtons();

  if (!shotMode && world.phase === 'play') {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      const actions = { shoot: false, pass: false };
      if (input.shootPressed) { actions.shoot = true; input.shootPressed = false; }
      if (input.passPressed) { actions.pass = true; input.passPressed = false; }
      let aim = null;
      if (pendingShoot) { aim = pendingShoot; actions.shoot = true; pendingShoot = null; }
      else if (actions.shoot) aim = { x: input.mouse.x, y: input.mouse.y };
      stepWorld(world, STEP, moveVector(input), aim, actions);
      if (world.phase !== 'play') { acc = 0; break; }
    }
    if (input.shootPressed) input.shootPressed = false;
    if (input.passPressed) input.passPressed = false;
  } else if (!shotMode && world.phase === 'goal') {
    // Let the celebration timer run in real time.
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      stepWorld(world, STEP, { x: 0, y: 0 }, null, { shoot: false, pass: false });
      if (world.phase !== 'play') { acc = 0; break; }
    }
  }

  drawWorld(ctx, world, input);
  frames += 1;
  if (frames % 60 === 0 && status) {
    status.textContent = `Pocket Pitch: Crimson ${world.score.red}, Azure ${world.score.blue}, ${world.phase}.`;
  }
}

requestAnimationFrame(frame);
