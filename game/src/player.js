// The cartographer: smooth continuous movement with wall sliding, click-to-
// walk path following, pickups, gate unlocking and reaching the exit.

import { PLAYER_SPEED, PLAYER_RADIUS, FLASK_OIL } from './config.js';
import { bfsPath } from './pathfinding.js';
import { isSolidTile, gateAt, markExploredAround, showMessage, addFloater, burstParticles } from './world-state.js';

export function setClickDestination(state, tileX, tileY) {
  const player = state.player;
  const start = { x: Math.floor(player.x), y: Math.floor(player.y) };
  const goal = { x: tileX, y: tileY };
  // Path through closed gates only when carrying a key to open them.
  const passable = (x, y) => !isSolidTile(state, x, y, state.keysHeld > 0);
  let path = bfsPath(state.depth.grid, start, goal, passable);
  if (!path) {
    // Clicked a wall or unreachable tile: walk to the nearest reachable neighbour.
    const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [dx, dy] of neighbours) {
      path = bfsPath(state.depth.grid, start, { x: tileX + dx, y: tileY + dy }, passable);
      if (path) break;
    }
  }
  if (path && path.length > 1) {
    player.path = path;
    player.pathIndex = 1;
    state.clickMarker = { x: tileX + 0.5, y: tileY + 0.5, bornAt: state.time };
    return true;
  }
  return false;
}

function collidesAt(state, x, y) {
  const r = PLAYER_RADIUS;
  const corners = [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]];
  return corners.some(([cx, cy]) => isSolidTile(state, Math.floor(cx), Math.floor(cy)));
}

// Try to open a gate the player is pressing against. Returns true if opened.
function tryOpenGateBeside(state, audio) {
  const p = state.player;
  const tx = Math.floor(p.x), ty = Math.floor(p.y);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const gate = gateAt(state, tx + dx, ty + dy);
    if (!gate || gate.opened) continue;
    const dist = Math.hypot(gate.x + 0.5 - p.x, gate.y + 0.5 - p.y);
    if (dist > 1.05) continue;
    if (state.keysHeld > 0) {
      state.keysHeld--;
      gate.opened = true;
      gate.openAnim = 0.0001;
      audio.gateUnlock();
      showMessage(state, 'The Keeper\'s gate grinds open…');
      addFloater(state, gate.x + 0.5, gate.y, 'UNLOCKED', '#ffc857');
      burstParticles(state, gate.x + 0.5, gate.y + 0.5, '#ffc857', 20, 2.6);
      return true;
    }
    if (state.time > (state.lockedRattleAt || 0)) {
      state.lockedRattleAt = state.time + 0.9;
      audio.lockedRattle();
      showMessage(state, 'Locked. A brass key would turn this gate — or find the long way round.');
    }
  }
  return false;
}

export function updatePlayer(state, dt, input, audio, events) {
  const p = state.player;
  let moveX = input.axisX, moveY = input.axisY;
  const manual = moveX !== 0 || moveY !== 0;
  if (manual) p.path = null;

  if (!manual && p.path) {
    const target = p.path[p.pathIndex];
    if (!target) { p.path = null; }
    else {
      const dx = target.x + 0.5 - p.x, dy = target.y + 0.5 - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.09) {
        p.pathIndex++;
        if (p.pathIndex >= p.path.length) p.path = null;
      } else { moveX = dx / dist; moveY = dy / dist; }
    }
  }

  const len = Math.hypot(moveX, moveY);
  p.moving = len > 0.01;
  if (p.moving) {
    moveX /= len; moveY /= len;
    if (Math.abs(moveX) > 0.1) p.facing = moveX > 0 ? 1 : -1;
    const step = PLAYER_SPEED * dt;
    const oldX = p.x, oldY = p.y;
    // Axis-separated movement gives natural corner sliding along walls.
    if (!collidesAt(state, p.x + moveX * step, p.y)) p.x += moveX * step;
    if (!collidesAt(state, p.x, p.y + moveY * step)) p.y += moveY * step;
    const travelled = Math.hypot(p.x - oldX, p.y - oldY);
    state.distanceWalked += travelled;
    state.steps = Math.floor(state.distanceWalked);
    p.walkPhase += travelled * 5.2;
    if (travelled > 0.001 && state.distanceWalked > p.stepSoundAt) {
      p.stepSoundAt = state.distanceWalked + 0.62;
      audio.footstep();
    }
    // Breadcrumb thread: remember the route so backtracking is readable.
    const last = state.trail[state.trail.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 0.45) {
      state.trail.push({ x: p.x, y: p.y });
      if (state.trail.length > 900) state.trail.shift();
    }
  }

  tryOpenGateBeside(state, audio);
  markExploredAround(state, p.x, p.y, 2.2 + 2.6 * (state.oil / 100));
  collectPickups(state, audio);
  checkExitReached(state, events);
}

function collectPickups(state, audio) {
  const p = state.player;
  const near = (item) => !item.taken && Math.hypot(item.x + 0.5 - p.x, item.y + 0.5 - p.y) < 0.62;
  for (const key of state.depth.keys) {
    if (!near(key)) continue;
    key.taken = true;
    state.keysHeld++;
    audio.keyPickup();
    showMessage(state, 'Brass key charted and pocketed. Gates will yield now.');
    addFloater(state, key.x + 0.5, key.y, '+ KEY', '#ffc857');
    burstParticles(state, key.x + 0.5, key.y + 0.5, '#ffc857', 18, 2.4);
  }
  for (const star of state.depth.stars) {
    if (!near(star)) continue;
    star.taken = true;
    state.starsGot++;
    audio.starChime();
    addFloater(state, star.x + 0.5, star.y, '★ CHART-STAR', '#ffe9a8');
    burstParticles(state, star.x + 0.5, star.y + 0.5, '#ffe9a8', 22, 2.8);
  }
  for (const flask of state.depth.flasks) {
    if (!near(flask)) continue;
    flask.taken = true;
    state.oil = Math.min(100, state.oil + FLASK_OIL);
    audio.oilGlug();
    addFloater(state, flask.x + 0.5, flask.y, '+ OIL', '#ffb84d');
    burstParticles(state, flask.x + 0.5, flask.y + 0.5, '#ffb84d', 14, 1.8);
  }
}

function checkExitReached(state, events) {
  const p = state.player;
  const exit = state.depth.exit;
  if (Math.hypot(exit.x + 0.5 - p.x, exit.y + 0.5 - p.y) < 0.55) {
    events.reachedExit = true;
  }
}
