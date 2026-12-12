// Keyboard, mouse and touch input. Held keys become a movement axis;
// clicks either press a registered button or chart a walking route;
// swipes nudge the cartographer. Callbacks keep game logic out of here.

import { VIEW_W, VIEW_H, PANEL_X, TOP_BAR_H } from './config.js';
import { screenToWorld } from './render-maze.js';
import { setClickDestination } from './player.js';

export function createInput(canvas, state, handlers) {
  const held = new Set();
  const input = { axisX: 0, axisY: 0, held };

  function refreshAxis() {
    input.axisX = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    input.axisY = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
  }

  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  };

  window.addEventListener('keydown', (event) => {
    handlers.onFirstInteraction();
    if (keyMap[event.code]) {
      held.add(keyMap[event.code]);
      refreshAxis();
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Space') { handlers.onCompassPulse(); event.preventDefault(); }
    else if (event.code === 'KeyP' || event.code === 'Escape') handlers.onPauseToggle();
    else if (event.code === 'KeyR') handlers.onRestart();
    else if (event.code === 'KeyM') handlers.onMuteToggle();
    else if (event.code === 'KeyH') handlers.onHelpToggle();
    else if (event.code === 'Enter') handlers.onConfirm();
  });
  window.addEventListener('keyup', (event) => {
    if (keyMap[event.code]) { held.delete(keyMap[event.code]); refreshAxis(); }
  });
  window.addEventListener('blur', () => { held.clear(); refreshAxis(); });

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW_W,
      y: (event.clientY - rect.top) / rect.height * VIEW_H,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    state.mouse = toGameCoords(event);
  });

  canvas.addEventListener('pointerdown', (event) => {
    handlers.onFirstInteraction();
    const point = toGameCoords(event);
    state.mouse = point;
    // Buttons first (topmost registered last).
    for (let i = state.buttons.length - 1; i >= 0; i--) {
      const b = state.buttons[i];
      if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
        handlers.onButton(b.id);
        return;
      }
    }
    if (state.screen === 'playing' && point.x < PANEL_X && point.y > TOP_BAR_H) {
      const world = screenToWorld(state, point.x, point.y);
      if (setClickDestination(state, Math.floor(world.x), Math.floor(world.y))) {
        handlers.onRouteCharted();
      }
    }
  });

  // Touch swipe: a flick sets a short walking direction.
  let touchStart = null;
  canvas.addEventListener('touchstart', (event) => {
    handlers.onFirstInteraction();
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', (event) => {
    if (!touchStart || state.screen !== 'playing') return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.hypot(dx, dy) < 24) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    held.add(dir);
    refreshAxis();
    setTimeout(() => { held.delete(dir); refreshAxis(); }, 420);
  }, { passive: true });

  return input;
}
