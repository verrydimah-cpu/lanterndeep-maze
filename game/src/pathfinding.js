// Breadth-first search over the tile grid: distances, routes, reachability.
// Click-to-walk, shade patrols, gate/key placement and par scores all use this.

export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function tileIndex(grid, x, y) { return y * grid.w + x; }
export function inBounds(grid, x, y) { return x >= 0 && y >= 0 && x < grid.w && y < grid.h; }

// passable(x, y) decides what counts as walkable (gates differ per caller).
export function bfsDistances(grid, start, passable) {
  const dist = new Int32Array(grid.w * grid.h).fill(-1);
  const queue = [start.x, start.y];
  dist[tileIndex(grid, start.x, start.y)] = 0;
  for (let head = 0; head < queue.length; head += 2) {
    const x = queue[head], y = queue[head + 1];
    const d = dist[tileIndex(grid, x, y)];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(grid, nx, ny)) continue;
      if (dist[tileIndex(grid, nx, ny)] !== -1) continue;
      if (!passable(nx, ny)) continue;
      dist[tileIndex(grid, nx, ny)] = d + 1;
      queue.push(nx, ny);
    }
  }
  return dist;
}

// Shortest tile path from start to goal (inclusive), or null when cut off.
export function bfsPath(grid, start, goal, passable) {
  if (start.x === goal.x && start.y === goal.y) return [{ x: start.x, y: start.y }];
  const prev = new Int32Array(grid.w * grid.h).fill(-2);
  const queue = [start.x, start.y];
  prev[tileIndex(grid, start.x, start.y)] = -1;
  for (let head = 0; head < queue.length; head += 2) {
    const x = queue[head], y = queue[head + 1];
    if (x === goal.x && y === goal.y) break;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(grid, nx, ny)) continue;
      const idx = tileIndex(grid, nx, ny);
      if (prev[idx] !== -2 || !passable(nx, ny)) continue;
      prev[idx] = tileIndex(grid, x, y);
      queue.push(nx, ny);
    }
  }
  const goalIdx = tileIndex(grid, goal.x, goal.y);
  if (prev[goalIdx] === -2) return null;
  const path = [];
  let cur = goalIdx;
  while (cur !== -1) {
    path.push({ x: cur % grid.w, y: Math.floor(cur / grid.w) });
    cur = prev[cur];
  }
  return path.reverse();
}

// Floor tiles with exactly one open neighbour — good hiding spots for loot.
export function deadEndTiles(grid, passable) {
  const ends = [];
  for (let y = 1; y < grid.h - 1; y++) {
    for (let x = 1; x < grid.w - 1; x++) {
      if (!passable(x, y)) continue;
      let open = 0;
      for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy)) open++;
      if (open === 1) ends.push({ x, y });
    }
  }
  return ends;
}

export function farthestTile(grid, dist) {
  let best = { x: 1, y: 1 }, bestD = -1;
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      const d = dist[tileIndex(grid, x, y)];
      if (d > bestD) { bestD = d; best = { x, y }; }
    }
  }
  return { tile: best, distance: bestD };
}
