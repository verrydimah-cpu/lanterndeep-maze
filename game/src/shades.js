// Shades: drowned wisps that patrol the corridors from depth 3 on.
// A touch drinks lantern oil and knocks the cartographer back — a wrong
// corridor near a shade costs light, time and nerve.

import { SHADE_SPEED, SHADE_OIL_COST } from './config.js';
import { bfsPath, bfsDistances } from './pathfinding.js';
import { isSolidTile, showMessage, addFloater, burstParticles } from './world-state.js';

export function updateShades(state, dt, audio) {
  const player = state.player;
  for (const shade of state.shades) {
    shade.flash = Math.max(0, shade.flash - dt * 2);
    if (!shade.path || shade.pathIndex >= shade.path.length || state.time >= shade.retargetAt) {
      choosePatrolTarget(state, shade);
    }
    const target = shade.path && shade.path[shade.pathIndex];
    if (target) {
      const dx = target.x + 0.5 - shade.x, dy = target.y + 0.5 - shade.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.1) shade.pathIndex++;
      else {
        // Shades drift faster when the lantern is close — they smell the oil.
        const playerDist = Math.hypot(player.x - shade.x, player.y - shade.y);
        const speed = SHADE_SPEED * (playerDist < 5 ? 1.35 : 1);
        shade.x += (dx / dist) * speed * dt;
        shade.y += (dy / dist) * speed * dt;
      }
    }
    // Touch: oil is drunk, knockback, brief mercy invulnerability.
    const touchDist = Math.hypot(player.x - shade.x, player.y - shade.y);
    if (touchDist < 0.62 && state.time >= player.invulnerableUntil) {
      player.invulnerableUntil = state.time + 2;
      state.oil = Math.max(0, state.oil - SHADE_OIL_COST);
      state.shake = Math.min(1, state.shake + 0.7);
      shade.flash = 1;
      const kx = (player.x - shade.x) / (touchDist || 1);
      const ky = (player.y - shade.y) / (touchDist || 1);
      for (let i = 0; i < 8; i++) {
        const nx = player.x + kx * 0.14, ny = player.y + ky * 0.14;
        if (isSolidTile(state, Math.floor(nx), Math.floor(ny))) break;
        player.x = nx; player.y = ny;
      }
      player.path = null;
      audio.shadeHit();
      showMessage(state, 'A shade drinks your lantern oil! −' + SHADE_OIL_COST + ' oil');
      addFloater(state, player.x, player.y - 0.6, '−' + SHADE_OIL_COST + ' OIL', '#b8a6ff');
      burstParticles(state, player.x, player.y, '#b8a6ff', 24, 3);
    }
  }
}

function choosePatrolTarget(state, shade) {
  const grid = state.depth.grid;
  const passable = (x, y) => !isSolidTile(state, x, y, true); // shades slip through gates
  const from = { x: Math.floor(shade.x), y: Math.floor(shade.y) };
  const dist = bfsDistances(grid, from, passable);
  const playerDist = Math.hypot(state.player.x - shade.x, state.player.y - shade.y);
  let goal = null;
  if (playerDist < 7 && Math.random() < 0.55) {
    goal = { x: Math.floor(state.player.x), y: Math.floor(state.player.y) };
  } else {
    // Wander to a tile a good walk away so patrols cross the player's route.
    const candidates = [];
    for (let y = 1; y < grid.h - 1; y++) {
      for (let x = 1; x < grid.w - 1; x++) {
        const d = dist[y * grid.w + x];
        if (d >= 8 && d <= 26) candidates.push({ x, y });
      }
    }
    if (candidates.length) goal = candidates[Math.floor(Math.random() * candidates.length)];
  }
  shade.path = goal ? bfsPath(grid, from, goal, passable) : null;
  shade.pathIndex = 1;
  shade.retargetAt = state.time + 6 + Math.random() * 5;
}
