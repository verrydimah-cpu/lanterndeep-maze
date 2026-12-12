// The whole game state in one plain object, plus save data and depth setup.
// Rendering reads state; input and update mutate it; nothing else owns truth.

import { DEPTHS, SAVE_KEY, START_OIL } from './config.js';
import { generateDepth, TILE_FLOOR } from './maze-generator.js';

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          unlocked: Math.min(DEPTHS.length, Math.max(1, parsed.unlocked || 1)),
          best: parsed.best || {},
          totalScore: parsed.totalScore || 0,
        };
      }
    }
  } catch (err) { /* storage unavailable: play without saving */ }
  return { unlocked: 1, best: {}, totalScore: 0 };
}

export function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* ignore */ }
}

export function createGameState() {
  return {
    screen: 'title',           // title | playing | paused | help | complete | win | dark
    previousScreen: 'title',
    save: loadSave(),
    seed: (Date.now() % 1000000000) >>> 0,
    shotMode: null,            // 'cover' | 'title' | 'deep' | 'win' when ?shot= is present
    frozenTime: null,          // deterministic animation clock for screenshots
    time: 0,                   // global animation clock (seconds)
    depth: null,               // generated depth data (grid, exit, loot...)
    depthIndex: 0,
    player: null,
    shades: [],
    explored: null,            // Uint8Array over tiles: the parchment map fills from this
    trail: [],                 // breadcrumb thread points {x,y} in tile space
    particles: [],
    floaters: [],              // floating pickup labels
    runTime: 0,
    steps: 0,
    distanceWalked: 0,
    oil: START_OIL,
    keysHeld: 0,
    starsGot: 0,
    score: 0,
    compassUntil: -1,
    shake: 0,
    fade: 0,                   // 0 clear .. 1 black, for depth transitions
    fadeTarget: 0,
    message: '',
    messageUntil: 0,
    lastResult: null,
    hoverTile: null,
    clickMarker: null,
  };
}

export function startDepth(state, depthIndex, seed) {
  const depth = generateDepth(depthIndex, seed);
  state.depth = depth;
  state.depthIndex = depthIndex;
  state.player = {
    x: depth.start.x + 0.5, y: depth.start.y + 0.5,
    vx: 0, vy: 0, facing: 1, walkPhase: 0, moving: false,
    path: null, pathIndex: 0, invulnerableUntil: 0, stepSoundAt: 0,
  };
  state.shades = depth.shadeSpawns.map((s, i) => ({
    x: s.x + 0.5, y: s.y + 0.5, path: null, pathIndex: 0,
    retargetAt: i * 0.7, wobble: i * 1.7, flash: 0,
  }));
  state.explored = new Uint8Array(depth.grid.w * depth.grid.h);
  state.trail = [{ x: state.player.x, y: state.player.y }];
  state.particles = [];
  state.floaters = [];
  state.runTime = 0;
  state.steps = 0;
  state.distanceWalked = 0;
  state.oil = START_OIL;
  state.keysHeld = 0;
  state.starsGot = 0;
  state.compassUntil = -1;
  state.shake = 0;
  state.clickMarker = null;
  markExploredAround(state, state.player.x, state.player.y, 4.6);
  return depth;
}

// Fog of war: tiles inside lantern sight become ink on the parchment map.
export function markExploredAround(state, cx, cy, radius) {
  const { grid } = state.depth;
  const x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(grid.w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(grid.h - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= radius * radius) state.explored[y * grid.w + x] = 1;
    }
  }
}

export function exploredFraction(state) {
  if (!state.explored) return 0;
  let seen = 0;
  for (let i = 0; i < state.explored.length; i++) seen += state.explored[i];
  return seen / state.explored.length;
}

export function gateAt(state, x, y) {
  return state.depth.gates.find(g => g.x === x && g.y === y) || null;
}

// Is a tile solid for movement right now? Closed gates are solid until a
// key opens them; pathfinding may optionally treat them as passable.
export function isSolidTile(state, x, y, gatesPassable = false) {
  const { grid } = state.depth;
  if (x < 0 || y < 0 || x >= grid.w || y >= grid.h) return true;
  if (grid.tiles[y * grid.w + x] !== TILE_FLOOR) return true;
  const gate = gateAt(state, x, y);
  if (gate && !gate.opened && !gatesPassable) return true;
  return false;
}

export function showMessage(state, text, seconds = 2.6) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, bornAt: state.time });
}

export function burstParticles(state, x, y, color, count = 16, speed = 2.2) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const v = speed * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 0.6,
      bornAt: state.time, life: 0.7 + Math.random() * 0.5, color,
      size: 0.05 + Math.random() * 0.07,
    });
  }
}
