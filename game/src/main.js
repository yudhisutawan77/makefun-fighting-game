// ECHO FIST — wiring: the game loop, the screens, and the screenshot mode.
// Normal play runs at a fixed 60 Hz with requestAnimationFrame.
// ?shot=start|play|special|end&seed=1 stages one deterministic frame and
// draws it once, so a screenshot is a real render of the game's own code.
import { VIEW } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END, PHASE_TITLE, World } from './world.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const world = new World(seed);
const input = new Input();
const sfx = new Sfx();
world.sfx = (name) => sfx.play(name);
input.attach(canvas);

let screen = SCREEN_TITLE;
let frame = 0;

if (shotName) {
  // Screenshot mode: stage the scene, draw it once, and stop. No audio,
  // no animation, no clock — the frame is identical on every run.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  frame = world.frame;
  draw(ctx, world, screen, frame);
  document.title = `ECHO FIST — ${shotName}`;
} else {
  // --- live play ----------------------------------------------------------
  let last = performance.now();
  let acc = 0;

  function liveFrame(now) {
    requestAnimationFrame(liveFrame);
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25; // tab was in the background
    acc += elapsed;
    input.poll();
    const click = input.takeClick();

    // Title screen: click the button (or Enter) to start.
    if (world.phase === PHASE_TITLE) {
      const startPressed = input.anyKey && input.keys.has('Enter');
      const clickedStart = click && click.y >= 520 && click.y <= 582
        && click.x >= VIEW.width / 2 - 240 && click.x <= VIEW.width / 2 + 240;
      if (startPressed || clickedStart) {
        sfx.unlock();
        world.startMatch();
        input.clearAnyKey();
      }
      frame += 1;
      draw(ctx, world, SCREEN_TITLE, frame);
      return;
    }

    // Match end: R or a click starts a rematch.
    if (world.phase === PHASE_MATCH_END) {
      const again = (input.anyKey && input.keys.has('KeyR')) || click;
      if (again) {
        world.rematch();
        input.clearAnyKey();
      }
      frame += 1;
      draw(ctx, world, SCREEN_OVER, frame);
      return;
    }

    // Fight (and its banners): fixed steps, then draw.
    while (acc >= STEP) {
      acc -= STEP;
      const pads = [input.p1, input.p2];
      world.step(pads);
      frame += 1;
    }
    screen = world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END
      ? SCREEN_OVER : SCREEN_PLAY;
    draw(ctx, world, screen, frame);
  }
  requestAnimationFrame(liveFrame);
}

export { world, screen, PHASE_TITLE, PHASE_INTRO, PHASE_FIGHT, PHASE_ROUND_END, PHASE_MATCH_END };
