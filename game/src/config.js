// Lanterndeep — tuning constants, palette and depth table. One job: numbers.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOP_BAR_H = 58;
export const PANEL_X = 928;               // parchment panel starts here
export const PLAY_W = PANEL_X;            // maze viewport width
export const PLAY_H = VIEW_H - TOP_BAR_H; // maze viewport height
export const TILE = 46;                   // world pixels per maze tile

export const PALETTE = {
  ink: '#07141b',
  deepTeal: '#0b2530',
  stoneDark: '#17394a',
  stone: '#26536a',
  stoneLight: '#3d7d99',
  stoneTop: '#57a3ba',
  moss: '#4d9b6a',
  floorA: '#1a4256',
  floorB: '#1f4d63',
  floorC: '#265a70',
  parchment: '#e8d5a8',
  parchmentDark: '#c9ab72',
  parchmentInk: '#5a4020',
  gold: '#ffc857',
  goldBright: '#ffe9a8',
  lantern: '#ffb84d',
  exitCyan: '#4df3e0',
  exitDeep: '#0e7d84',
  shade: '#b8a6ff',
  danger: '#ff7a6b',
  cream: '#f6ecd2',
  muted: '#9fc3cf',
};

// Seven depths: the ruin sinks, the maze grows, tools and hazards arrive.
export const DEPTHS = [
  { name: 'The Drowned Stair',   cells: 15, gates: 0, shades: 0, stars: 3, flasks: 3, braid: 0.10, oilDrain: 0.42 },
  { name: 'Gate of the Keeper',  cells: 19, gates: 1, shades: 0, stars: 4, flasks: 4, braid: 0.12, oilDrain: 0.48 },
  { name: 'Wisp Gallery',        cells: 23, gates: 1, shades: 2, stars: 5, flasks: 5, braid: 0.14, oilDrain: 0.54 },
  { name: 'The Sunken Archive',  cells: 27, gates: 2, shades: 3, stars: 6, flasks: 6, braid: 0.16, oilDrain: 0.60 },
  { name: 'Threadbare Halls',    cells: 31, gates: 2, shades: 4, stars: 7, flasks: 7, braid: 0.18, oilDrain: 0.66 },
  { name: 'The Cartographer\'s Tomb', cells: 33, gates: 3, shades: 5, stars: 8, flasks: 8, braid: 0.20, oilDrain: 0.72 },
  { name: 'Heart of the Lanterndeep', cells: 35, gates: 3, shades: 6, stars: 10, flasks: 9, braid: 0.22, oilDrain: 0.78 },
];

export const PLAYER_SPEED = 4.35;      // tiles per second
export const PLAYER_RADIUS = 0.32;     // tiles
export const SHADE_SPEED = 1.55;
export const SHADE_OIL_COST = 16;
export const COMPASS_OIL_COST = 4;
export const FLASK_OIL = 38;
export const START_OIL = 100;
export const SAVE_KEY = 'lanterndeep-save-v1';

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

export function depthScore(depthIndex, timeSec, steps, stars, oilLeft) {
  const base = 1200 + depthIndex * 700;
  return Math.max(50, Math.round(base - timeSec * 2.2 - steps * 1.1 + stars * 150 + oilLeft * 4));
}

export function starRating(timeSec, steps, parTime, parSteps) {
  const ratio = (timeSec / parTime + steps / parSteps) / 2;
  if (ratio <= 1.05) return 3;
  if (ratio <= 1.7) return 2;
  return 1;
}
