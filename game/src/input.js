// Hands on the dial: drag the ring around its centre, or hold the arrow keys. A drag
// turns the dial by the angle the pointer sweeps, so the dial follows the hand; a
// released drag keeps a little of its motion and lets it glide to a stop. Clicks are
// reported separately, so the main loop can answer the buttons.

import { FIELD, KEY_DEGREES_PER_SECOND } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const DIAL_CENTRE = { x: FIELD.width / 2, y: 360 };
const DIAL_RADIUS = 220;

export function createInput(canvas) {
  const keys = new Set();
  let dragging = false;
  let lastPointerAngle = 0;
  let turnVelocity = 0;
  let lastTurn = 0;
  const clicks = [];

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    return Math.atan2(y - DIAL_CENTRE.y, x - DIAL_CENTRE.x) * (180 / Math.PI);
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const at = pointerPosition(event);
    const distance = Math.hypot(at.x - DIAL_CENTRE.x, at.y - DIAL_CENTRE.y);
    clicks.push(at);
    if (distance < DIAL_RADIUS + 70) {
      dragging = true;
      lastPointerAngle = pointerAngle(event);
      turnVelocity = 0;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a nicety; the drag works without it.
      }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    let delta = angle - lastPointerAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastPointerAngle = angle;
    lastTurn = delta;
    turnVelocity = delta;
  });

  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      keys.add(event.key);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      clicks.push({ confirm: true });
    } else if (event.key === 'm' || event.key === 'M') {
      clicks.push({ mute: true });
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
  });

  /** The turn for this frame, in degrees: keys, the drag, then the drag's glide. */
  function takeTurn(dt) {
    let turn = 0;
    if (keys.has('ArrowLeft')) turn -= KEY_DEGREES_PER_SECOND * dt;
    if (keys.has('ArrowRight')) turn += KEY_DEGREES_PER_SECOND * dt;
    if (dragging) {
      turn += lastTurn;
      lastTurn = 0;
    } else if (Math.abs(turnVelocity) > 0.05) {
      turn += turnVelocity;
      turnVelocity *= 0.92;
    } else {
      turnVelocity = 0;
    }
    return turn;
  }

  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }

  function isDragging() {
    return dragging;
  }

  return { takeTurn, takeClicks, isDragging };
}
