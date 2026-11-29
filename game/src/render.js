// Painting the night: a canvas in the fixed 1280x720 field, scaled to the window.
// The scene is drawn, then a dark veil is laid over it in proportion to the moons
// that have settled, and only then the words, so the text stays readable as the
// night deepens. Nothing here is an image: every star, hill and moon is drawn.

import { BUTTONS, DIM_AT_REST, FIELD, PALETTE } from './config.js';
import { clamp } from './random.js';
import { PHASE_BREATH, PHASE_DONE, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';

const CENTRE = { x: FIELD.width / 2, y: 360 };
const DIAL_RADIUS = 220;
const MOON_ORBIT = 190;
const CENTRE_MOON_RADIUS = 58;

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function pointOn(angleDegrees, radius) {
  return {
    x: CENTRE.x + Math.cos(toRadians(angleDegrees)) * radius,
    y: CENTRE.y + Math.sin(toRadians(angleDegrees)) * radius,
  };
}

/** One moon phase: a pale disc with a shadow circle slid across it, 0 new to 1 full.
 *  `strength` fades the whole moon, for one drawn again over the dimming veil. */
function drawMoon(ctx, x, y, radius, phase, hue, glow, strength = 1) {
  ctx.save();
  if (glow > 0) {
    ctx.shadowColor = hue;
    ctx.shadowBlur = 18 * glow;
  }
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = hue;
  ctx.globalAlpha = 0.92 * strength;
  ctx.fill();
  ctx.globalAlpha = strength;
  ctx.shadowBlur = 0;
  // The shadow: full at a new moon, gone at a full one, sliding from the left.
  const shadowOffset = radius * (1.6 - 1.6 * clamp(phase, 0, 1));
  ctx.beginPath();
  ctx.arc(x - shadowOffset, y, radius * 1.02, 0, Math.PI * 2);
  ctx.fillStyle = '#10142a';
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, dim) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  void dim;
}

function drawStars(ctx, stars, time) {
  for (const star of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.twinkle);
    ctx.globalAlpha = 0.35 + 0.55 * twinkle;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.star;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(320, 560, 640, 620);
  ctx.quadraticCurveTo(960, 668, 1280, 600);
  ctx.lineTo(1280, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 690);
  ctx.quadraticCurveTo(420, 630, 800, 678);
  ctx.quadraticCurveTo(1080, 706, 1280, 672);
  ctx.lineTo(1280, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function drawFireflies(ctx, fireflies, time) {
  for (const fly of fireflies) {
    const x = fly.x + Math.sin(time * fly.speed + fly.drift) * 26;
    const y = fly.y + Math.cos(time * fly.speed * 0.8 + fly.drift) * 12;
    const glow = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.4 + fly.glow));
    ctx.globalAlpha = glow;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = '#e8d9a8';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDial(ctx, puzzle, time) {
  const state = puzzle.state;
  // The dial's face, turning with it: faint spokes so the slow turn can be seen.
  ctx.save();
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, DIAL_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.dialFace;
  ctx.fill();
  ctx.strokeStyle = 'rgba(141, 151, 196, 0.25)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 12; index += 1) {
    const angle = toRadians(state.dialDegrees + index * 30);
    ctx.beginPath();
    ctx.moveTo(CENTRE.x + Math.cos(angle) * 84, CENTRE.y + Math.sin(angle) * 84);
    ctx.lineTo(CENTRE.x + Math.cos(angle) * (DIAL_RADIUS - 12), CENTRE.y + Math.sin(angle) * (DIAL_RADIUS - 12));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, DIAL_RADIUS, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.dialRing;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // The hollows, fixed to the night: dashed arcs where each moon belongs.
  for (const moon of state.moons) {
    const at = pointOn(moon.slotDegrees, MOON_ORBIT);
    ctx.save();
    ctx.beginPath();
    ctx.arc(at.x, at.y, 34, 0, Math.PI * 2);
    ctx.setLineDash([6, 7]);
    ctx.strokeStyle = moon.settled ? moon.hue : PALETTE.hollow;
    ctx.lineWidth = moon.settled ? 2.5 : 2;
    ctx.globalAlpha = moon.settled ? 0.95 : 0.8;
    ctx.stroke();
    ctx.restore();
  }

  // The moons on the dial: unsettled ones ride it around, settled ones rest in place.
  for (const moon of state.moons) {
    const at = pointOn(puzzle.moonAngle(moon), MOON_ORBIT);
    const pulse = moon.settled ? 0.6 + 0.4 * Math.sin(time * 1.2 + moon.settleTime) : 0;
    drawMoon(ctx, at.x, at.y, 26, moon.phase, moon.hue, moon.settled ? 0.7 + 0.3 * pulse : 0);
  }

  // The moon at the centre waxes as the others settle: the night's own progress.
  const fullness = 0.06 + 0.94 * puzzle.progress();
  drawMoon(ctx, CENTRE.x, CENTRE.y, CENTRE_MOON_RADIUS, fullness, '#fdf6dd', 0.5 * puzzle.progress());
}

function drawSettledStars(ctx, puzzle) {
  const state = puzzle.state;
  for (let index = 0; index < state.moons.length; index += 1) {
    const x = CENTRE.x - 75 + index * 30;
    const y = CENTRE.y + DIAL_RADIUS + 26;
    ctx.save();
    ctx.globalAlpha = state.moons[index].settled ? 0.95 : 0.28;
    ctx.fillStyle = state.moons[index].settled ? state.moons[index].hue : PALETTE.muted;
    ctx.beginPath();
    ctx.arc(x, y, state.moons[index].settled ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawButton(ctx, button, label, font) {
  ctx.save();
  roundRect(ctx, button.x, button.y, button.width, button.height, 28);
  ctx.fillStyle = PALETTE.button;
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 234, 214, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.buttonText;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, button.x + button.width / 2, button.y + button.height / 2 + 1);
  ctx.restore();
}

function drawSoundButton(ctx, muted) {
  const button = BUTTONS.sound;
  ctx.save();
  roundRect(ctx, button.x, button.y, button.width, button.height, 18);
  ctx.fillStyle = 'rgba(44, 53, 94, 0.8)';
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(muted ? 'Sound off' : 'Sound on', button.x + button.width / 2, button.y + button.height / 2 + 1);
  ctx.restore();
}

function drawTitle(ctx, font) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `300 64px ${font}`;
  ctx.fillText('Lullock', CENTRE.x, 100);
  ctx.font = `300 22px ${font}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('the bedtime puzzle that dims you to sleep', CENTRE.x, 136);
  ctx.font = `18px ${font}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Drag the dial to turn it. Settle each moon into its hollow.', CENTRE.x, 678);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('No hurry. No score. Just the night, getting darker and quieter.', CENTRE.x, 704);
  drawButton(ctx, BUTTONS.begin, 'Begin, softly', `20px ${font}`);
  ctx.restore();
}

function drawPlayHint(ctx, font, dragging) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `17px ${font}`;
  ctx.fillText(
    dragging ? 'Easy… let the dial turn.' : 'Drag the ring, or use ← →  ·  the night dims as the moons rest',
    CENTRE.x,
    692,
  );
  ctx.restore();
}

function drawBreath(ctx, puzzle, font) {
  const breath = puzzle.breathPhase();
  const state = puzzle.state;
  const radius = 46 + 74 * breath.amount;
  ctx.save();
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y - 40, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(232, 217, 168, 0.16)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.breathRing;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.9;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  if (state.phase === PHASE_BREATH && !breath.started) {
    ctx.font = `300 30px ${font}`;
    ctx.fillText('All the moons are resting.', CENTRE.x, 606);
    ctx.font = `18px ${font}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Stay a moment. Three slow breaths, then sleep.', CENTRE.x, 640);
  } else if (state.phase === PHASE_BREATH) {
    ctx.font = `300 34px ${font}`;
    ctx.fillText(breath.breathingIn ? 'Breathe in…' : 'Breathe out…', CENTRE.x, 606);
    ctx.font = `18px ${font}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Slow breath ${Math.min(state.breathsDone + 1, 3)} of 3`, CENTRE.x, 640);
  }
  ctx.restore();
}

function drawDone(ctx, font) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `300 44px ${font}`;
  ctx.fillText('Sleep well.', CENTRE.x, 606);
  ctx.font = `18px ${font}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The night is dark, the room is quiet, the moons are home.', CENTRE.x, 640);
  drawButton(ctx, BUTTONS.again, 'Begin again', `20px ${font}`);
  ctx.restore();
}

export function createRenderer(canvas, font) {
  const ctx = canvas.getContext('2d');
  const deviceScale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = FIELD.width * deviceScale;
  canvas.height = FIELD.height * deviceScale;
  ctx.scale(deviceScale, deviceScale);

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }

  /** Paint one frame: scene, then the dimming veil, then the words. */
  function draw(puzzle, audio, time, dragging) {
    const state = puzzle.state;
    const dim = puzzle.dimness() * DIM_AT_REST;
    drawSky(ctx, dim);
    drawStars(ctx, state.stars, time);
    drawHills(ctx);
    drawFireflies(ctx, state.fireflies, time);
    drawDial(ctx, puzzle, time);
    // The veil: the scene dims and quiets together as the moons settle.
    if (dim > 0) {
      ctx.fillStyle = `rgba(3, 5, 16, ${dim.toFixed(3)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      // The one light the veil does not take: the centre moon, waxed full by the
      // settled moons, still glowing through the dark.
      const fullness = 0.06 + 0.94 * puzzle.progress();
      drawMoon(ctx, CENTRE.x, CENTRE.y, CENTRE_MOON_RADIUS, fullness, '#fdf6dd', 0.6, 0.35 + 0.55 * puzzle.progress());
    }
    if (state.phase === PHASE_TITLE) drawTitle(ctx, font);
    if (state.phase === PHASE_PLAY) {
      drawSettledStars(ctx, puzzle);
      drawPlayHint(ctx, font, dragging);
    }
    if (state.phase === PHASE_BREATH) drawBreath(ctx, puzzle, font);
    if (state.phase === PHASE_DONE) drawDone(ctx, font);
    drawSoundButton(ctx, audio.isMuted());
  }

  return { draw, resize };
}
