// Combat: hitboxes, blocking, knockback, hit sparks — and the echo.
// Every landed hit spawns a ghost at the spot of the hit. Two seconds
// later the ghost strikes again for half the original damage, unless
// the victim has already walked through the ghost's spot (then it
// shatters into a blue spark and deals nothing).
import { BLOCK_REDUCTION, ECHO_DAMAGE_SHARE, ECHO_DELAY_FRAMES, FIGHTER, MAX_HP, MOVES, SPECIAL } from './config.js';
import { gainMeter } from './fighter.js';

export function makeSpark(x, y, kind, rng) {
  return {
    x, y, kind, // 'hit' | 'block' | 'shatter' | 'burst' | 'ko'
    life: kind === 'ko' ? 50 : 18,
    maxLife: kind === 'ko' ? 50 : 18,
    vx: (rng() - 0.5) * 320,
    vy: -140 - rng() * 180,
    size: kind === 'ko' ? 9 : 5,
  };
}

export function stepSpark(spark, dt) {
  spark.life -= 1;
  spark.x += spark.vx * dt;
  spark.y += spark.vy * dt;
  spark.vy += 500 * dt;
}

/** Distance between the fighters' bodies, in pixels (0 when overlapping). */
export function gapBetween(a, b) {
  const aRight = a.x + FIGHTER.width;
  const bRight = b.x + FIGHTER.width;
  return Math.max(0, Math.max(a.x, b.x) - Math.min(aRight, bRight));
}

/**
 * Resolve one active swing against the foe. Returns 'hit' | 'block' | null.
 * `world` carries the sparks list, the hitstop counter and the rng.
 */
export function resolveHit(attacker, defender, world) {
  if (!attacker.move || attacker.hasHit) return null;
  const move = MOVES[attacker.move];
  const reach = move.reach;
  const gap = gapBetween(attacker, defender);
  if (gap > reach) return null;
  if (Math.abs(attacker.y - defender.y) > 60) return null; // jumped clean over it
  attacker.hasHit = true;

  const midX = (attacker.x + defender.x + FIGHTER.width) / 2;
  const midY = defender.y - 130;
  const blocked = defender.blocking && defender.facing === -attacker.facing;
  const damage = blocked ? Math.ceil(move.damage * (1 - BLOCK_REDUCTION)) : move.damage;

  applyDamage(attacker, defender, damage, move, world, midX, midY, blocked);
  return blocked ? 'block' : 'hit';
}

function applyDamage(attacker, defender, damage, move, world, midX, midY, blocked) {
  // A blocked hit can never knock you out.
  defender.hp = Math.max(blocked ? 1 : 0, defender.hp - damage);
  gainMeter(attacker, move.meter);
  gainMeter(defender, blocked ? 4 : 3);
  defender.vx = attacker.facing * move.knock;
  defender.flash = 5;
  if (!blocked && defender.hp > 0) {
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.move = null;
  }
  world.hitstop = move.hitstop;
  world.shake = blocked ? 3 : 6;
  world.sparks.push(makeSpark(midX, midY, blocked ? 'block' : 'hit', world.rng));
  world.sfx(blocked ? 'block' : 'hit');

  if (!blocked) spawnEcho(attacker, defender, midX, midY, move.damage, world);
}

/** Leave a ghost of this hit behind at the spot it landed. */
export function spawnEcho(attacker, defender, x, y, baseDamage, world) {
  const victimCentre = defender.x + FIGHTER.width / 2;
  attacker.echoes.push({
    x, y,
    owner: attacker.index,
    victim: defender.index,
    damage: Math.max(1, Math.round(baseDamage * ECHO_DAMAGE_SHARE)),
    timer: ECHO_DELAY_FRAMES,
    maxTimer: ECHO_DELAY_FRAMES,
    // Which side of the ghost the victim stood on: crossing to the other
    // side is what shatters it, not mere closeness.
    side: victimCentre >= x ? 1 : -1,
    struck: false,
    shattered: false,
  });
  world.echoCount += 1;
}

/** Echo Burst: three ghosts at once, ringing the foe. */
export function echoBurst(attacker, defender, world) {
  const cx = defender.x + FIGHTER.width / 2;
  for (let i = -1; i <= 1; i += 1) {
    const gx = cx + i * 90;
    attacker.echoes.push({
      x: gx,
      y: defender.y - 130,
      owner: attacker.index,
      victim: defender.index,
      damage: SPECIAL.damage,
      timer: SPECIAL.delayFrames,
      maxTimer: SPECIAL.delayFrames,
      side: cx >= gx ? 1 : -1,
      struck: false,
      shattered: false,
    });
  }
  world.echoCount += SPECIAL.echoes;
  world.sparks.push(makeSpark(cx, defender.y - 150, 'burst', world.rng));
  world.sfx('burst');
}

/**
 * Advance every echo one frame. A ghost strikes when its timer runs out —
 * unless the victim has already crossed the ghost's spot, which shatters it.
 */
export function stepEchoes(fighters, world) {
  for (const fighter of fighters) {
    for (const echo of fighter.echoes) {
      if (echo.struck || echo.shattered) continue;
      const victim = fighters[echo.victim];
      const victimCentre = victim.x + FIGHTER.width / 2;
      // The victim walked through the ghost to the other side: it shatters.
      const sideNow = victimCentre >= echo.x ? 1 : -1;
      if (sideNow !== echo.side && echo.timer < echo.maxTimer - 5) {
        echo.shattered = true;
        world.sparks.push(makeSpark(echo.x, echo.y, 'shatter', world.rng));
        world.sfx('shatter');
        continue;
      }
      echo.timer -= 1;
      if (echo.timer <= 0) {
        echo.struck = true;
        const inRange = Math.abs(victimCentre - echo.x) < 130 && Math.abs(victim.y - (echo.y + 130)) < 90;
        if (inRange && victim.hp > 0 && victim.state !== 'ko') {
          const blocked = victim.blocking && victim.facing === -fighter.facing;
          const damage = blocked ? Math.ceil(echo.damage * (1 - BLOCK_REDUCTION)) : echo.damage;
          victim.hp = Math.max(blocked ? 1 : 0, victim.hp - damage);
          gainMeter(fighter, 4);
          victim.flash = 5;
          if (!blocked && victim.hp > 0) {
            victim.state = 'hit';
            victim.stateTime = 0;
            victim.move = null;
          }
          world.hitstop = Math.max(world.hitstop, 4);
          world.sparks.push(makeSpark(echo.x, echo.y, blocked ? 'block' : 'hit', world.rng));
          world.sfx(blocked ? 'block' : 'echo');
        } else {
          // The ghost swung at empty air and fades.
          world.sparks.push(makeSpark(echo.x, echo.y, 'shatter', world.rng));
        }
      }
    }
    // Drop finished ghosts so the list stays short.
    fighter.echoes = fighter.echoes.filter((e) => !e.struck && !e.shattered);
  }
}

/** Is either fighter out of health? */
export function loserOf(fighters) {
  if (fighters[0].hp <= 0) return 0;
  if (fighters[1].hp <= 0) return 1;
  return -1;
}

export { MAX_HP };
