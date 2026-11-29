// One fighter: position, health, meter, and a small state machine.
// States: idle, walk, jump, block, jab, sweep, lunge, special, hit, ko.
// The fighter never reads the keyboard itself — the world hands it a pad.
import { ARENA, FIGHTER, FLOOR_Y, GRAVITY, JUMP_SPEED, MAX_HP, METER_MAX, MOVES, SPECIAL, WALK_SPEED } from './config.js';

export function makeFighter(index, x, facing) {
  return {
    index,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing, // 1 faces right, -1 faces left
    hp: MAX_HP,
    meter: 0,
    wins: 0,
    state: 'idle',
    stateTime: 0,
    move: null, // the active attack's key in MOVES, while attacking
    hasHit: false, // the active attack already landed this swing
    airborne: false,
    blocking: false,
    flash: 0, // frames of white hit-flash left
    ko: false,
    // Echoes this fighter has spawned (ghosts of its own landed hits).
    echoes: [],
  };
}

/** Put a fighter back at its start spot with full health for a new round. */
export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = FLOOR_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.hp = MAX_HP;
  fighter.meter = 0;
  fighter.state = 'idle';
  fighter.stateTime = 0;
  fighter.move = null;
  fighter.hasHit = false;
  fighter.airborne = false;
  fighter.blocking = false;
  fighter.flash = 0;
  fighter.ko = false;
  fighter.echoes = [];
}

function startMove(fighter, name) {
  fighter.state = name;
  fighter.stateTime = 0;
  fighter.move = name;
  fighter.hasHit = false;
  fighter.blocking = false;
  if (name === 'lunge') fighter.vx = fighter.facing * MOVES.lunge.advance;
}

function totalFrames(name) {
  const move = MOVES[name];
  return move.startup + move.active + move.recover;
}

/** Is the fighter in a state that may start a new action? */
export function canAct(fighter) {
  return fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block';
}

/** Try to start an attack. `toward` is true while holding toward the foe. */
export function tryAttack(fighter, kind, toward) {
  if (!canAct(fighter)) return false;
  if (kind === 'special') {
    if (fighter.meter < SPECIAL.meterCost) return false;
    fighter.meter = 0;
    fighter.state = 'special';
    fighter.stateTime = 0;
    fighter.move = null;
    fighter.blocking = false;
    return true;
  }
  if (kind === 'jab' && toward) { startMove(fighter, 'lunge'); return true; }
  startMove(fighter, kind);
  return true;
}

/** One fixed step of the fighter's own motion and state timers. */
export function stepFighter(fighter, pad, foe, dt) {
  fighter.stateTime += 1;
  if (fighter.flash > 0) fighter.flash -= 1;

  // Face the foe whenever free to move.
  if (canAct(fighter) || fighter.state === 'jump') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  switch (fighter.state) {
    case 'idle':
    case 'walk': {
      const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
      fighter.vx = dir * WALK_SPEED;
      fighter.state = dir !== 0 ? 'walk' : 'idle';
      fighter.blocking = pad.block && !fighter.airborne;
      if (fighter.blocking) fighter.state = 'block';
      if (pad.jump && !fighter.airborne) {
        fighter.vy = -JUMP_SPEED;
        fighter.airborne = true;
        fighter.state = 'jump';
        fighter.blocking = false;
      }
      break;
    }
    case 'block': {
      fighter.vx = 0;
      fighter.blocking = pad.block && !fighter.airborne;
      if (!fighter.blocking) fighter.state = 'idle';
      if (pad.jump && !fighter.airborne) {
        fighter.vy = -JUMP_SPEED;
        fighter.airborne = true;
        fighter.state = 'jump';
        fighter.blocking = false;
      }
      break;
    }
    case 'jump': {
      const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
      fighter.vx = dir * WALK_SPEED;
      break;
    }
    case 'jab':
    case 'sweep':
    case 'lunge': {
      if (fighter.stateTime >= totalFrames(fighter.state)) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
        fighter.move = null;
        fighter.vx = 0;
      }
      break;
    }
    case 'special': {
      // Echo Burst: a short channel, then the ghosts go out.
      if (fighter.stateTime >= 24) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
      }
      break;
    }
    case 'hit': {
      if (fighter.stateTime >= 14) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
      }
      break;
    }
    case 'ko': {
      fighter.vx = 0;
      break;
    }
    default:
      break;
  }

  // Gravity and the floor.
  if (fighter.airborne || fighter.y < FLOOR_Y) {
    fighter.vy += GRAVITY * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= FLOOR_Y) {
      fighter.y = FLOOR_Y;
      fighter.vy = 0;
      fighter.airborne = false;
      if (fighter.state === 'jump') { fighter.state = 'idle'; fighter.stateTime = 0; }
    }
  }

  fighter.x += fighter.vx * dt;
  if (fighter.state === 'lunge') fighter.vx *= 0.86; // lunge decays as it travels
  fighter.x = Math.max(ARENA.left, Math.min(ARENA.right - FIGHTER.width, fighter.x));
}

/** Which phase of the swing is the fighter in: windup, strike or recovery? */
export function movePhase(fighter) {
  if (!fighter.move) return null;
  const move = MOVES[fighter.move];
  const t = fighter.stateTime;
  if (t < move.startup) return 'startup';
  if (t < move.startup + move.active) return 'active';
  return 'recover';
}

/** Gain meter, capped at full. */
export function gainMeter(fighter, amount) {
  fighter.meter = Math.min(METER_MAX, fighter.meter + amount);
}
