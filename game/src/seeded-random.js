// Deterministic seeded RNG (mulberry32) plus small helpers built on it.
// Every maze, decoration speck and shot state draws from this, so a seed
// always rebuilds the same ruin — screenshots included.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    float: nextFloat,
    range(min, max) { return min + nextFloat() * (max - min); },
    int(min, max) { return min + Math.floor(nextFloat() * (max - min + 1)); },
    pick(list) { return list[Math.floor(nextFloat() * list.length)]; },
    chance(p) { return nextFloat() < p; },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(nextFloat() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// Stable per-tile hash in [0,1): decoration that never flickers between frames.
export function tileHash(x, y, salt = 0) {
  let h = Math.imul(x + 1, 0x27d4eb2d) ^ Math.imul(y + 1, 0x165667b1) ^ Math.imul(salt + 7, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function hashSeed(...parts) {
  let h = 2166136261;
  for (const part of parts) {
    h ^= (part | 0) + 0x9e3779b9;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
