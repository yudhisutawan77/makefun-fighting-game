# ECHO FIST — every hit leaves a ghost that strikes again

![ECHO FIST](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)
![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yudhisutawan77/makefun-fighting-game/rank.svg)
![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yudhisutawan77/makefun-fighting-game/reward.svg)

A two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) — *Make the best two-player fighting game*.

## The one-sentence mechanic

**Every landed hit leaves a ghost that strikes again 2 seconds later — unless the victim walks through the ghost to shatter it.**

Two ink spirits duel in a night temple: **KURENAI** (cinnabar red) vs **AOI** (indigo blue). Best of 3 rounds, 60 seconds each, 100 HP. Spacing and timing beat button-mashing: a ghost punishes a foe who stands still, and walking through it is a risk that pays off.

## Moves

| Move | Damage | Reach | Notes |
| --- | --- | --- | --- |
| Jab | 6 | short | fast, quick recovery |
| Sweep | 10 | medium | slow recovery, light knockdown |
| Lunge (jab while walking toward) | 8 | long | slow startup, closes distance |
| Block (hold) | soaks 70% | — | a blocked hit can never KO you |
| **Echo Burst** (full meter) | 8 × 3 ghosts | — | three ghosts ring the foe at once |

Meter builds when you land hits, block, or take hits. Every landed hit spawns one echo ghost at the spot of the hit; it strikes again after 2 seconds for half damage — unless the victim crosses its spot first and shatters it.

## Feel

Hitstop on every landed hit, hit sparks and screen shake, a different spark for blocked hits, and slow-motion on a KO. Sound is pure WebAudio synthesis — no audio files, no network.

## Controls

- **P1:** A/D move · W jump · S block · F jab (hold → for lunge) · G sweep · H Echo Burst
- **P2:** ←/→ move · ↑ jump · ↓ block · , jab (hold → for lunge) · . sweep · / Echo Burst
- Click the title-screen button or press Enter to start; R (or click) for a rematch.

## Play it

Serve `game/` with any static server (for example `node serve.ts`, then open http://localhost:8080) and play in desktop Chrome. No build step, no network requests, no external files.

## Files

```
main.ts                  # hand-in: copies game/ + screenshots/ to /output, writes dossier.json
serve.ts                 # tiny static server for local play-testing
LICENSE                  # MIT
game/
  index.html             # canvas 1280x720, loads src/main.js
  src/config.js          # tuning constants: arena, HP, damage, reach, timing, colours
  src/input.js           # keyboard + mouse, P1/P2 mapping, input buffer
  src/fighter.js         # fighter state machine: idle, walk, jump, block, attacks, hit, KO
  src/combat.js          # hitboxes, blocking, knockback, the echo ghosts
  src/world.js           # rounds, timer, phases, win rules
  src/render.js          # night-temple stage, ink spirits, ghosts, sparks, HUD, screens
  src/audio.js           # WebAudio synth: thud, clink, shatter, burst, bell, KO boom
  src/shots.js           # deterministic screenshot scenes (?shot=start|play|special|end)
  src/random.js          # seeded RNG — same seed, same match
  src/main.js            # game loop and wiring
screenshots/             # 4 renders of the game's own code (see shots.js)
vendor/makefun-game.ts   # the kit's dossier library, unchanged
```

Screenshots are real renders of the game's code, staged deterministically with `?shot=start|play|special|end&seed=1` and an autopilot that plays the real rules forward.
