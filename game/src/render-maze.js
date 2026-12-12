// Canvas rendering of the flooded ruin: beveled stone walls, puddled floors,
// the breadcrumb thread, glowing exit portal, shades, the hooded
// cartographer and the lantern darkness that makes oil matter.

import { TILE, PLAY_W, PLAY_H, TOP_BAR_H, PALETTE } from './config.js';
import { tileHash } from './seeded-random.js';
import { TILE_FLOOR } from './maze-generator.js';

export function updateCamera(state, dt) {
  const p = state.player;
  if (!state.camera) state.camera = { x: p.x, y: p.y };
  const lookX = p.facing * 0.7;
  const targetX = p.x + lookX, targetY = p.y;
  const blend = state.shotMode ? 1 : Math.min(1, dt * 5.5);
  state.camera.x += (targetX - state.camera.x) * blend;
  state.camera.y += (targetY - state.camera.y) * blend;
  clampCamera(state);
}

function clampCamera(state) {
  const { grid } = state.depth;
  const halfW = PLAY_W / TILE / 2, halfH = PLAY_H / TILE / 2;
  state.camera.x = grid.w <= halfW * 2 ? grid.w / 2 : Math.min(grid.w - halfW, Math.max(halfW, state.camera.x));
  state.camera.y = grid.h <= halfH * 2 ? grid.h / 2 : Math.min(grid.h - halfH, Math.max(halfH, state.camera.y));
}

export function worldToScreen(state, wx, wy) {
  return {
    x: PLAY_W / 2 + (wx - state.camera.x) * TILE,
    y: TOP_BAR_H + PLAY_H / 2 + (wy - state.camera.y) * TILE,
  };
}
export function screenToWorld(state, sx, sy) {
  return {
    x: state.camera.x + (sx - PLAY_W / 2) / TILE,
    y: state.camera.y + (sy - TOP_BAR_H - PLAY_H / 2) / TILE,
  };
}

export function drawMaze(ctx, state) {
  const { grid } = state.depth;
  const t = state.time;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TOP_BAR_H, PLAY_W, PLAY_H);
  ctx.clip();
  if (state.shake > 0.01) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
  }
  // Floodwater backdrop beyond the ruin walls.
  const bg = ctx.createLinearGradient(0, TOP_BAR_H, 0, TOP_BAR_H + PLAY_H);
  bg.addColorStop(0, '#0a2a38'); bg.addColorStop(1, '#05161f');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, TOP_BAR_H - 20, PLAY_W + 40, PLAY_H + 40);

  const x0 = Math.max(0, Math.floor(state.camera.x - PLAY_W / TILE / 2) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil(state.camera.x + PLAY_W / TILE / 2) + 1);
  const y0 = Math.max(0, Math.floor(state.camera.y - PLAY_H / TILE / 2) - 1);
  const y1 = Math.min(grid.h - 1, Math.ceil(state.camera.y + PLAY_H / TILE / 2) + 1);

  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawFloorTile(ctx, state, x, y);
  drawBreadcrumbThread(ctx, state);
  drawClickMarker(ctx, state);
  drawPickups(ctx, state, t);
  drawExitPortal(ctx, state, t);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (grid.tiles[y * grid.w + x] !== TILE_FLOOR) drawWallTile(ctx, state, x, y);
  }
  for (const gate of state.depth.gates) drawGate(ctx, state, gate, t);
  for (const shade of state.shades) drawShade(ctx, state, shade, t);
  drawCartographer(ctx, state, t);
  drawParticles(ctx, state);
  drawFireflies(ctx, state, t);
  drawLanternDarkness(ctx, state, t);
  drawExitBeaconThroughDark(ctx, state, t);
  drawCompassPulse(ctx, state, t);
  drawFloaters(ctx, state);
  ctx.restore();
}

function drawFloorTile(ctx, state, x, y) {
  const { grid } = state.depth;
  if (grid.tiles[y * grid.w + x] !== TILE_FLOOR) return;
  const s = worldToScreen(state, x, y);
  const h = tileHash(x, y, state.depthIndex);
  ctx.fillStyle = h < 0.34 ? PALETTE.floorA : h < 0.72 ? PALETTE.floorB : PALETTE.floorC;
  ctx.fillRect(s.x, s.y, TILE + 1, TILE + 1);
  // Stone slab seams + speckle.
  ctx.strokeStyle = 'rgba(4,18,24,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(s.x + 0.5, s.y + 0.5, TILE - 1, TILE - 1);
  ctx.fillStyle = 'rgba(160,220,230,0.10)';
  ctx.fillRect(s.x + 4 + h * 30, s.y + 6 + tileHash(x, y, 3) * 30, 3, 2);
  ctx.fillRect(s.x + 8 + tileHash(x, y, 5) * 28, s.y + 10 + h * 26, 2, 2);
  // Puddles catch the lantern light.
  if (h > 0.78) {
    const px = s.x + TILE * (0.3 + tileHash(x, y, 9) * 0.4);
    const py = s.y + TILE * (0.35 + tileHash(x, y, 11) * 0.35);
    const grad = ctx.createRadialGradient(px, py, 1, px, py, TILE * 0.42);
    grad.addColorStop(0, 'rgba(120,220,235,0.34)');
    grad.addColorStop(1, 'rgba(120,220,235,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(px, py, TILE * 0.42, TILE * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (h < 0.1) { // moss creeping between slabs
    ctx.fillStyle = 'rgba(77,155,106,0.5)';
    ctx.beginPath(); ctx.arc(s.x + 8 + h * 200, s.y + TILE - 7, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + TILE - 9, s.y + 9, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWallTile(ctx, state, x, y) {
  const { grid } = state.depth;
  const s = worldToScreen(state, x, y);
  const h = tileHash(x, y, 21 + state.depthIndex);
  const floorBelow = y + 1 < grid.h && grid.tiles[(y + 1) * grid.w + x] === TILE_FLOOR;
  // Drop shadow onto the corridor below, so walls stand up off the floor.
  if (floorBelow) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(s.x, s.y + TILE - 4, TILE + 1, 12);
  }
  const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + TILE);
  grad.addColorStop(0, h > 0.5 ? PALETTE.stoneTop : PALETTE.stoneLight);
  grad.addColorStop(0.35, PALETTE.stone);
  grad.addColorStop(1, PALETTE.stoneDark);
  ctx.fillStyle = grad;
  roundRect(ctx, s.x + 1, s.y + 1, TILE - 2, TILE - 2, 6);
  ctx.fill();
  // Bevel: bright top edge, dark base.
  ctx.fillStyle = 'rgba(220,250,255,0.5)';
  ctx.fillRect(s.x + 4, s.y + 2.5, TILE - 8, 2.5);
  ctx.fillStyle = 'rgba(2,12,18,0.55)';
  ctx.fillRect(s.x + 3, s.y + TILE - 6, TILE - 6, 3.5);
  // Brick seams, staggered by row.
  ctx.strokeStyle = 'rgba(6,26,36,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(s.x + 3, s.y + TILE * 0.52); ctx.lineTo(s.x + TILE - 3, s.y + TILE * 0.52);
  const seamX = s.x + TILE * (y % 2 ? 0.32 : 0.68);
  ctx.moveTo(seamX, s.y + 4); ctx.lineTo(seamX, s.y + TILE * 0.52);
  ctx.moveTo(s.x + TILE - (seamX - s.x), s.y + TILE * 0.52);
  ctx.lineTo(s.x + TILE - (seamX - s.x), s.y + TILE - 4);
  ctx.stroke();
  if (h > 0.62) { // moss cap
    ctx.fillStyle = 'rgba(77,155,106,0.75)';
    ctx.beginPath(); ctx.ellipse(s.x + TILE * (0.25 + h * 0.4), s.y + 6, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,200,130,0.8)';
    ctx.beginPath(); ctx.arc(s.x + TILE * 0.7, s.y + 5, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  if (h < 0.16) { // carved rune, faintly glowing — the ruin remembers
    ctx.strokeStyle = 'rgba(77,243,224,0.55)';
    ctx.lineWidth = 1.6;
    const cx = s.x + TILE / 2, cy = s.y + TILE / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 6, cy + 5); ctx.lineTo(cx - 6, cy + 5); ctx.closePath();
    ctx.stroke();
  }
}

function drawBreadcrumbThread(ctx, state) {
  if (state.trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,200,87,0.5)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([1, 7]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  state.trail.forEach((point, i) => {
    const s = worldToScreen(state, point.x, point.y);
    if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawClickMarker(ctx, state) {
  const marker = state.clickMarker;
  if (!marker) return;
  const age = state.time - marker.bornAt;
  if (age > 1.1) return;
  const s = worldToScreen(state, marker.x, marker.y);
  ctx.strokeStyle = 'rgba(255,233,168,' + (1 - age / 1.1) + ')';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(s.x, s.y, 6 + age * 22, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,233,168,0.9)';
  ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, Math.PI * 2); ctx.fill();
}

function glowDot(ctx, x, y, radius, color) {
  const grad = ctx.createRadialGradient(x, y, 1, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
}

export function drawStarShape(ctx, cx, cy, radius, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = rotation + (i / 10) * Math.PI * 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawPickups(ctx, state, t) {
  const bob = Math.sin(t * 3) * 3;
  for (const key of state.depth.keys) {
    if (key.taken) continue;
    const s = worldToScreen(state, key.x + 0.5, key.y + 0.5);
    glowDot(ctx, s.x, s.y + bob, 30, 'rgba(255,200,87,0.4)');
    ctx.save(); ctx.translate(s.x, s.y + bob); ctx.rotate(-0.5);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-7, 0, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(15, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(10, 7); ctx.moveTo(15, 0); ctx.lineTo(15, 8); ctx.stroke();
    ctx.restore();
  }
  for (const star of state.depth.stars) {
    if (star.taken) continue;
    const s = worldToScreen(state, star.x + 0.5, star.y + 0.5);
    glowDot(ctx, s.x, s.y - bob, 32, 'rgba(255,233,168,0.45)');
    ctx.save(); ctx.translate(s.x, s.y - bob); ctx.rotate(Math.sin(t * 1.6) * 0.25);
    drawStarShape(ctx, 0, 0, 13);
    ctx.fillStyle = PALETTE.goldBright; ctx.fill();
    ctx.strokeStyle = '#c98f1f'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
  for (const flask of state.depth.flasks) {
    if (flask.taken) continue;
    const s = worldToScreen(state, flask.x + 0.5, flask.y + 0.5);
    glowDot(ctx, s.x, s.y, 26, 'rgba(255,184,77,0.35)');
    ctx.save(); ctx.translate(s.x, s.y + Math.sin(t * 2.4 + flask.x) * 2);
    ctx.fillStyle = '#7a4a16';
    roundRect(ctx, -7, -4, 14, 17, 5); ctx.fill();
    ctx.fillStyle = PALETTE.lantern;
    roundRect(ctx, -5, 2, 10, 9, 3); ctx.fill();
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(-3.5, -10, 7, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(-4.5, -2, 2.6, 11);
    ctx.restore();
  }
}

function drawExitPortal(ctx, state, t) {
  const exit = state.depth.exit;
  const s = worldToScreen(state, exit.x + 0.5, exit.y + 0.5);
  // Light pillar rising from the portal — the way out advertises itself.
  const pillar = ctx.createLinearGradient(0, s.y - 210, 0, s.y + 20);
  pillar.addColorStop(0, 'rgba(77,243,224,0)');
  pillar.addColorStop(1, 'rgba(77,243,224,0.34)');
  ctx.fillStyle = pillar;
  ctx.fillRect(s.x - 17, s.y - 210, 34, 230);
  glowDot(ctx, s.x, s.y, 95, 'rgba(77,243,224,0.5)');
  // Stone arch with a swirling cyan doorway.
  ctx.fillStyle = '#2c6478';
  roundRect(ctx, s.x - 24, s.y - 30, 10, 52, 4); ctx.fill();
  roundRect(ctx, s.x + 14, s.y - 30, 10, 52, 4); ctx.fill();
  roundRect(ctx, s.x - 27, s.y - 40, 54, 13, 6); ctx.fill();
  ctx.fillStyle = 'rgba(220,250,255,0.45)';
  ctx.fillRect(s.x - 24, s.y - 39, 48, 2.5);
  const swirl = ctx.createRadialGradient(s.x, s.y - 4, 2, s.x, s.y - 4, 26);
  swirl.addColorStop(0, '#eafffb'); swirl.addColorStop(0.45, PALETTE.exitCyan); swirl.addColorStop(1, PALETTE.exitDeep);
  ctx.fillStyle = swirl;
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 3, 15, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(234,255,251,0.85)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = t * 2.2 + i * 2.1;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - 3, 6 + i * 4, 10 + i * 6, 0, a, a + 1.7);
    ctx.stroke();
  }
  // Pulsing beacon ring + EXIT sign: findable at a glance, always.
  const ringR = 30 + Math.sin(t * 3.2) * 5;
  ctx.strokeStyle = 'rgba(77,243,224,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 20, ringR, ringR * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  const labelW = 62;
  ctx.fillStyle = 'rgba(4,32,38,0.88)';
  roundRect(ctx, s.x - labelW / 2, s.y - 72, labelW, 26, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.exitCyan; ctx.lineWidth = 1.6;
  roundRect(ctx, s.x - labelW / 2, s.y - 72, labelW, 26, 8); ctx.stroke();
  ctx.fillStyle = '#d9fff8';
  ctx.fillText('EXIT', s.x, s.y - 53);
  ctx.fillStyle = PALETTE.exitCyan;
  ctx.beginPath();
  ctx.moveTo(s.x - 7, s.y - 44); ctx.lineTo(s.x + 7, s.y - 44); ctx.lineTo(s.x, s.y - 35);
  ctx.closePath(); ctx.fill();
}

function drawGate(ctx, state, gate, t) {
  const s = worldToScreen(state, gate.x + 0.5, gate.y + 0.5);
  const open = gate.opened ? Math.min(1, gate.openAnim) : 0;
  if (open >= 1) { // opened gate: just the posts and a welcome glow
    ctx.fillStyle = 'rgba(255,200,87,0.14)';
    ctx.fillRect(s.x - TILE / 2, s.y - TILE / 2, TILE, TILE);
    return;
  }
  const slide = open * TILE * 0.82;
  ctx.save();
  ctx.beginPath(); ctx.rect(s.x - TILE / 2, s.y - TILE / 2 - 6, TILE, TILE + 12); ctx.clip();
  ctx.translate(0, -slide);
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(s.x - TILE / 2 + 2, s.y - TILE / 2, TILE - 4, TILE);
  ctx.strokeStyle = '#8a6a30'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(s.x + i * 13, s.y - TILE / 2 + 3);
    ctx.lineTo(s.x + i * 13, s.y + TILE / 2 - 3);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6e5326'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s.x - TILE / 2 + 3, s.y - 11); ctx.lineTo(s.x + TILE / 2 - 3, s.y - 11);
  ctx.moveTo(s.x - TILE / 2 + 3, s.y + 12); ctx.lineTo(s.x + TILE / 2 - 3, s.y + 12);
  ctx.stroke();
  ctx.restore();
  // Brass lock plate with a keyhole, gently glinting.
  glowDot(ctx, s.x, s.y, 24 + Math.sin(t * 4) * 4, 'rgba(255,200,87,0.35)');
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, s.x - 9, s.y - 8, 18, 19, 4); ctx.fill();
  ctx.strokeStyle = '#9a6d14'; ctx.lineWidth = 2;
  roundRect(ctx, s.x - 9, s.y - 8, 18, 19, 4); ctx.stroke();
  ctx.fillStyle = '#4a3208';
  ctx.beginPath(); ctx.arc(s.x, s.y - 1, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(s.x - 1.6, s.y - 1, 3.2, 7);
}

function drawShade(ctx, state, shade, t) {
  const s = worldToScreen(state, shade.x, shade.y + Math.sin(t * 2.6 + shade.wobble) * 0.08);
  glowDot(ctx, s.x, s.y, 52, 'rgba(150,130,255,0.4)');
  ctx.save();
  ctx.translate(s.x, s.y);
  const sway = Math.sin(t * 3.1 + shade.wobble) * 4;
  const grad = ctx.createLinearGradient(0, -24, 0, 24);
  grad.addColorStop(0, shade.flash > 0 ? '#ffffff' : '#cfc2ff');
  grad.addColorStop(0.55, 'rgba(140,120,235,0.92)');
  grad.addColorStop(1, 'rgba(80,60,180,0.12)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -25);
  ctx.bezierCurveTo(16, -18, 17, 2, 11, 16);
  ctx.quadraticCurveTo(6, 8 + sway * 0.4, 2, 24);
  ctx.quadraticCurveTo(-3, 10, -8, 20);
  ctx.quadraticCurveTo(-13, 6, -14, -4);
  ctx.bezierCurveTo(-15, -17, -8, -23, 0, -25);
  ctx.fill();
  // Hollow eyes that track the lantern.
  const look = Math.sign(state.player.x - shade.x) * 2.5;
  ctx.fillStyle = '#160b38';
  ctx.beginPath(); ctx.ellipse(-5.5 + look, -9, 3.1, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(5.5 + look, -9, 3.1, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9e2ff';
  ctx.beginPath(); ctx.arc(-5.5 + look, -10.5, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5.5 + look, -10.5, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCartographer(ctx, state, t) {
  const p = state.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3.4 : Math.sin(t * 2.2) * 1.1;
  const s = worldToScreen(state, p.x, p.y);
  const blink = state.time < p.invulnerableUntil && Math.floor(t * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Soft shadow + lantern pool underfoot.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 17, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  glowDot(ctx, s.x + p.facing * 15, s.y - 2 - bob, 58, 'rgba(255,184,77,0.4)');
  ctx.translate(s.x, s.y - bob);
  ctx.scale(p.facing * 1.28, 1.28);
  // Cloak.
  const cloak = ctx.createLinearGradient(0, -22, 0, 20);
  cloak.addColorStop(0, '#1f7a72'); cloak.addColorStop(1, '#0d3f4a');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(13, -20, 15, 2, 12, 19);
  ctx.quadraticCurveTo(5, 15, 0, 19);
  ctx.quadraticCurveTo(-6, 15, -12, 19);
  ctx.bezierCurveTo(-15, 0, -12, -20, 0, -24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.75)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-11, 16); ctx.quadraticCurveTo(0, 20, 11, 16); ctx.stroke();
  // Satchel with a rolled chart.
  ctx.fillStyle = '#8a5a2a';
  roundRect(ctx, -15, 2, 10, 11, 3); ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  roundRect(ctx, -14, -6, 4.5, 10, 2); ctx.fill();
  // Hood and face in shadow, eyes catching the light.
  ctx.fillStyle = '#155e63';
  ctx.beginPath(); ctx.arc(0, -17, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(2.5, -15.5, 7.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17303a';
  ctx.beginPath(); ctx.arc(5.6, -16.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b57a4a'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(4.5, -12.4, 2.6, 0.25, Math.PI - 0.7); ctx.stroke();
  // Gold scarf.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.ellipse(0, -6.5, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-9, -7, 5, 11);
  // Arm + swinging lantern.
  const swing = p.moving ? Math.sin(p.walkPhase) * 4 : Math.sin(t * 2) * 1.6;
  ctx.strokeStyle = '#155e63'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(7, -3); ctx.lineTo(15, 3 + swing * 0.4); ctx.stroke();
  ctx.save();
  ctx.translate(17, 6 + swing * 0.55);
  ctx.strokeStyle = '#5a4020'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -5, 4.5, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#3a2c18';
  roundRect(ctx, -6, -5, 12, 15, 3); ctx.fill();
  const flame = ctx.createRadialGradient(0, 2, 1, 0, 2, 8);
  flame.addColorStop(0, '#fff6d8'); flame.addColorStop(0.5, PALETTE.gold); flame.addColorStop(1, '#e07b1f');
  ctx.fillStyle = flame;
  roundRect(ctx, -4, -3, 8, 11, 2.5); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const age = state.time - particle.bornAt;
    const alpha = Math.max(0, 1 - age / particle.life);
    const s = worldToScreen(state, particle.x, particle.y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, particle.size * TILE, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFireflies(ctx, state, t) {
  for (let i = 0; i < 26; i++) {
    const fx = state.camera.x + (tileHash(i, 77) - 0.5) * 19 + Math.sin(t * 0.4 + i * 1.7) * 0.7;
    const fy = state.camera.y + (tileHash(i, 78) - 0.5) * 13 + Math.cos(t * 0.33 + i * 2.3) * 0.6;
    const s = worldToScreen(state, fx, fy);
    const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 2.9));
    glowDot(ctx, s.x, s.y, 9, 'rgba(190,255,190,' + (twinkle * 0.5) + ')');
    ctx.fillStyle = 'rgba(230,255,210,' + twinkle + ')';
    ctx.beginPath(); ctx.arc(s.x, s.y, 1.7, 0, Math.PI * 2); ctx.fill();
  }
}

function drawLanternDarkness(ctx, state, t) {
  const p = state.player;
  const s = worldToScreen(state, p.x, p.y);
  const flicker = Math.sin(t * 11) * 5 + Math.sin(t * 23 + 1) * 3;
  const radius = 150 + (state.oil / 100) * 245 + flicker;
  const grad = ctx.createRadialGradient(s.x, s.y, radius * 0.32, s.x, s.y, radius * 1.45);
  grad.addColorStop(0, 'rgba(3,10,16,0)');
  grad.addColorStop(0.55, 'rgba(3,10,16,0.18)');
  grad.addColorStop(0.82, 'rgba(3,10,16,0.5)');
  grad.addColorStop(1, 'rgba(2,7,12,0.8)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, TOP_BAR_H, PLAY_W, PLAY_H);
  // Warm lantern wash inside the light.
  const warm = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, radius * 0.95);
  warm.addColorStop(0, 'rgba(255,190,90,0.2)');
  warm.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, TOP_BAR_H, PLAY_W, PLAY_H);
}

// The exit beacon shines through darkness when it is on screen, and shade
// eyes glint — danger and goal stay readable even at low oil.
function drawExitBeaconThroughDark(ctx, state, t) {
  const exit = state.depth.exit;
  const s = worldToScreen(state, exit.x + 0.5, exit.y + 0.5);
  if (s.x > -60 && s.x < PLAY_W + 60 && s.y > TOP_BAR_H - 90 && s.y < TOP_BAR_H + PLAY_H + 60) {
    glowDot(ctx, s.x, s.y - 6, 70, 'rgba(77,243,224,0.34)');
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(217,255,248,0.95)';
    ctx.fillText('EXIT', s.x, s.y - 54);
  }
  for (const shade of state.shades) {
    const ss = worldToScreen(state, shade.x, shade.y);
    if (ss.x < 0 || ss.x > PLAY_W || ss.y < TOP_BAR_H || ss.y > TOP_BAR_H + PLAY_H) continue;
    ctx.fillStyle = 'rgba(233,226,255,' + (0.55 + 0.3 * Math.sin(t * 5 + shade.wobble)) + ')';
    ctx.beginPath(); ctx.arc(ss.x - 5.5, ss.y - 10, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ss.x + 5.5, ss.y - 10, 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

// Space: a paid compass pulse — a golden arrow arcs toward the exit.
function drawCompassPulse(ctx, state, t) {
  if (state.time >= state.compassUntil) return;
  const p = state.player;
  const exit = state.depth.exit;
  const angle = Math.atan2(exit.y + 0.5 - p.y, exit.x + 0.5 - p.x);
  const s = worldToScreen(state, p.x, p.y);
  const fade = Math.min(1, (state.compassUntil - state.time) / 0.6);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(s.x, s.y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(86, 0); ctx.lineTo(52, -15); ctx.lineTo(60, 0); ctx.lineTo(52, 15);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.7)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(52, 0); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = fade * 0.35;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  const ringR = 52 + ((t * 70) % 78);
  ctx.beginPath(); ctx.arc(s.x, s.y, ringR, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    const age = state.time - floater.bornAt;
    if (age > 1.5) continue;
    const s = worldToScreen(state, floater.x, floater.y - age * 0.75);
    ctx.globalAlpha = Math.max(0, 1 - age / 1.5);
    ctx.fillStyle = 'rgba(4,16,22,0.75)';
    ctx.fillText(floater.text, s.x + 1.5, s.y + 1.5);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}
