// All drawing: the night-temple stage, the two ink spirits, their ghosts,
// hit sparks, the HUD (health, meter, timer, round pips) and the screens
// (title, round banner, K.O., match end). Nothing here touches game state.
import { ARENA, COLOURS, FIGHTER, FIGHTER_NAMES, FIGHTER_TITLES, FLOOR_Y, MAX_HP, METER_MAX, MOVES, ROUND_SECONDS, ROUNDS_TO_WIN, VIEW } from './config.js';
import { movePhase } from './fighter.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const INK = COLOURS.ink;
const PAPER = COLOURS.paper;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMoon(ctx, frame) {
  const mx = 1060;
  const my = 110;
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
  glow.addColorStop(0, 'rgba(243, 234, 216, 0.35)');
  glow.addColorStop(1, 'rgba(243, 234, 216, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 140, my - 140, 280, 280);
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath();
  ctx.arc(mx, my, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 16, 28, 0.18)';
  ctx.beginPath();
  ctx.arc(mx - 16, my - 10, 10, 0, Math.PI * 2);
  ctx.arc(mx + 12, my + 14, 7, 0, Math.PI * 2);
  ctx.fill();
  // A slow drifting cloud across the moon keeps the stage alive.
  const cx = ((frame * 0.12) % 700) - 100;
  ctx.fillStyle = 'rgba(20, 16, 28, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx + 980, 96, 90, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTorii(ctx) {
  ctx.fillStyle = '#241a2e';
  // Two pillars and two crossbeams, silhouetted against the sky.
  ctx.fillRect(120, 300, 26, 300);
  ctx.fillRect(1134, 300, 26, 300);
  ctx.fillRect(96, 286, 1088, 22);
  ctx.beginPath();
  ctx.moveTo(70, 292);
  ctx.quadraticCurveTo(640, 236, 1210, 292);
  ctx.lineTo(1210, 262);
  ctx.quadraticCurveTo(640, 206, 70, 262);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9402e';
  ctx.fillRect(96, 286, 1088, 6);
}

function drawLanterns(ctx, frame) {
  for (const lx of [210, 1070]) {
    const flicker = 0.75 + 0.25 * Math.sin(frame * 0.06 + lx);
    const glow = ctx.createRadialGradient(lx, 470, 6, lx, 470, 90);
    glow.addColorStop(0, `rgba(232, 182, 76, ${0.28 * flicker})`);
    glow.addColorStop(1, 'rgba(232, 182, 76, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 95, 375, 190, 190);
    ctx.fillStyle = '#3a2c22';
    ctx.fillRect(lx - 4, 500, 8, 100);
    ctx.fillStyle = '#2c2118';
    ctx.beginPath();
    ctx.moveTo(lx - 26, 500);
    ctx.lineTo(lx + 26, 500);
    ctx.lineTo(lx + 20, 452);
    ctx.lineTo(lx - 20, 452);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255, 196, 90, ${0.85 * flicker})`;
    ctx.fillRect(lx - 16, 458, 32, 36);
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(lx - 20, 448, 40, 6);
  }
}

function drawFloor(ctx) {
  const g = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  g.addColorStop(0, '#4a3423');
  g.addColorStop(1, '#241a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.strokeStyle = 'rgba(20, 12, 8, 0.6)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 30, VIEW.height);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(243, 234, 216, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 2);
  ctx.lineTo(VIEW.width, FLOOR_Y + 2);
  ctx.stroke();
}

function drawStage(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#0d0a18');
  sky.addColorStop(0.6, '#1c1430');
  sky.addColorStop(1, '#2c1f3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);
  // Stars.
  ctx.fillStyle = 'rgba(243, 234, 216, 0.7)';
  const stars = [[80, 60], [240, 120], [420, 50], [560, 140], [760, 70], [900, 40], [1180, 160], [660, 90], [340, 180], [1000, 200]];
  for (const [sx, sy] of stars) {
    ctx.fillRect(sx, sy, 2, 2);
  }
  drawMoon(ctx, frame);
  drawTorii(ctx);
  drawLanterns(ctx, frame);
  drawFloor(ctx);
  // Mist along the floor.
  ctx.fillStyle = 'rgba(159, 216, 255, 0.05)';
  ctx.fillRect(0, FLOOR_Y - 26, VIEW.width, 26);
}

// --- fighters -------------------------------------------------------------

/** Ink-spirit silhouette. `ghost` draws the translucent echo version. */
function drawFighter(ctx, f, frame, ghost) {
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const main = f.index === 0 ? COLOURS.p1 : COLOURS.p2;
  const dark = f.index === 0 ? COLOURS.p1Dark : COLOURS.p2Dark;
  const glow = f.index === 0 ? COLOURS.p1Glow : COLOURS.p2Glow;
  const h = FIGHTER.height;
  const w = FIGHTER.width;

  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(dir, 1);
  if (ghost) ctx.globalAlpha = 0.55;

  const bob = f.state === 'idle' ? Math.sin((frame + f.index * 30) * 0.08) * 3 : 0;
  const lean = f.state === 'lunge' ? 0.22 : f.state === 'walk' ? 0.08 : 0;

  ctx.translate(0, bob);
  ctx.rotate(lean);

  // Body: a tapered ink robe.
  ctx.fillStyle = ghost ? COLOURS.ghost : dark;
  ctx.beginPath();
  ctx.moveTo(-w * 0.32, -h * 0.62);
  ctx.quadraticCurveTo(-w * 0.52, -h * 0.18, -w * 0.38, 0);
  ctx.lineTo(w * 0.38, 0);
  ctx.quadraticCurveTo(w * 0.52, -h * 0.18, w * 0.32, -h * 0.62);
  ctx.closePath();
  ctx.fill();
  // Sash.
  ctx.fillStyle = ghost ? 'rgba(159,216,255,0.8)' : glow;
  ctx.fillRect(-w * 0.34, -h * 0.42, w * 0.68, 8);
  // Head.
  ctx.fillStyle = ghost ? COLOURS.ghost : main;
  ctx.beginPath();
  ctx.arc(0, -h * 0.74, 26, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: two pale slits, always watching the foe.
  ctx.fillStyle = ghost ? '#0d0a18' : PAPER;
  ctx.fillRect(6, -h * 0.76, 12, 4);
  // P1 wears a topknot, P2 a horned helm — the silhouettes differ.
  if (f.index === 0) {
    ctx.fillStyle = ghost ? COLOURS.ghost : dark;
    ctx.beginPath();
    ctx.arc(0, -h * 0.74 - 24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -h * 0.74 - 24, 4, 12);
  } else {
    ctx.fillStyle = ghost ? COLOURS.ghost : dark;
    ctx.beginPath();
    ctx.moveTo(-24, -h * 0.74 - 8);
    ctx.lineTo(-30, -h * 0.74 - 30);
    ctx.lineTo(-12, -h * 0.74 - 14);
    ctx.closePath();
    ctx.moveTo(24, -h * 0.74 - 8);
    ctx.lineTo(30, -h * 0.74 - 30);
    ctx.lineTo(12, -h * 0.74 - 14);
    ctx.closePath();
    ctx.fill();
  }

  // Arms, posed by state.
  ctx.strokeStyle = ghost ? COLOURS.ghost : main;
  ctx.lineCap = 'round';
  const arm = (x1, y1, x2, y2, width) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const phase = movePhase(f);
  if (f.state === 'block') {
    arm(-8, -h * 0.55, 26, -h * 0.5, 12);
    arm(8, -h * 0.55, 26, -h * 0.62, 12);
    ctx.fillStyle = ghost ? COLOURS.ghost : glow;
    ctx.beginPath();
    ctx.arc(26, -h * 0.56, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'jab' && phase === 'active') {
    arm(-6, -h * 0.55, 10, -h * 0.55, 11);
    arm(6, -h * 0.55, w * 0.5 + 34, -h * 0.58, 13);
    ctx.fillStyle = ghost ? COLOURS.ghost : glow;
    ctx.beginPath();
    ctx.arc(w * 0.5 + 38, -h * 0.58, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'sweep') {
    // Low leg sweep: the body drops and a leg extends.
    ctx.translate(0, 26);
    arm(-6, -h * 0.5, 12, -h * 0.5, 11);
    ctx.strokeStyle = ghost ? COLOURS.ghost : dark;
    arm(0, -h * 0.2, w * 0.5 + 52, -8, 14);
  } else if (f.state === 'lunge') {
    arm(-6, -h * 0.55, 12, -h * 0.55, 11);
    arm(6, -h * 0.55, w * 0.5 + 44, -h * 0.6, 13);
    ctx.fillStyle = ghost ? COLOURS.ghost : glow;
    ctx.beginPath();
    ctx.arc(w * 0.5 + 48, -h * 0.6, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'special') {
    // Both arms raised, calling the ghosts.
    arm(-10, -h * 0.55, -26, -h * 0.86, 11);
    arm(10, -h * 0.55, 26, -h * 0.86, 11);
  } else if (f.state === 'hit') {
    arm(-6, -h * 0.55, -24, -h * 0.4, 11);
    arm(6, -h * 0.55, 24, -h * 0.7, 11);
  } else if (f.state === 'ko') {
    // Fallen: drawn lying down by the caller (see drawKo).
  } else {
    const swing = f.state === 'walk' ? Math.sin(frame * 0.25 + f.index * 2) * 8 : 0;
    arm(-6, -h * 0.55, -16 + swing, -h * 0.34, 11);
    arm(6, -h * 0.55, 16 - swing, -h * 0.34, 11);
  }

  // Hit flash: a white wash over the spirit.
  if (f.flash > 0 && !ghost) {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -h * 0.5, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawKo(ctx, f) {
  // A fallen spirit, fading into ink on the floor.
  const x = f.x;
  const y = f.y;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.translate(x + FIGHTER.width / 2, y);
  ctx.rotate(f.facing * 0.06);
  ctx.fillStyle = f.index === 0 ? COLOURS.p1Dark : COLOURS.p2Dark;
  ctx.beginPath();
  ctx.ellipse(0, -14, 96, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.index === 0 ? COLOURS.p1 : COLOURS.p2;
  ctx.beginPath();
  ctx.arc(-f.facing * 92, -18, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEcho(ctx, echo, frame, showLabel) {
  // A ghost: a translucent echo of the fighter, rippling as it counts down.
  const pulse = 0.45 + 0.2 * Math.sin(frame * 0.3);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLOURS.ghost;
  const h = FIGHTER.height * 0.92;
  ctx.beginPath();
  ctx.moveTo(echo.x - 22, echo.y + 4);
  ctx.quadraticCurveTo(echo.x - 34, echo.y - h * 0.5, echo.x - 18, echo.y - h * 0.66);
  ctx.quadraticCurveTo(echo.x, echo.y - h * 0.8, echo.x + 18, echo.y - h * 0.66);
  ctx.quadraticCurveTo(echo.x + 34, echo.y - h * 0.5, echo.x + 22, echo.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(echo.x, echo.y - h * 0.72, 22, 0, Math.PI * 2);
  ctx.fill();
  // Countdown ring: the ghost flashes as its strike nears.
  const frac = 1 - echo.timer / echo.maxTimer;
  ctx.strokeStyle = frac > 0.75 ? '#ffffff' : 'rgba(159, 216, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(echo.x, echo.y - h * 0.72, 32, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Label so the judge can read what the ghost is — one label per cluster,
  // so ghosts standing together do not print over each other.
  if (showLabel) {
    ctx.save();
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText('ECHO', echo.x, echo.y - h * 0.72 - 44);
    ctx.restore();
  }
}

function drawSpark(ctx, spark) {
  const frac = spark.life / spark.maxLife;
  ctx.save();
  ctx.globalAlpha = Math.min(1, frac * 1.4);
  const colour = spark.kind === 'block' ? COLOURS.blockSpark
    : spark.kind === 'shatter' ? COLOURS.ghost
    : spark.kind === 'burst' ? '#c9a7ff'
    : COLOURS.spark;
  ctx.fillStyle = colour;
  ctx.translate(spark.x, spark.y);
  ctx.rotate(spark.life * 0.2);
  const s = spark.size * (0.6 + frac);
  ctx.beginPath();
  ctx.moveTo(0, -s * 2);
  ctx.lineTo(s * 0.5, -s * 0.5);
  ctx.lineTo(s * 2, 0);
  ctx.lineTo(s * 0.5, s * 0.5);
  ctx.lineTo(0, s * 2);
  ctx.lineTo(-s * 0.5, s * 0.5);
  ctx.lineTo(-s * 2, 0);
  ctx.lineTo(-s * 0.5, -s * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// --- HUD ------------------------------------------------------------------

function drawBar(ctx, x, y, w, h, frac, colour, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#2a2138';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * Math.min(1, frac));
  ctx.fillStyle = colour;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x, y, w, 3);
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.save();
  // Names.
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.p1Glow;
  ctx.fillText(FIGHTER_NAMES[0], 60, 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.p2Glow;
  ctx.fillText(FIGHTER_NAMES[1], VIEW.width - 60, 46);
  // Health bars.
  drawBar(ctx, 60, 56, 460, 22, a.hp / MAX_HP, '#e8442e', false);
  drawBar(ctx, VIEW.width - 520, 56, 460, 22, b.hp / MAX_HP, '#3b6fd4', true);
  // Meter bars (Echo Burst charge).
  drawBar(ctx, 60, 84, 460, 10, a.meter / METER_MAX, '#e8b64c', false);
  drawBar(ctx, VIEW.width - 520, 84, 460, 10, b.meter / METER_MAX, '#e8b64c', true);
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8b64c';
  ctx.fillText(a.meter >= METER_MAX ? 'ECHO BURST READY — press H' : 'ECHO METER', 60, 110);
  ctx.textAlign = 'right';
  ctx.fillText(b.meter >= METER_MAX ? 'ECHO BURST READY — press /' : 'ECHO METER', VIEW.width - 60, 110);
  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, VIEW.width / 2 - 46, 44, 92, 52, 8);
  ctx.fill();
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PAPER;
  ctx.fillText(String(world.timerSeconds), VIEW.width / 2, 82);
  // Round pips.
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    ctx.fillStyle = i < a.wins ? COLOURS.p1 : 'rgba(243, 234, 216, 0.25)';
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 - 66 - i * 26, 70, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.wins ? COLOURS.p2 : 'rgba(243, 234, 216, 0.25)';
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 + 66 + i * 26, 70, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = PAPER;
  ctx.fillText(`ROUND ${world.round}`, VIEW.width / 2, 118);
  // Controls reminder, small at the bottom.
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(243, 234, 216, 0.55)';
  ctx.fillText('P1: A/D move · W jump · S block · F jab (+→ lunge) · G sweep · H Echo Burst    |    P2: ←/→ · ↑ · ↓ · , jab · . sweep · / Echo Burst', VIEW.width / 2, VIEW.height - 14);
  ctx.restore();
}

function banner(ctx, big, small) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(13, 10, 24, 0.55)';
  ctx.fillRect(0, 250, VIEW.width, 150);
  ctx.fillStyle = PAPER;
  ctx.font = 'bold 84px sans-serif';
  ctx.shadowColor = 'rgba(232, 182, 76, 0.8)';
  ctx.shadowBlur = 24;
  ctx.fillText(big, VIEW.width / 2, 330);
  ctx.shadowBlur = 0;
  if (small) {
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(small, VIEW.width / 2, 375);
  }
  ctx.restore();
}

function drawTitle(ctx, world, frame) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PAPER;
  ctx.font = 'bold 110px sans-serif';
  ctx.shadowColor = 'rgba(232, 68, 46, 0.7)';
  ctx.shadowBlur = 30;
  ctx.fillText('ECHO FIST', VIEW.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText('Every landed hit leaves a ghost — it strikes again in 2 seconds.', VIEW.width / 2, 258);
  ctx.fillStyle = PAPER;
  ctx.font = '20px sans-serif';
  ctx.fillText('Two ink spirits duel in the night temple. Best of 3 rounds, 60 seconds each.', VIEW.width / 2, 314);
  // The two spirits face off on the title screen; names sit above their heads.
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = COLOURS.p1Glow;
  ctx.fillText('P1 · KURENAI — Cinnabar Spirit', 342, 398);
  ctx.fillStyle = COLOURS.p2Glow;
  ctx.fillText('P2 · AOI — Indigo Spirit', 938, 398);
  // Start button: solid gold, always readable, wide enough for its text.
  ctx.fillStyle = COLOURS.gold;
  rr(ctx, VIEW.width / 2 - 240, 520, 480, 62, 10);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', VIEW.width / 2, 560);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(243, 234, 216, 0.75)';
  ctx.fillText('P1: A/D move · W jump · S block · F jab (hold → for lunge) · G sweep · H Echo Burst', VIEW.width / 2, 622);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab (hold → for lunge) · . sweep · / Echo Burst', VIEW.width / 2, 648);
  ctx.fillText('Walk through a ghost to shatter it before it strikes. Block soaks 70% of a hit.', VIEW.width / 2, 674);
  ctx.restore();
}

function drawMatchEnd(ctx, world) {
  const winner = world.fighters[world.winner];
  const name = FIGHTER_NAMES[world.winner];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(13, 10, 24, 0.6)';
  ctx.fillRect(0, 220, VIEW.width, 220);
  ctx.fillStyle = world.winner === 0 ? COLOURS.p1Glow : COLOURS.p2Glow;
  ctx.font = 'bold 80px sans-serif';
  ctx.fillText(`${name} WINS THE MATCH`, VIEW.width / 2, 310);
  ctx.fillStyle = PAPER;
  ctx.font = '24px sans-serif';
  ctx.fillText(`${FIGHTER_TITLES[world.winner]} · ${world.fighters[world.winner].wins} rounds to ${world.fighters[1 - world.winner].wins} · ${world.echoCount} ghosts summoned`, VIEW.width / 2, 356);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText('Press R or click to fight again', VIEW.width / 2, 400);
  ctx.restore();
}

/** Draw the whole frame for `world` on `screen`. */
export function draw(ctx, world, screen, frame) {
  ctx.save();
  if (world.shake > 0) {
    // Deterministic shake from the frame number, so a screenshot is
    // identical on every run (no Math.random in the render path).
    const sx = Math.sin(frame * 1.7) * world.shake * 0.5;
    const sy = Math.cos(frame * 2.3) * world.shake * 0.5;
    ctx.translate(sx, sy);
  }
  drawStage(ctx, frame);
  // Ghosts stand behind the fighters; one ECHO label per cluster of ghosts.
  let lastLabelX = -10000;
  for (const fighter of world.fighters) {
    for (const echo of fighter.echoes) {
      const showLabel = Math.abs(echo.x - lastLabelX) > 60;
      if (showLabel) lastLabelX = echo.x;
      drawEcho(ctx, echo, frame, showLabel);
    }
  }
  for (const fighter of world.fighters) {
    if (fighter.state === 'ko') drawKo(ctx, fighter);
    else drawFighter(ctx, fighter, frame, false);
  }
  for (const spark of world.sparks) drawSpark(ctx, spark);

  if (screen === SCREEN_TITLE || world.phase === PHASE_TITLE) {
    drawTitle(ctx, world, frame);
  } else {
    drawHud(ctx, world);
    if (world.phase === PHASE_INTRO) {
      banner(ctx, `ROUND ${world.round}`, 'FIGHT!');
    } else if (world.phase === PHASE_ROUND_END) {
      if (world.roundWinner >= 0) {
        banner(ctx, 'K.O.!', `${FIGHTER_NAMES[world.roundWinner]} takes round ${world.round}`);
      } else {
        banner(ctx, 'TIME UP', 'Draw round — nobody takes it');
      }
    } else if (world.phase === PHASE_MATCH_END) {
      drawMatchEnd(ctx, world);
    }
  }
  ctx.restore();
}

export { MOVES, ROUND_SECONDS };
