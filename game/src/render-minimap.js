// The parchment minimap: blank vellum that fills with ink as the
// cartographer explores. Explored walls are inked blocks, corridors stay
// pale, and the exit / keys / gates / stars are marked once seen.

import { PANEL_X, TOP_BAR_H, PALETTE } from './config.js';
import { tileHash } from './seeded-random.js';
import { TILE_FLOOR } from './maze-generator.js';
import { roundRect, drawStarShape } from './render-maze.js';
import { exploredFraction } from './world-state.js';

export const MAP_X = PANEL_X + 18;
export const MAP_Y = TOP_BAR_H + 44;
export const MAP_W = 316;
export const MAP_H = 316;

export function drawMinimap(ctx, state) {
  const { grid } = state.depth;
  const t = state.time;
  ctx.save();
  // Parchment sheet with a stitched leather border.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, MAP_X + 4, MAP_Y + 6, MAP_W, MAP_H, 12); ctx.fill();
  const paper = ctx.createLinearGradient(MAP_X, MAP_Y, MAP_X + MAP_W, MAP_Y + MAP_H);
  paper.addColorStop(0, '#f0dcb0'); paper.addColorStop(0.55, PALETTE.parchment); paper.addColorStop(1, '#dcc08a');
  ctx.fillStyle = paper;
  roundRect(ctx, MAP_X, MAP_Y, MAP_W, MAP_H, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark; ctx.lineWidth = 3;
  roundRect(ctx, MAP_X + 2, MAP_Y + 2, MAP_W - 4, MAP_H - 4, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,64,32,0.55)'; ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  roundRect(ctx, MAP_X + 9, MAP_Y + 9, MAP_W - 18, MAP_H - 18, 8); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('✦ CARTOGRAPHER\'S MAP', MAP_X + 16, MAP_Y + 27);
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(Math.round(exploredFraction(state) * 100) + '% inked', MAP_X + MAP_W - 16, MAP_Y + 27);

  const plotX = MAP_X + 16, plotY = MAP_Y + 38;
  const plotW = MAP_W - 32, plotH = MAP_H - 56;
  const scale = Math.min(plotW / grid.w, plotH / grid.h);
  const originX = plotX + (plotW - grid.w * scale) / 2;
  const originY = plotY + (plotH - grid.h * scale) / 2;
  const cell = Math.max(1.6, scale);

  ctx.save();
  ctx.beginPath(); ctx.rect(plotX, plotY, plotW, plotH); ctx.clip();
  // Faint survey grid on the uncharted vellum.
  ctx.strokeStyle = 'rgba(120,90,45,0.14)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= grid.w; gx += 4) {
    ctx.beginPath();
    ctx.moveTo(originX + gx * scale, originY);
    ctx.lineTo(originX + gx * scale, originY + grid.h * scale);
    ctx.stroke();
  }
  for (let gy = 0; gy <= grid.h; gy += 4) {
    ctx.beginPath();
    ctx.moveTo(originX, originY + gy * scale);
    ctx.lineTo(originX + grid.w * scale, originY + gy * scale);
    ctx.stroke();
  }
  // Inked tiles: walls dark, corridors pale with a worn tint.
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (!state.explored[y * grid.w + x]) continue;
      const px = originX + x * scale, py = originY + y * scale;
      if (grid.tiles[y * grid.w + x] === TILE_FLOOR) {
        ctx.fillStyle = tileHash(x, y, 31) > 0.5 ? '#f7ead0' : '#f1e0ba';
        ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
      } else {
        ctx.fillStyle = '#46351f';
        ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
      }
    }
  }
  // Breadcrumb thread inked in red-brown.
  if (state.trail.length > 1) {
    ctx.strokeStyle = 'rgba(168,64,44,0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    state.trail.forEach((point, i) => {
      const px = originX + point.x * scale, py = originY + point.y * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  drawMapMarkers(ctx, state, originX, originY, scale, t);
  ctx.restore();

  drawCompassRose(ctx, MAP_X + MAP_W - 34, MAP_Y + MAP_H - 32, 17);
  ctx.restore();
}

function drawMapMarkers(ctx, state, originX, originY, scale, t) {
  const { grid, exit } = state.depth;
  const at = (x, y) => ({ x: originX + (x + 0.5) * scale, y: originY + (y + 0.5) * scale });
  const seen = (x, y) => state.explored[y * grid.w + x] === 1;

  for (const gate of state.depth.gates) {
    if (!seen(gate.x, gate.y)) continue;
    const p = at(gate.x, gate.y);
    ctx.fillStyle = gate.opened ? 'rgba(120,90,45,0.5)' : '#8a5a1f';
    ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
    if (!gate.opened) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const key of state.depth.keys) {
    if (key.taken || !seen(key.x, key.y)) continue;
    const p = at(key.x, key.y);
    ctx.strokeStyle = '#b57f10'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(p.x - 2.5, p.y, 3.4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 7, p.y); ctx.stroke();
  }
  for (const star of state.depth.stars) {
    if (star.taken || !seen(star.x, star.y)) continue;
    const p = at(star.x, star.y);
    drawStarShape(ctx, p.x, p.y, 5);
    ctx.fillStyle = '#c98f1f'; ctx.fill();
  }
  // Exit: a cyan diamond once seen; before that, a faint rumoured beacon
  // at the true spot, pulsing — worth finding, never hidden entirely.
  const exitSeen = seen(exit.x, exit.y);
  const ep = at(exit.x, exit.y);
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
  ctx.save();
  ctx.globalAlpha = exitSeen ? 1 : 0.35 + pulse * 0.3;
  ctx.fillStyle = PALETTE.exitDeep;
  ctx.beginPath();
  ctx.moveTo(ep.x, ep.y - 9); ctx.lineTo(ep.x + 7, ep.y); ctx.lineTo(ep.x, ep.y + 9); ctx.lineTo(ep.x - 7, ep.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.exitCyan;
  ctx.beginPath();
  ctx.moveTo(ep.x, ep.y - 5.5); ctx.lineTo(ep.x + 4.2, ep.y); ctx.lineTo(ep.x, ep.y + 5.5); ctx.lineTo(ep.x - 4.2, ep.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(14,125,132,' + (0.4 + pulse * 0.5) + ')';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ep.x, ep.y, 11 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0a5a60';
  ctx.fillText('EXIT', ep.x, ep.y - 14);
  ctx.restore();

  // Start marker and the cartographer, lantern-ringed.
  const sp = at(state.depth.start.x, state.depth.start.y);
  ctx.fillStyle = 'rgba(90,64,32,0.8)';
  ctx.beginPath(); ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2); ctx.fill();
  const pp = { x: originX + state.player.x * scale, y: originY + state.player.y * scale };
  ctx.strokeStyle = 'rgba(255,184,77,' + (0.5 + pulse * 0.4) + ')';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(pp.x, pp.y, 9 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e07b1f';
  ctx.beginPath(); ctx.arc(pp.x, pp.y, 5.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath(); ctx.arc(pp.x, pp.y, 2.4, 0, Math.PI * 2); ctx.fill();
}

export function drawCompassRose(ctx, cx, cy, radius) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(90,64,32,0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = i === 0 ? '#a8402c' : 'rgba(90,64,32,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -radius); ctx.lineTo(3.6, 0); ctx.lineTo(-3.6, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.font = 'bold 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -radius - 3);
  ctx.restore();
}
