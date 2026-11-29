// The match: rounds, timer, phases and the win rules.
// Phases: title -> intro -> fight -> roundEnd -> (next round | matchEnd).
// The world owns the fighters, the echoes, the sparks, hitstop and shake,
// and steps everything at a fixed 60 Hz so a seeded run is reproducible.
import { ARENA, FIGHTER, MAX_HP, ROUND_SECONDS, ROUNDS_TO_WIN, VIEW } from './config.js';
import { makeRng } from './random.js';
import { canAct, makeFighter, movePhase, resetFighter, stepFighter, tryAttack } from './fighter.js';
import { echoBurst, loserOf, resolveHit, stepEchoes, stepSpark } from './combat.js';

export const PHASE_TITLE = 'title';
export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const STEP = 1 / 60;
const INTRO_FRAMES = 100;
const ROUND_END_FRAMES = 150;

export class World {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.fighters = [makeFighter(0, 300, 1), makeFighter(1, 896, -1)];
    this.phase = PHASE_TITLE;
    this.phaseTime = 0;
    this.round = 1;
    this.timerFrames = ROUND_SECONDS * 60;
    this.winner = -1; // fighter index, or -1
    this.roundWinner = -1;
    this.sparks = [];
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.echoCount = 0; // ghosts spawned this match (shown on the title screen)
    this.sfx = () => {}; // replaced by the audio module in the browser
    this.frame = 0;
  }

  reset() {
    const fresh = new World(1);
    Object.assign(this, fresh);
    this.rng = makeRng(1);
  }

  startMatch() {
    this.round = 1;
    this.fighters[0].wins = 0;
    this.fighters[1].wins = 0;
    this.echoCount = 0;
    this.beginRound();
  }

  beginRound() {
    resetFighter(this.fighters[0], 300, 1);
    resetFighter(this.fighters[1], 896, -1);
    this.timerFrames = ROUND_SECONDS * 60;
    this.phase = PHASE_INTRO;
    this.phaseTime = 0;
    this.roundWinner = -1;
    this.sparks = [];
    this.hitstop = 0;
    this.slowmo = 0;
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }

  /** One fixed 1/60 s step. `pads` are the two players' input pads. */
  step(pads) {
    this.frame += 1;
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }
    if (this.slowmo > 0) this.slowmo -= 1;
    this.phaseTime += 1;
    if (this.shake > 0) this.shake -= 1;

    for (const spark of this.sparks) stepSpark(spark, STEP);
    this.sparks = this.sparks.filter((s) => s.life > 0);

    if (this.phase === PHASE_INTRO) {
      if (this.phaseTime >= INTRO_FRAMES) {
        this.phase = PHASE_FIGHT;
        this.phaseTime = 0;
        this.sfx('bell');
      }
      return;
    }

    if (this.phase === PHASE_FIGHT) {
      this.timerFrames -= 1;
      const [a, b] = this.fighters;
      this.act(a, pads[0], b);
      this.act(b, pads[1], a);
      const dt = this.slowmo > 0 ? STEP * 0.35 : STEP;
      stepFighter(a, pads[0], b, dt);
      stepFighter(b, pads[1], a, dt);
      if (movePhase(a) === 'active') resolveHit(a, b, this);
      if (movePhase(b) === 'active') resolveHit(b, a, this);
      stepEchoes(this.fighters, this);

      const loser = loserOf(this.fighters);
      if (loser >= 0) return this.endRound(1 - loser, true);
      if (this.timerFrames <= 0) {
        if (a.hp === b.hp) return this.endRound(-1, false); // draw round
        return this.endRound(a.hp > b.hp ? 0 : 1, false);
      }
      return;
    }

    if (this.phase === PHASE_ROUND_END) {
      // The loser lies still while the winner idles; ghosts fade out.
      stepEchoes(this.fighters, this);
      if (this.phaseTime >= ROUND_END_FRAMES) {
        if (this.winner >= 0) {
          this.phase = PHASE_MATCH_END;
          this.phaseTime = 0;
        } else {
          this.round += 1;
          this.beginRound();
        }
      }
      return;
    }
  }

  /** Read one fighter's pad and start whatever action it asks for. */
  act(fighter, pad, foe) {
    if (fighter.ko || !canAct(fighter)) return;
    const toward = (fighter.facing === 1 && pad.right) || (fighter.facing === -1 && pad.left);
    const kind = pad.jab > 0 || pad.sweep > 0 || pad.special > 0
      ? this.takeAttack(pad)
      : null;
    if (!kind) return;
    const started = tryAttack(fighter, kind, toward);
    if (started && kind === 'special') {
      echoBurst(fighter, foe, this);
      this.sfx('burst');
    }
  }

  takeAttack(pad) {
    if (pad.special > 0) { pad.special = 0; return 'special'; }
    if (pad.sweep > 0) { pad.sweep = 0; return 'sweep'; }
    if (pad.jab > 0) { pad.jab = 0; return 'jab'; }
    return null;
  }

  /** Close the round: crown the winner, count the win, slow-mo on a KO. */
  endRound(winner, byKo) {
    this.roundWinner = winner;
    if (winner >= 0) {
      this.fighters[winner].wins += 1;
      this.fighters[1 - winner].ko = true;
      this.fighters[1 - winner].state = 'ko';
      this.fighters[1 - winner].stateTime = 0;
    }
    if (byKo) {
      this.slowmo = 55;
      this.shake = 10;
      this.sfx('ko');
      const loser = this.fighters[1 - winner];
      this.sparks.push({
        x: loser.x + FIGHTER.width / 2, y: loser.y - 120, kind: 'ko',
        life: 50, maxLife: 50, vx: 0, vy: -60, size: 9,
      });
    }
    if (winner >= 0 && this.fighters[winner].wins >= ROUNDS_TO_WIN) {
      this.winner = winner;
    }
    this.phase = PHASE_ROUND_END;
    this.phaseTime = 0;
  }

  /** Rematch from the match-end screen. */
  rematch() {
    this.startMatch();
  }

  /** Snapshot of the numbers a test can compare for determinism. */
  snapshot() {
    return {
      frame: this.frame,
      phase: this.phase,
      round: this.round,
      hp: this.fighters.map((f) => f.hp),
      x: this.fighters.map((f) => Math.round(f.x * 1000) / 1000),
      meter: this.fighters.map((f) => f.meter),
      wins: this.fighters.map((f) => f.wins),
      echoes: this.echoCount,
      sparks: this.sparks.length,
    };
  }
}

export { VIEW, STEP };
