// ECHO FIST — tuning constants. One place for every number the rules use:
// arena size, fighter size, health, damage, reach, timing and colours.
export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 600;
export const ARENA = { left: 90, right: 1190 };
export const GRAVITY = 2100;
export const WALK_SPEED = 250;
export const JUMP_SPEED = 820;
export const FIGHTER = { width: 84, height: 208 };
export const MAX_HP = 100;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
// A ghost strikes again 2 seconds after the hit that spawned it.
export const ECHO_DELAY_FRAMES = 120;
export const ECHO_DAMAGE_SHARE = 0.5;
// Blocking soaks 70% of a hit; a blocked hit can never knock you out.
export const BLOCK_REDUCTION = 0.7;
export const METER_MAX = 100;
export const MOVES = {
  jab:   { damage: 6,  reach: 82,  startup: 4,  active: 3, recover: 9,  hitstop: 4, meter: 9,  advance: 0,   knock: 60 },
  sweep: { damage: 10, reach: 122, startup: 9,  active: 4, recover: 18, hitstop: 5, meter: 12, advance: 0,   knock: 170 },
  lunge: { damage: 8,  reach: 176, startup: 12, active: 4, recover: 16, hitstop: 5, meter: 11, advance: 300, knock: 120 },
};
// Echo Burst (special, needs a full meter): three ghosts at once.
export const SPECIAL = { damage: 8, echoes: 3, delayFrames: 72, meterCost: 100 };
export const COLOURS = {
  p1: '#e8442e', p1Dark: '#8f1f12', p1Glow: '#ff7a5c',
  p2: '#3b6fd4', p2Dark: '#1c2f6e', p2Glow: '#7aa5ff',
  ghost: '#9fd8ff', spark: '#ffd94a', blockSpark: '#8fd0ff',
  ink: '#14101c', paper: '#f3ead8', gold: '#e8b64c',
};
export const FIGHTER_NAMES = ['KURENAI', 'AOI'];
export const FIGHTER_TITLES = ['Cinnabar Spirit', 'Indigo Spirit'];
