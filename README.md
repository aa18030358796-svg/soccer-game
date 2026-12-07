# Neon Street Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aa18030358796-svg/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aa18030358796-svg/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5-a-side street soccer game under neon lights: RED HAWKS vs BLUE SHARKS, 90 seconds a match, golden-goal overtime when level. Dribble, pass, shoot, tackle — the AI runs your teammates and the opposition, the keeper dives at shots, and the crowd bounces when the ball crosses the line.

## Play it

Open `game/index.html` in a desktop browser. No build step, no network requests — every file the game loads lives under `game/`.

- **Move:** WASD or arrow keys (hold Shift to sprint, stamina drains)
- **Shoot / tackle:** Space — shoot with the ball, slide in without it
- **Pass:** K (or X) to the best-placed teammate
- **Switch player:** click a teammate, or press Tab for the one nearest the ball

First to lead when the 90-second clock runs out wins; level at full time means golden goal — next goal takes the cup.

## Run it

```sh
# serve the game folder with any static server, then open it
python3 -m http.server 8080 --directory game
```

Screenshots live in `screenshots/` (kickoff, mid-match, full time). The hand-in program is `main.ts` (Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards · referral code `51537myh`</sub>
