// Menu screens drawn over the ruin: title with depth select, pause, help,
// depth-complete star rating, the final win and the lamp-died retry.

import { VIEW_W, VIEW_H, PALETTE, DEPTHS, formatTime } from './config.js';
import { roundRect, drawStarShape } from './render-maze.js';

function registerButton(state, id, x, y, w, h, screen) {
  state.buttons.push({ id, x, y, w, h, screen });
}

export function drawButton(ctx, state, id, x, y, w, h, label, screen, primary = false) {
  const hovered = state.mouse && state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (primary) { grad.addColorStop(0, '#f2b84b'); grad.addColorStop(1, '#c97e1c'); }
  else { grad.addColorStop(0, hovered ? '#2a5a6e' : '#1d4557'); grad.addColorStop(1, '#12303e'); }
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = primary ? '#ffe9a8' : 'rgba(255,200,87,0.6)';
  ctx.lineWidth = hovered ? 2.6 : 1.6;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = primary ? '#3a2404' : PALETTE.cream;
  ctx.font = 'bold ' + (h > 48 ? 21 : 17) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  registerButton(state, id, x, y, w, h, screen);
}

function dimBackdrop(ctx, alpha = 0.62) {
  ctx.fillStyle = 'rgba(3,12,18,' + alpha + ')';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, x + 6, y + 8, w, h, 20); ctx.fill();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#16404f'); grad.addColorStop(1, '#0a2531');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,168,0.35)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 15); ctx.stroke();
}

export function drawTitleScreen(ctx, state) {
  state.buttons = state.buttons.filter(b => b.screen !== 'title');
  dimBackdrop(ctx, 0.55);
  const t = state.time;
  // Lantern halo behind the title.
  const halo = ctx.createRadialGradient(VIEW_W / 2, 168, 10, VIEW_W / 2, 168, 340);
  halo.addColorStop(0, 'rgba(255,190,90,' + (0.3 + Math.sin(t * 2.4) * 0.05) + ')');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, VIEW_W, 470);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.exitCyan;
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillText('✦  A  MAZE  OF  FLOODED  STONE  ✦', VIEW_W / 2, 78);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('LANTERNDEEP', VIEW_W / 2 + 4, 170);
  const titleGrad = ctx.createLinearGradient(0, 92, 0, 172);
  titleGrad.addColorStop(0, '#fff3d0'); titleGrad.addColorStop(0.55, PALETTE.gold); titleGrad.addColorStop(1, '#d98a26');
  ctx.fillStyle = titleGrad;
  ctx.fillText('LANTERNDEEP', VIEW_W / 2, 166);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText('The Cartographer\'s Maze', VIEW_W / 2, 206);
  ctx.fillStyle = '#cfe8ee';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Seven depths of drowned ruin wait below. Your lantern is your life —', VIEW_W / 2, 244);
  ctx.fillText('ink the map as you go, spend oil wisely, and find the glowing way out.', VIEW_W / 2, 270);

  // Feature chips: what the game asks of you, at a glance.
  const chips = ['🗺 Map fills as you explore', '🗝 Keys open Keeper gates', '👻 Shades drink your oil', '⏱ Timed & step-counted'];
  ctx.font = 'bold 15px Verdana, sans-serif';
  let chipX = VIEW_W / 2 - 468;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 30;
    ctx.fillStyle = 'rgba(10,37,49,0.85)';
    roundRect(ctx, chipX, 292, w, 36, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(77,243,224,0.5)'; ctx.lineWidth = 1.3;
    roundRect(ctx, chipX, 292, w, 36, 18); ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(chip, chipX + w / 2, 316);
    chipX += w + 14;
  }

  drawButton(ctx, state, 'start', VIEW_W / 2 - 170, 352, 340, 60, '▶  DESCEND — DEPTH 1', 'title', true);

  // Depth select: unlocked depths with best times.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText('CHOOSE A DEPTH', VIEW_W / 2, 452);
  const boxW = 118, gap = 12;
  const startX = VIEW_W / 2 - (DEPTHS.length * boxW + (DEPTHS.length - 1) * gap) / 2;
  DEPTHS.forEach((spec, i) => {
    const x = startX + i * (boxW + gap), y = 466;
    const unlocked = i < state.save.unlocked;
    ctx.fillStyle = unlocked ? 'rgba(29,69,87,0.92)' : 'rgba(12,28,36,0.85)';
    roundRect(ctx, x, y, boxW, 92, 12); ctx.fill();
    ctx.strokeStyle = unlocked ? 'rgba(255,200,87,0.7)' : 'rgba(120,150,160,0.3)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, x, y, boxW, 92, 12); ctx.stroke();
    ctx.fillStyle = unlocked ? PALETTE.goldBright : '#5f7d88';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(unlocked ? String(i + 1) : '🔒', x + boxW / 2, y + 40);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = unlocked ? PALETTE.cream : '#5f7d88';
    wrapText(ctx, spec.name, x + boxW / 2, y + 60, boxW - 14, 14, 2);
    const best = state.save.best[i];
    if (best) {
      ctx.fillStyle = '#aef3e6';
      ctx.font = 'bold 12px Verdana, sans-serif';
      ctx.fillText('best ' + formatTime(best.time), x + boxW / 2, y + 86);
    }
    if (unlocked) registerButton(state, 'depth-' + i, x, y, boxW, 92, 'title');
  });

  ctx.fillStyle = '#cfe8ee';
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('WASD / Arrows walk  ·  Click to chart a route  ·  SPACE compass pulse  ·  P pause  ·  R restart  ·  H help  ·  M mute', VIEW_W / 2, 606);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Every wrong turn burns oil. Every chart-star is worth the detour. Press ENTER to descend.', VIEW_W / 2, 640);
  if (state.save.totalScore > 0) {
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('Career score: ' + state.save.totalScore, VIEW_W / 2, 676);
  }
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
}

export function drawCompleteScreen(ctx, state, isFinalWin) {
  state.buttons = state.buttons.filter(b => b.screen !== 'complete');
  dimBackdrop(ctx, 0.58);
  const result = state.lastResult;
  if (!result) return;
  const w = 620, h = isFinalWin ? 585 : 555;
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.exitCyan;
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText(isFinalWin ? '✦ THE HEART OF THE LANTERNDEEP ✦' : '✦ DEPTH ' + (result.depthIndex + 1) + ' CHARTED ✦', VIEW_W / 2, y + 52);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(isFinalWin ? 'The Ruin Is Mapped!' : 'You Found the Way Out!', VIEW_W / 2, y + 104);
  ctx.fillStyle = '#cfe8ee';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText(isFinalWin
    ? 'Seven depths inked, one lantern still burning. The chart is complete.'
    : DEPTHS[result.depthIndex].name + ' is inked onto your chart.', VIEW_W / 2, y + 136);

  // Star rating.
  for (let i = 0; i < 3; i++) {
    const sx = VIEW_W / 2 + (i - 1) * 92;
    const sy = y + 196 + (i === 1 ? -14 : 0);
    const earned = i < result.rating;
    if (earned) {
      const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 52);
      glow.addColorStop(0, 'rgba(255,210,100,0.65)'); glow.addColorStop(1, 'rgba(255,210,100,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
    }
    drawStarShape(ctx, sx, sy, i === 1 ? 42 : 34);
    ctx.fillStyle = earned ? PALETTE.gold : 'rgba(120,150,160,0.3)';
    ctx.fill();
    ctx.strokeStyle = earned ? '#fff3d0' : 'rgba(120,150,160,0.5)';
    ctx.lineWidth = 2; ctx.stroke();
  }

  // Stat rows: the run, timed and counted.
  const rows = [
    ['⏱  Time', formatTime(result.time) + (result.isBestTime ? '   ★ best!' : '')],
    ['👣  Steps', String(result.steps)],
    ['★  Chart-stars', result.stars + ' / ' + result.totalStars],
    ['🪔  Oil remaining', Math.ceil(result.oil) + '%'],
    ['🗺  Map inked', Math.round(result.explored * 100) + '%'],
  ];
  ctx.font = '19px Georgia, serif';
  rows.forEach(([label, value], i) => {
    const ry = y + 268 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(label, x + 120, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(value, x + w - 120, ry);
    ctx.font = '19px Georgia, serif';
    ctx.strokeStyle = 'rgba(255,233,168,0.16)';
    ctx.beginPath(); ctx.moveTo(x + 110, ry + 10); ctx.lineTo(x + w - 110, ry + 10); ctx.stroke();
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('SCORE  ' + result.score, VIEW_W / 2, y + 268 + rows.length * 34 + 26);

  const buttonY = y + h - 78;
  if (!isFinalWin) {
    drawButton(ctx, state, 'next', VIEW_W / 2 - 250, buttonY, 240, 54, '▼ DESCEND DEEPER', 'complete', true);
    drawButton(ctx, state, 'replay', VIEW_W / 2 + 10, buttonY, 150, 54, '↻ Replay', 'complete');
    drawButton(ctx, state, 'title', VIEW_W / 2 + 172, buttonY, 110, 54, 'Title', 'complete');
  } else {
    drawButton(ctx, state, 'replay', VIEW_W / 2 - 250, buttonY, 240, 54, '↻ Chart It Again', 'complete', true);
    drawButton(ctx, state, 'title', VIEW_W / 2 + 10, buttonY, 240, 54, 'Back to Title', 'complete');
  }
}

export function drawPauseScreen(ctx, state) {
  state.buttons = state.buttons.filter(b => b.screen !== 'pause');
  dimBackdrop(ctx, 0.55);
  const w = 460, h = 380, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('Paused', VIEW_W / 2, y + 74);
  ctx.fillStyle = '#cfe8ee';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('The lantern waits. The water does not.', VIEW_W / 2, y + 108);
  drawButton(ctx, state, 'resume', VIEW_W / 2 - 150, y + 140, 300, 54, '▶ Resume', 'pause', true);
  drawButton(ctx, state, 'restart', VIEW_W / 2 - 150, y + 208, 300, 54, '↻ Restart Depth', 'pause');
  drawButton(ctx, state, 'title', VIEW_W / 2 - 150, y + 276, 300, 54, 'Back to Title', 'pause');
}

export function drawHelpScreen(ctx, state) {
  state.buttons = state.buttons.filter(b => b.screen !== 'help');
  dimBackdrop(ctx, 0.6);
  const w = 760, h = 560, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('How to Chart the Deep', VIEW_W / 2, y + 62);
  const lines = [
    ['🗺  The map', 'Your parchment inks itself as you explore. The cyan diamond is the EXIT — a faint pulse marks it even before you see it.'],
    ['🪔  Lantern oil', 'Oil drains as you walk and the light shrinks. Wrong turns cost oil. Grab flasks to refill; at 0% the lamp dies.'],
    ['🗝  Keys & gates', 'From depth 2, Keeper gates block the short route. Fetch a brass key from a dead end — or walk the long way round.'],
    ['👻  Shades', 'From depth 3, wisps patrol the corridors. A touch drinks 16 oil and knocks you back. Give them a wide berth.'],
    ['★  Chart-stars', 'Hidden in dead ends. Each is +150 score — a detour that pays if your oil allows.'],
    ['🧭  Compass pulse', 'SPACE spends 4 oil for a golden arrow toward the exit. The brass compass always leans that way for free.'],
    ['🖱  Controls', 'WASD / arrows walk · click charts a route · swipe on touch · P pause · R restart · M mute.'],
  ];
  ctx.textAlign = 'left';
  lines.forEach(([head, body], i) => {
    const ly = y + 112 + i * 58;
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(head, x + 48, ly);
    ctx.fillStyle = '#d9edf2';
    ctx.font = '15.5px Georgia, serif';
    wrapTextLeft(ctx, body, x + 48, ly + 22, w - 96, 19);
  });
  drawButton(ctx, state, 'close-help', VIEW_W / 2 - 130, y + h - 72, 260, 52, 'Back to the Maze', 'help', true);
}

function wrapTextLeft(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, ly); ly += lineHeight; line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, ly);
}

export function drawDarkScreen(ctx, state) {
  state.buttons = state.buttons.filter(b => b.screen !== 'dark');
  dimBackdrop(ctx, 0.78);
  const w = 560, h = 400, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = '52px Georgia, serif';
  ctx.fillText('🪔', VIEW_W / 2, y + 86);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('The Lamp Has Died', VIEW_W / 2, y + 140);
  ctx.fillStyle = '#cfe8ee';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Darkness folds over the chart… but a good', VIEW_W / 2, y + 182);
  ctx.fillText('cartographer always carries a second match.', VIEW_W / 2, y + 208);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('Time ' + formatTime(state.runTime) + '  ·  Steps ' + state.steps + '  ·  Stars ' + state.starsGot, VIEW_W / 2, y + 244);
  drawButton(ctx, state, 'retry', VIEW_W / 2 - 240, y + 276, 230, 56, '↻ Relight & Retry', 'dark', true);
  drawButton(ctx, state, 'title', VIEW_W / 2 + 10, y + 276, 230, 56, 'Back to Title', 'dark');
}
