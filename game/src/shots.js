// Screenshot scenes behind ?shot=start|play|special|end&seed=1.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// short real game looks like — and the same seed always gives the same frame.
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, PHASE_TITLE, World } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 8;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 60;

/** A blank pad the autopilot fills in each step. */
function blankPad() {
  return { left: false, right: false, jump: false, block: false, jab: 0, sweep: 0, special: 0 };
}

/**
 * Steer one fighter. `skill` 0–1: how often it attacks in range, blocks,
 * and jumps. `passive` never attacks — the end scene's loser.
 */
function autopilot(world, me, foe, skill, passive, rng) {
  const pad = blankPad();
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const edge = dist - 84; // distance between the two bodies
  const toward = gap > 0;
  if (passive) {
    // The loser just walks toward the foe and never fights back.
    pad.left = !toward;
    pad.right = toward;
    return pad;
  }
  const walkToward = () => { pad.left = !toward; pad.right = toward; };
  const walkAway = () => { pad.left = toward; pad.right = !toward; };
  // Walk into range, back off when crowded.
  if (edge > 70) walkToward();
  else if (edge < 40 && rng() < 0.3) walkAway();
  // In range: strike, and sometimes jump or block instead.
  if (edge < 130 && rng() < 0.55 * skill) {
    if (edge > 70 && rng() < 0.5) { walkToward(); pad.jab = 6; } // jab while walking in = lunge
    else if (rng() < 0.6) pad.jab = 6;
    else pad.sweep = 6;
  }
  if (rng() < 0.08 * skill) pad.jump = true;
  if (edge < 110 && rng() < 0.12 * skill) pad.block = true;
  if (me.meter >= 100 && rng() < 0.5) pad.special = 6;
  return pad;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen after 5 seconds of idle stage life.
 * play: 26 seconds of both fighters duelling.
 * special: both meters full, then an Echo Burst mid-fight.
 * end: the second fighter passive, so the first knocks it out.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'special' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) world.step([blankPad(), blankPad()]);
    return { screen: SCREEN_TITLE, shot: 'start' };
  }
  // Open the match: step through the intro so the fight is live.
  world.startMatch();
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const steps = Math.floor(limit / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const [a, b] = world.fighters;
    const padA = autopilot(world, a, b, 1, false, world.rng);
    const padB = autopilot(world, b, a, 0.85, name === 'end', world.rng);
    world.step([padA, padB]);
    if (world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END) break;
  }
  if (name === 'special' && world.phase === PHASE_FIGHT) {
    // Now fire the Echo Burst, and catch it half a second later: three
    // ghosts mid-countdown, fresh sparks, meters just spent.
    const [a, b] = world.fighters;
    a.meter = 100;
    b.meter = 100;
    const padA = blankPad();
    padA.special = 6;
    world.step([padA, blankPad()]);
    for (let i = 0; i < 30; i += 1) {
      const [a2, b2] = world.fighters;
      world.step([autopilot(world, a2, b2, 1, false, world.rng), autopilot(world, b2, a2, 0.85, false, world.rng)]);
      if (world.phase !== PHASE_FIGHT) break;
    }
  }
  if (name === 'end') {
    // Step through the round-end banner so the K.O. frame is fully staged.
    for (let i = 0; i < 30 && world.phase === PHASE_ROUND_END; i += 1) {
      world.step([blankPad(), blankPad()]);
    }
  }
  const over = world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, shot: name };
}

export { World, PHASE_TITLE, PHASE_FIGHT };
