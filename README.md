# lanterndeep-maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/verrydimah-cpu/lanterndeep-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/verrydimah-cpu/lanterndeep-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Lanterndeep — The Cartographer's Maze.** You are a lantern-bearing cartographer mapping flooded stone ruins, depth by depth. Seven procedurally generated mazes (15×15 growing to 35×35 cells, recursive backtracker with braided loops) sink below you, and every run is timed and step-counted. Your parchment map inks itself as you explore, a red breadcrumb thread remembers your route, and the glowing cyan EXIT portal — light pillar, beacon ring and all — is always worth finding.

The catch is oil. Your lantern drains as you walk, the light shrinks as it empties, and every wrong turn burns the resource you need to see. Brass keys hidden in dead ends open Keeper gates that block the short route (or walk the long way round), chart-stars reward risky detours, oil flasks refill the lamp, and from depth 3 the shades — drowned wisps that patrol the corridors — drink your oil on touch. A SPACE compass pulse spends 4 oil for a golden arrow toward the exit; the brass compass in the panel leans that way for free. Finish a depth for a 1–3 star rating and a score from time, steps, stars and oil remaining; best times persist between visits.

Controls: WASD / arrow keys walk with smooth wall-sliding, click anywhere to chart a BFS route and walk it, swipe on touch. P pauses, R restarts the depth, H opens help, M mutes the fully synthesized WebAudio soundscape (footsteps, chimes, gate grind, exit fanfare, ambient drone — no audio files). Pure vanilla JavaScript and canvas 2D, ES modules split one job per file under `game/src/`, no libraries, no network requests.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
