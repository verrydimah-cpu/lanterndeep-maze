// Heads-up display: the top run bar (depth, timer, steps, score), the
// side panel under the map (oil gauge, keys, stars, exit compass) and
// transient messages. The run is always timed and counted, on screen.

import { VIEW_W, VIEW_H, TOP_BAR_H, PANEL_X, PALETTE, DEPTHS, formatTime, depthScore } from './config.js';
import { roundRect, drawStarShape } from './render-maze.js';
import { MAP_Y, MAP_H } from './render-minimap.js';

export function currentScore(state) {
  return state.score + depthScore(state.depthIndex, state.runTime, state.steps, state.starsGot, state.oil);
}

export function drawHud(ctx, state, audio) {
  drawTopBar(ctx, state, audio);
  drawSidePanel(ctx, state);
  drawMessage(ctx, state);
}

function statBlock(ctx, x, label, value, color = PALETTE.cream) {
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText(label, x, 21);
  ctx.fillStyle = color;
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText(value, x, 48);
}

function drawTopBar(ctx, state, audio) {
  const grad = ctx.createLinearGradient(0, 0, 0, TOP_BAR_H);
  grad.addColorStop(0, '#123544'); grad.addColorStop(1, '#0a2531');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, TOP_BAR_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, TOP_BAR_H - 2, VIEW_W, 2);

  // Lantern mark + title.
  ctx.save();
  ctx.translate(30, 29);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
  glow.addColorStop(0, 'rgba(255,200,87,0.75)'); glow.addColorStop(1, 'rgba(255,200,87,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c18';
  roundRect(ctx, -8, -13, 16, 24, 4); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, -5, -9, 10, 15, 3); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -13, 6, Math.PI, 0); ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('LANTERNDEEP', 56, 28);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('The Cartographer\'s Maze', 57, 46);

  const spec = DEPTHS[state.depthIndex];
  statBlock(ctx, 300, 'DEPTH ' + (state.depthIndex + 1) + ' / 7', spec.name.length > 22 ? 'Depth ' + (state.depthIndex + 1) : spec.name, PALETTE.cream);
  statBlock(ctx, 566, '⏱ TIME', formatTime(state.runTime), '#aef3e6');
  statBlock(ctx, 672, '👣 STEPS', String(state.steps), '#aef3e6');
  statBlock(ctx, 782, 'SCORE', String(currentScore(state)), PALETTE.goldBright);

  // Pause / sound / help buttons (clickable, rebuilt each frame).
  state.buttons = state.buttons.filter(b => b.screen !== 'hud');
  const buttons = [
    { id: 'pause', label: '❚❚', x: VIEW_W - 168 },
    { id: 'mute', label: audio.muted ? '✕♪' : '♪', x: VIEW_W - 116 },
    { id: 'help', label: '?', x: VIEW_W - 64 },
  ];
  for (const button of buttons) {
    ctx.fillStyle = 'rgba(255,233,168,0.12)';
    roundRect(ctx, button.x, 10, 44, 38, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,87,0.55)'; ctx.lineWidth = 1.4;
    roundRect(ctx, button.x, 10, 44, 38, 9); ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.label, button.x + 22, 36);
    state.buttons.push({ ...button, y: 10, w: 44, h: 38, screen: 'hud' });
  }
}

function drawSidePanel(ctx, state) {
  const x = PANEL_X;
  const grad = ctx.createLinearGradient(x, TOP_BAR_H, VIEW_W, VIEW_H);
  grad.addColorStop(0, '#0e2c3a'); grad.addColorStop(1, '#071a24');
  ctx.fillStyle = grad;
  ctx.fillRect(x, TOP_BAR_H, VIEW_W - x, VIEW_H - TOP_BAR_H);
  ctx.fillStyle = 'rgba(255,200,87,0.5)';
  ctx.fillRect(x, TOP_BAR_H, 2, VIEW_H - TOP_BAR_H);

  const panelX = x + 18;
  const panelW = VIEW_W - x - 36;
  let y = MAP_Y + MAP_H + 30;

  // Lantern oil gauge — the resource every wrong turn spends.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('🪔 LANTERN OIL', panelX, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = state.oil < 25 ? PALETTE.danger : PALETTE.goldBright;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(Math.ceil(state.oil) + '%', panelX + panelW, y);
  y += 10;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, panelX, y, panelW, 20, 10); ctx.fill();
  const oilW = Math.max(0, Math.min(1, state.oil / 100)) * (panelW - 4);
  if (oilW > 4) {
    const oilGrad = ctx.createLinearGradient(panelX, 0, panelX + panelW, 0);
    oilGrad.addColorStop(0, state.oil < 25 ? '#c33d2a' : '#e07b1f');
    oilGrad.addColorStop(1, PALETTE.gold);
    ctx.fillStyle = oilGrad;
    roundRect(ctx, panelX + 2, y + 2, oilW, 16, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, panelX + 5, y + 4, Math.max(0, oilW - 10), 5, 3); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,200,87,0.6)'; ctx.lineWidth = 1.4;
  roundRect(ctx, panelX, y, panelW, 20, 10); ctx.stroke();
  if (state.oil < 25 && state.screen === 'playing') {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('⚠ Light is dying — find an oil flask!', panelX, y + 38);
  }
  y += 58;

  // Keys and chart-stars.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('KEYS', panelX, y);
  ctx.fillText('CHART-STARS', panelX + 150, y);
  y += 8;
  for (let i = 0; i < 3; i++) {
    const kx = panelX + 12 + i * 34;
    ctx.save();
    ctx.translate(kx, y + 12);
    ctx.globalAlpha = i < state.keysHeld ? 1 : 0.22;
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-6, 0, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(13, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 6); ctx.moveTo(13, 0); ctx.lineTo(13, 7); ctx.stroke();
    ctx.restore();
  }
  const totalStars = state.depth.stars.length;
  for (let i = 0; i < totalStars; i++) {
    const sx = panelX + 162 + i * 26;
    ctx.save();
    ctx.globalAlpha = i < state.starsGot ? 1 : 0.22;
    drawStarShape(ctx, sx, y + 12, 10);
    ctx.fillStyle = PALETTE.goldBright; ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(state.starsGot + ' / ' + totalStars, panelX + 162 + totalStars * 26 + 4, y + 18);
  y += 52;

  drawExitCompass(ctx, state, panelX, y, panelW);
  y += 78;

  ctx.fillStyle = 'rgba(159,195,207,0.9)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    'WASD / ←↑↓→  walk      Click  chart a route',
    'SPACE  compass pulse (−4 oil)    P  pause',
    'R  restart depth     H  help     M  mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, panelX, y + i * 20));
}

// A brass compass that always leans toward the exit, with distance in paces.
function drawExitCompass(ctx, state, x, y, w) {
  const exit = state.depth.exit;
  const dx = exit.x + 0.5 - state.player.x;
  const dy = exit.y + 0.5 - state.player.y;
  const dist = Math.round(Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  ctx.fillStyle = 'rgba(255,233,168,0.08)';
  roundRect(ctx, x, y - 18, w, 64, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(77,243,224,0.45)'; ctx.lineWidth = 1.4;
  roundRect(ctx, x, y - 18, w, 64, 12); ctx.stroke();

  const cx = x + 36, cy = y + 14;
  ctx.strokeStyle = PALETTE.parchmentDark; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(232,213,168,0.16)';
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.exitCyan;
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-6, -7); ctx.lineTo(-2, 0); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, Math.PI * 2); ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.exitCyan;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('EXIT → ' + dist + ' paces', x + 74, y + 10);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px Georgia, serif';
  const gatesLeft = state.depth.gates.filter(g => !g.opened).length;
  ctx.fillText(gatesLeft ? gatesLeft + ' locked gate' + (gatesLeft > 1 ? 's' : '') + ' on this depth' : 'The way out is open — follow the glow', x + 74, y + 32);
}

function drawMessage(ctx, state) {
  if (!state.message || state.time > state.messageUntil) return;
  const fade = Math.min(1, (state.messageUntil - state.time) / 0.5);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = 'bold 19px Georgia, serif';
  const w = ctx.measureText(state.message).width + 44;
  const x = (PANEL_X - w) / 2, y = VIEW_H - 64;
  ctx.fillStyle = 'rgba(6,24,32,0.88)';
  roundRect(ctx, x, y, w, 42, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.65)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 42, 12); ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.fillText(state.message, PANEL_X / 2, y + 28);
  ctx.restore();
}
