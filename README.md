[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jawaddevisser-coder/makefun-fighting-game-29/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jawaddevisser-coder/makefun-fighting-game-29/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

Kira the Ember Fox vs Bram the Coal Bear, fought in a dusk forest where
embers drift through the trees. Two players, one keyboard, best of three
rounds. Kira is quick with long reach and light hits; Bram is slow, heavy,
and hits like a falling log. Learn the match-up: every move has its own
reach, startup and recovery, and a blocked hit still chips 1 HP.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server — the game makes no network requests). Click **START FIGHT**
or press any key.

| | P1 — Kira (Ember Fox) | P2 — Bram (Coal Bear) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch + Block (hold) | S | ↓ |
| Light attack | F | K |
| Heavy attack | G | L |
| Special attack | H | / |

Click **REMATCH** (or press any key) on the KO screen to fight again.

## Rules

- **Best of 3 rounds** — first to 2 round wins takes the match.
- **Combos** — landing hits in quick succession builds a combo counter;
  later hits in a combo deal scaled-down damage (down to 50%).
- **Block** — hold down to block. A blocked hit deals 1 chip damage.
- **Sudden death** — when both fighters drop to 12 HP or less (or the
  timer ends in a tie), the next hit wins the round.
- **Hitstop** — landed hits freeze the action for a few frames; heavier
  hits freeze longer. **Input buffering** — an attack pressed up to 0.15 s
  early still comes out.
- **Round timer** — 60 seconds per round; the fighter with more HP left
  takes the round when it runs out.

## Sound

All sound is synthesized live with WebAudio — punch thumps, block ticks,
a knockout boom, and a quiet pentatonic loop under the fight. No audio
files are shipped.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `buildDossier`.
- `game/index.html` — the page; loads the scripts below in order.
- `game/src/config.js` — tuning numbers, fighter stats, move data.
- `game/src/input.js` — keyboard + mouse, per-player input buffering.
- `game/src/fighters.js` — fighter state machines (idle, walk, jump,
  block, attack, hitstun, KO).
- `game/src/combat.js` — hit detection, damage scaling, combos, chip
  damage, hitstop, rounds, sudden death.
- `game/src/audio.js` — procedural WebAudio sounds and music.
- `game/src/render.js` — the dusk-forest stage, the fox and bear art,
  HUD, sparks, start and KO screens.
- `game/src/game.js` — the main loop and game states.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged
  from the kit.

## License

MIT — see `LICENSE`.
