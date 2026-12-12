// Lanterndeep — entry point and game loop. Owns the screen state machine,
// oil drain, depth completion and wiring input/audio/rendering together.

import { VIEW_W, VIEW_H, DEPTHS, COMPASS_OIL_COST, depthScore, starRating } from './config.js';
import { createGameState, startDepth, storeSave, exploredFraction, showMessage, burstParticles } from './world-state.js';
import { updatePlayer } from './player.js';
import { updateShades } from './shades.js';
import { drawMaze, updateCamera } from './render-maze.js';
import { drawMinimap } from './render-minimap.js';
import { drawHud } from './hud.js';
import { drawTitleScreen, drawCompleteScreen, drawPauseScreen, drawHelpScreen, drawDarkScreen } from './screens.js';
import { createInput } from './input.js';
import { AudioSynth } from './audio-synth.js';
import { parseShotParams, applyShotState } from './shot-states.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = createGameState();
state.buttons = [];
state.mouse = { x: -100, y: -100 };
const audio = new AudioSynth();

const shot = parseShotParams();
if (shot) {
  applyShotState(state, shot.shot, shot.seed);
} else {
  startDepth(state, 0, state.seed); // title backdrop ruin
  state.screen = 'title';
}

function beginDepth(depthIndex) {
  startDepth(state, depthIndex, state.seed + depthIndex * 1013);
  state.screen = 'playing';
  state.fade = 1;
  state.fadeTarget = 0;
  showMessage(state, 'Depth ' + (depthIndex + 1) + ' — ' + DEPTHS[depthIndex].name + '. Find the EXIT glow!', 3.4);
}

function completeDepth() {
  const depthIndex = state.depthIndex;
  const score = depthScore(depthIndex, state.runTime, state.steps, state.starsGot, state.oil);
  const previousBest = state.save.best[depthIndex];
  const isBestTime = !previousBest || state.runTime < previousBest.time;
  if (!previousBest || score > previousBest.score) {
    state.save.best[depthIndex] = { time: Math.round(state.runTime), score };
  }
  state.save.unlocked = Math.max(state.save.unlocked, Math.min(DEPTHS.length, depthIndex + 2));
  state.save.totalScore += score;
  if (!state.shotMode) storeSave(state.save);
  state.score += score;
  state.lastResult = {
    depthIndex,
    time: state.runTime,
    steps: state.steps,
    stars: state.starsGot,
    totalStars: state.depth.stars.length,
    oil: state.oil,
    explored: exploredFraction(state),
    rating: starRating(state.runTime, state.steps, state.depth.parTime, state.depth.parSteps),
    score,
    isBestTime,
  };
  audio.exitFanfare();
  burstParticles(state, state.player.x, state.player.y, '#4df3e0', 42, 3.6);
  burstParticles(state, state.player.x, state.player.y, '#ffc857', 30, 2.8);
  state.screen = depthIndex >= DEPTHS.length - 1 ? 'win' : 'complete';
}

const handlers = {
  onFirstInteraction() { audio.ensureStarted(); },
  onRouteCharted() { audio.uiClick(); },
  onCompassPulse() {
    if (state.screen !== 'playing') return;
    if (state.oil <= COMPASS_OIL_COST + 1) {
      showMessage(state, 'Too little oil for a compass pulse!');
      return;
    }
    state.oil -= COMPASS_OIL_COST;
    state.compassUntil = state.time + 2.6;
    audio.compassPulse();
    showMessage(state, 'Compass pulse — follow the golden arrow (−4 oil)', 1.8);
  },
  onPauseToggle() {
    if (state.screen === 'playing') state.screen = 'paused';
    else if (state.screen === 'paused' || state.screen === 'help') state.screen = 'playing';
    audio.uiClick();
  },
  onRestart() {
    if (['playing', 'paused', 'dark'].includes(state.screen)) beginDepth(state.depthIndex);
  },
  onMuteToggle() {
    const muted = audio.toggleMute();
    showMessage(state, muted ? 'Sound muted (M)' : 'Sound on (M)', 1.4);
  },
  onHelpToggle() {
    if (state.screen === 'playing' || state.screen === 'paused') {
      state.previousScreen = state.screen;
      state.screen = 'help';
    } else if (state.screen === 'help') {
      state.screen = state.previousScreen === 'paused' ? 'paused' : 'playing';
    }
  },
  onConfirm() {
    if (state.screen === 'title') beginDepth(0);
    else if (state.screen === 'complete') beginDepth(Math.min(DEPTHS.length - 1, state.depthIndex + 1));
    else if (state.screen === 'win' || state.screen === 'dark') beginDepth(state.depthIndex);
    else if (state.screen === 'paused') state.screen = 'playing';
  },
  onButton(id) {
    audio.ensureStarted();
    audio.uiClick();
    if (id === 'start') beginDepth(0);
    else if (id.startsWith('depth-')) beginDepth(Number(id.slice(6)));
    else if (id === 'next') beginDepth(Math.min(DEPTHS.length - 1, state.depthIndex + 1));
    else if (id === 'replay' || id === 'retry' || id === 'restart') beginDepth(state.depthIndex);
    else if (id === 'resume') state.screen = 'playing';
    else if (id === 'title') {
      startDepth(state, 0, state.seed);
      state.screen = 'title';
    } else if (id === 'pause') handlers.onPauseToggle();
    else if (id === 'mute') handlers.onMuteToggle();
    else if (id === 'help') {
      if (state.screen === 'playing') { state.previousScreen = 'playing'; state.screen = 'help'; }
    } else if (id === 'close-help') {
      state.screen = state.previousScreen === 'paused' ? 'paused' : 'playing';
    }
  },
};

const input = createInput(canvas, state, handlers);

function update(dt) {
  if (state.shotMode) return; // screenshots: one frozen, perfect frame
  state.time += dt;
  state.fade += (state.fadeTarget - state.fade) * Math.min(1, dt * 3.2);
  state.shake = Math.max(0, state.shake - dt * 2.4);
  for (const gate of state.depth.gates) {
    if (gate.opened && gate.openAnim < 1) gate.openAnim = Math.min(1, gate.openAnim + dt * 1.4);
  }
  state.particles = state.particles.filter(p => state.time - p.bornAt < p.life);
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 2.2 * dt;
    particle.vx *= (1 - dt * 1.6);
  }
  state.floaters = state.floaters.filter(f => state.time - f.bornAt < 1.6);

  if (state.screen === 'title') {
    // Slow drift over the backdrop ruin.
    state.camera = {
      x: state.depth.grid.w / 2 + Math.sin(state.time * 0.11) * 6,
      y: state.depth.grid.h / 2 + Math.cos(state.time * 0.09) * 4,
    };
    return;
  }
  if (state.screen !== 'playing') return;

  state.runTime += dt;
  const events = { reachedExit: false };
  updatePlayer(state, dt, input, audio, events);
  updateShades(state, dt, audio);
  updateCamera(state, dt);

  // Oil is the clock that bites: it drains faster the deeper you go.
  state.oil -= DEPTHS[state.depthIndex].oilDrain * dt * (state.player.moving ? 1.25 : 0.8);
  if (state.oil <= 0) {
    state.oil = 0;
    audio.lampDies();
    state.screen = 'dark';
    return;
  }
  if (events.reachedExit) completeDepth();
}

function draw() {
  ctx.fillStyle = '#05161f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    updateCameraTitleBackdrop();
    ctx.save();
    ctx.translate((VIEW_W - 928) / 2, 0); // centre the backdrop ruin full-width
    drawMaze(ctx, state);
    ctx.restore();
    drawTitleScreen(ctx, state);
  } else {
    drawMaze(ctx, state);
    drawHud(ctx, state, audio);
    drawMinimap(ctx, state); // after the HUD panel so the parchment sits on top
    if (state.screen === 'paused') drawPauseScreen(ctx, state);
    else if (state.screen === 'help') drawHelpScreen(ctx, state);
    else if (state.screen === 'complete') drawCompleteScreen(ctx, state, false);
    else if (state.screen === 'win') drawCompleteScreen(ctx, state, true);
    else if (state.screen === 'dark') drawDarkScreen(ctx, state);
  }
  if (state.fade > 0.01) {
    ctx.fillStyle = 'rgba(2,7,12,' + state.fade + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function updateCameraTitleBackdrop() {
  if (state.shotMode) return; // staged camera stands
  if (!state.camera) state.camera = { x: state.depth.grid.w / 2, y: state.depth.grid.h / 2 };
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
