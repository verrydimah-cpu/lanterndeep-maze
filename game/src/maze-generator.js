// Procedural ruin generation: recursive-backtracker maze, braided loops,
// then exit / gates / keys / chart-stars / oil flasks placed by BFS distance
// so every tool genuinely changes the route you have to walk.

import { DEPTHS } from './config.js';
import { makeRng, hashSeed } from './seeded-random.js';
import { bfsDistances, bfsPath, deadEndTiles, farthestTile, tileIndex, DIRS } from './pathfinding.js';

export const TILE_WALL = 1;
export const TILE_FLOOR = 0;

export function generateDepth(depthIndex, seed) {
  const spec = DEPTHS[depthIndex];
  const rng = makeRng(hashSeed(seed, depthIndex * 7919 + 13));
  const cells = spec.cells;
  const w = cells * 2 + 1;
  const h = cells * 2 + 1;
  const tiles = new Uint8Array(w * h).fill(TILE_WALL);
  const grid = { w, h, tiles };

  carveMaze(grid, cells, rng);
  braidLoops(grid, cells, spec.braid, rng);

  const start = { x: 1, y: 1 };
  const floorPass = (x, y) => tiles[y * w + x] === TILE_FLOOR;
  const distFromStart = bfsDistances(grid, start, floorPass);
  const far = farthestTile(grid, distFromStart);
  const exit = far.tile;
  const solution = bfsPath(grid, start, exit, floorPass) || [start, exit];

  const used = new Set([start.x + ',' + start.y, exit.x + ',' + exit.y]);
  const gates = placeGates(grid, solution, spec.gates, used);
  const keys = placeKeys(grid, start, gates, used, rng);
  const stars = placeLoot(grid, start, distFromStart, spec.stars, used, rng, true);
  const flasks = placeLoot(grid, start, distFromStart, spec.flasks, used, rng, false);
  const shadeSpawns = placeShadeSpawns(grid, distFromStart, far.distance, spec.shades, rng);

  return {
    depthIndex, spec, grid, start, exit, solution,
    gates, keys, stars, flasks, shadeSpawns,
    parSteps: solution.length,
    parTime: solution.length / 3.1 + spec.gates * 14,
    seed,
  };
}

// Classic recursive backtracker over the cell lattice (iterative stack).
function carveMaze(grid, cells, rng) {
  const { w, tiles } = grid;
  const visited = new Uint8Array(cells * cells);
  const stack = [[0, 0]];
  visited[0] = 1;
  tiles[1 * w + 1] = TILE_FLOOR;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cells || ny >= cells) continue;
      if (!visited[ny * cells + nx]) options.push([nx, ny, dx, dy]);
    }
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = rng.pick(options);
    tiles[(cy * 2 + 1 + dy) * w + (cx * 2 + 1 + dx)] = TILE_FLOOR; // knock the wall between
    tiles[(ny * 2 + 1) * w + (nx * 2 + 1)] = TILE_FLOOR;
    visited[ny * cells + nx] = 1;
    stack.push([nx, ny]);
  }
}

// Braiding: knock extra walls at dead ends so loops exist and a wrong turn
// is a detour with a price, not always a full backtrack.
function braidLoops(grid, cells, braidChance, rng) {
  const { w, tiles } = grid;
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const x = cx * 2 + 1, y = cy * 2 + 1;
      let open = 0;
      for (const [dx, dy] of DIRS) if (tiles[(y + dy) * w + (x + dx)] === TILE_FLOOR) open++;
      if (open !== 1 || !rng.chance(braidChance)) continue;
      const knockable = DIRS.filter(([dx, dy]) => {
        const bx = x + dx * 2, by = y + dy * 2;
        return bx > 0 && by > 0 && bx < w - 1 && by < grid.h - 1 &&
          tiles[(y + dy) * w + (x + dx)] === TILE_WALL && tiles[by * w + bx] === TILE_FLOOR;
      });
      if (knockable.length) {
        const [dx, dy] = rng.pick(knockable);
        tiles[(y + dy) * w + (x + dx)] = TILE_FLOOR;
      }
    }
  }
}

// Locked gates sit ON the shortest route to the exit: open one with a key,
// or walk the long way round through the braided loops.
function placeGates(grid, solution, count, used) {
  const gates = [];
  if (!count) return gates;
  const fractions = count === 1 ? [0.58] : count === 2 ? [0.42, 0.74] : [0.34, 0.58, 0.8];
  for (const f of fractions) {
    let i = Math.floor(solution.length * f);
    // Prefer a corridor tile (odd coordinate sum) so the gate fills a doorway.
    while (i < solution.length - 4 && (solution[i].x + solution[i].y) % 2 === 0) i++;
    const tile = solution[Math.min(i, solution.length - 3)];
    const key = tile.x + ',' + tile.y;
    if (used.has(key)) continue;
    used.add(key);
    gates.push({ x: tile.x, y: tile.y, opened: false, openAnim: 0 });
  }
  return gates;
}

// Each key hides in a dead end reachable without opening its own gate,
// so fetching it is a deliberate detour that costs oil and time.
function placeKeys(grid, start, gates, used, rng) {
  const keys = [];
  const { w, tiles } = grid;
  gates.forEach((gate, gi) => {
    const blocked = new Set(gates.slice(0, gi + 1).map(g => g.x + ',' + g.y));
    const pass = (x, y) => tiles[y * w + x] === TILE_FLOOR && !blocked.has(x + ',' + y);
    const dist = bfsDistances(grid, start, pass);
    let candidates = deadEndTiles(grid, pass).filter(t =>
      !used.has(t.x + ',' + t.y) && dist[tileIndex(grid, t.x, t.y)] > 8);
    if (!candidates.length) {
      candidates = [];
      for (let y = 1; y < grid.h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (pass(x, y) && !used.has(x + ',' + y) && dist[y * w + x] > 8) candidates.push({ x, y });
      }
    }
    if (!candidates.length) return;
    candidates.sort((a, b) => dist[tileIndex(grid, b.x, b.y)] - dist[tileIndex(grid, a.x, a.y)]);
    const choice = rng.pick(candidates.slice(0, Math.max(1, Math.floor(candidates.length / 3))));
    used.add(choice.x + ',' + choice.y);
    keys.push({ x: choice.x, y: choice.y, taken: false });
  });
  return keys;
}

function placeLoot(grid, start, dist, count, used, rng, preferDeadEnds) {
  const { w, tiles } = grid;
  const pass = (x, y) => tiles[y * w + x] === TILE_FLOOR;
  let pool = preferDeadEnds ? deadEndTiles(grid, pass) : [];
  pool = pool.filter(t => !used.has(t.x + ',' + t.y) && dist[tileIndex(grid, t.x, t.y)] > 6);
  if (pool.length < count) {
    const extra = [];
    for (let y = 1; y < grid.h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (pass(x, y) && !used.has(x + ',' + y) && dist[y * w + x] > 6) extra.push({ x, y });
    }
    pool = pool.concat(rng.shuffle(extra));
  }
  const placed = [];
  for (const tile of rng.shuffle(pool)) {
    if (placed.length >= count) break;
    if (used.has(tile.x + ',' + tile.y)) continue;
    if (placed.some(p => Math.abs(p.x - tile.x) + Math.abs(p.y - tile.y) < 5)) continue;
    used.add(tile.x + ',' + tile.y);
    placed.push({ x: tile.x, y: tile.y, taken: false });
  }
  return placed;
}

function placeShadeSpawns(grid, dist, maxDist, count, rng) {
  const { w, tiles } = grid;
  const pool = [];
  for (let y = 1; y < grid.h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (tiles[y * w + x] === TILE_FLOOR && dist[y * w + x] > maxDist * 0.35) pool.push({ x, y });
  }
  const spawns = [];
  for (const tile of rng.shuffle(pool)) {
    if (spawns.length >= count) break;
    if (spawns.some(s => Math.abs(s.x - tile.x) + Math.abs(s.y - tile.y) < 9)) continue;
    spawns.push(tile);
  }
  return spawns;
}
