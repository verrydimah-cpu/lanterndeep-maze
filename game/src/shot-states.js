// Deterministic screenshot states (?shot=cover|title|deep|win&seed=N).
// Each stages a real mid-game moment — partly inked map, timer and steps
// counting, exit beacon in frame — with a frozen animation clock so the
// render is identical every time. No editing, just the game itself.

import { startDepth, markExploredAround } from './world-state.js';
import { bfsPath } from './pathfinding.js';
import { isSolidTile } from './world-state.js';
import { depthScore, starRating } from './config.js';

export function parseShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(params.get('seed')) || 7 };
}

// Walk the solution path in the state (not the player): ink the map along
// it, lay the breadcrumb thread, and stand the cartographer at a chosen
// point so the screenshot shows a run genuinely in progress.
function stageAlongSolution(state, fractionFromStart, exploreRadius = 4.4) {
  const path = state.depth.solution;
  const index = Math.max(1, Math.min(path.length - 2, Math.floor(path.length * fractionFromStart)));
  state.trail = [];
  for (let i = 0; i <= index; i += 1) {
    const tile = path[i];
    markExploredAround(state, tile.x + 0.5, tile.y + 0.5, exploreRadius);
    if (i % 2 === 0) state.trail.push({ x: tile.x + 0.5, y: tile.y + 0.5 });
  }
  const here = path[index];
  state.player.x = here.x + 0.5;
  state.player.y = here.y + 0.5;
  state.player.facing = 1;
  state.player.moving = true;
  state.player.walkPhase = 2.2;
  state.trail.push({ x: state.player.x, y: state.player.y });
  state.camera = { x: state.player.x + 0.7, y: state.player.y };
  clampShotCamera(state);
  return index;
}

function clampShotCamera(state) {
  const { grid } = state.depth;
  const halfW = 928 / 46 / 2, halfH = 662 / 46 / 2;
  state.camera.x = Math.min(grid.w - halfW, Math.max(halfW, state.camera.x));
  state.camera.y = Math.min(grid.h - halfH, Math.max(halfH, state.camera.y));
}

// Move a pickup onto a visible floor tile near the player, so the cover
// shows loot worth detouring for. Only used to stage screenshots.
function stagePickupNearPlayer(state, item, dx, dy) {
  if (!item) return;
  for (let ring = 0; ring < 6; ring++) {
    const tx = Math.floor(state.player.x) + dx + ring;
    const ty = Math.floor(state.player.y) + dy;
    if (!isSolidTile(state, tx, ty, true)) {
      item.x = tx; item.y = ty; item.taken = false;
      markExploredAround(state, tx + 0.5, ty + 0.5, 2);
      return;
    }
  }
}

export function applyShotState(state, shot, seed) {
  state.shotMode = shot;
  state.frozenTime = 12.35; // a flattering, fixed animation frame
  state.time = state.frozenTime;
  state.buttons = [];

  if (shot === 'title') {
    state.save = { unlocked: 4, best: { 0: { time: 96, score: 1450 }, 1: { time: 158, score: 1980 }, 2: { time: 231, score: 2640 } }, totalScore: 6070 };
    startDepth(state, 1, seed);
    stageAlongSolution(state, 0.45);
    state.screen = 'title';
    state.runTime = 0; state.steps = 0;
    return;
  }

  if (shot === 'cover') {
    // Depth 3 mid-run: gate opened behind, key in pocket, exit beacon in
    // frame ahead, map partly inked, timer and steps well under way.
    startDepth(state, 2, seed);
    const path = state.depth.solution;
    stageAlongSolution(state, 1 - 9 / path.length, 2.9);
    for (const gate of state.depth.gates) { gate.opened = true; gate.openAnim = 1; }
    state.keysHeld = 1;
    state.starsGot = 2;
    state.depth.stars.slice(0, 2).forEach(s => { s.taken = true; });
    stagePickupNearPlayer(state, state.depth.stars[2], -3, 2);
    stagePickupNearPlayer(state, state.depth.flasks[0], 2, 3);
    state.oil = 74;
    state.runTime = 107;
    state.steps = 238;
    state.distanceWalked = 238;
    state.score = 1450;
    state.message = 'The exit glow is close — chart the last corridor!';
    state.messageUntil = state.time + 99;
    // One shade glinting at the edge of the light.
    if (state.shades[0]) {
      state.shades[0].x = state.player.x - 4.6;
      state.shades[0].y = state.player.y - 2.4;
      if (isSolidTile(state, Math.floor(state.shades[0].x), Math.floor(state.shades[0].y), true)) {
        state.shades[0].x = state.player.x - 3.5;
        state.shades[0].y = state.player.y + 1.5;
      }
    }
    if (state.shades[1]) { state.shades[1].x = state.depth.start.x + 0.5; state.shades[1].y = state.depth.start.y + 0.5; }
    state.screen = 'playing';
    return;
  }

  if (shot === 'deep') {
    // Depth 5: two gates, shades closing in, oil low, compass pulse lit.
    startDepth(state, 4, seed);
    stageAlongSolution(state, 0.52);
    state.keysHeld = 1;
    state.starsGot = 3;
    state.depth.stars.slice(0, 3).forEach(s => { s.taken = true; });
    if (state.depth.gates[0]) { state.depth.gates[0].opened = true; state.depth.gates[0].openAnim = 1; }
    stagePickupNearPlayer(state, state.depth.keys.find(k => !k.taken), 4, -2);
    stagePickupNearPlayer(state, state.depth.stars[3], -4, 3);
    // A still-locked Keeper gate in frame, brass lock glinting.
    const lockedGate = state.depth.gates.find(g => !g.opened);
    if (lockedGate) stagePickupNearPlayer(state, lockedGate, 5, 2);
    state.oil = 34;
    state.runTime = 263;
    state.steps = 512;
    state.distanceWalked = 512;
    state.score = 3900;
    state.compassUntil = state.time + 99;
    state.message = 'A shade drinks your lantern oil! −16 oil';
    state.messageUntil = state.time + 99;
    const offsets = [[3.4, -1.6], [-3.8, 2.2], [5.5, 3.4], [-6, -3.4]];
    state.shades.forEach((shade, i) => {
      const [dx, dy] = offsets[i % offsets.length];
      shade.x = state.player.x + dx;
      shade.y = state.player.y + dy;
      if (isSolidTile(state, Math.floor(shade.x), Math.floor(shade.y), true)) {
        shade.x = state.player.x + dx * 0.6;
        shade.y = state.player.y;
      }
    });
    state.screen = 'playing';
    return;
  }

  if (shot === 'win') {
    startDepth(state, 2, seed);
    stageAlongSolution(state, 0.97);
    state.player.x = state.depth.exit.x + 0.5;
    state.player.y = state.depth.exit.y + 0.5;
    state.camera = { x: state.player.x, y: state.player.y };
    clampShotCamera(state);
    state.oil = 41;
    state.runTime = 184;
    state.steps = 356;
    state.starsGot = 4;
    state.score = 1450;
    state.lastResult = {
      depthIndex: 2,
      time: 184,
      steps: 356,
      stars: 4,
      totalStars: state.depth.stars.length,
      oil: 41,
      explored: 0.63,
      rating: starRating(184, 356, state.depth.parTime, state.depth.parSteps),
      score: depthScore(2, 184, 356, 4, 41),
      isBestTime: true,
    };
    if (state.lastResult.rating < 2) state.lastResult.rating = 2;
    state.screen = 'complete';
    return;
  }

  // Unknown shot name: fall back to a plain title.
  startDepth(state, 0, seed);
  state.screen = 'title';
}

// Kept for staging helpers that need a fresh route (e.g. future shots).
export function routeToExit(state) {
  return bfsPath(
    state.depth.grid,
    { x: Math.floor(state.player.x), y: Math.floor(state.player.y) },
    state.depth.exit,
    (x, y) => !isSolidTile(state, x, y, true),
  );
}
