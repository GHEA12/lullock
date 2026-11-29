// The screenshot scenes behind ?shot=start|play|end. Each one plays the real puzzle
// forward from a fresh dial, steered by a simple autopilot that turns the dial toward
// the nearest unsettled moon's hollow, so the frame is what a short session really
// looks like and the same seed always gives the same frame:
//   start — the title screen, the night at its brightest, no moon settled;
//   play  — mid-session, three moons resting, the scene already dimmer and quieter;
//   end   — the closing breath, every moon home, the night at its darkest.

import { PHASE_BREATH, PHASE_DONE, PHASE_TITLE } from './puzzle.js';
import { STEP } from './config.js';
import { angleDifference } from './random.js';

const PLAY_SETTLED = 3;
/** How far the autopilot turns the dial in one step, in degrees: unhurried, like a hand. */
const AUTOPILOT_DEGREES_PER_STEP = 1.1;
/** Cap the simulated session, in seconds, so a shot never runs away. */
const SESSION_LIMIT_SECONDS = 600;

function nearestUnsettled(puzzle) {
  const state = puzzle.state;
  let best = null;
  let bestDistance = Infinity;
  for (const moon of state.moons) {
    if (moon.settled) continue;
    const distance = Math.abs(angleDifference(moon.slotDegrees, puzzle.moonAngle(moon)));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = moon;
    }
  }
  return best === null ? null : { moon: best, distance: bestDistance };
}

/** Turn the dial toward the nearest unsettled moon until `wanted` moons have settled. */
function settleMoons(puzzle, wanted) {
  const limit = SESSION_LIMIT_SECONDS / STEP;
  for (let index = 0; index < limit; index += 1) {
    if (puzzle.state.settledCount >= wanted) return;
    const target = nearestUnsettled(puzzle);
    if (target === null) return;
    const direction = Math.sign(angleDifference(target.moon.slotDegrees, puzzle.moonAngle(target.moon))) || 1;
    const turn = Math.min(AUTOPILOT_DEGREES_PER_STEP, target.distance) * direction;
    puzzle.step(STEP, turn);
  }
}

/**
 * Set `puzzle` to the named scene and return the phase to draw over it.
 * Any other name stages the start.
 */
export function stageShot(name, puzzle) {
  puzzle.begin();
  if (name !== 'play' && name !== 'end') {
    // The start scene is the title itself: reset the dial and show the opening.
    puzzle.state.phase = PHASE_TITLE;
    return;
  }
  if (name === 'play') {
    settleMoons(puzzle, PLAY_SETTLED);
    return;
  }
  // The end scene: every moon home, then breathe into the middle of the second breath.
  settleMoons(puzzle, puzzle.state.moons.length);
  const limit = SESSION_LIMIT_SECONDS / STEP;
  for (let index = 0; index < limit; index += 1) {
    puzzle.step(STEP, 0);
    if (puzzle.state.phase === PHASE_DONE) break;
    if (puzzle.state.phase === PHASE_BREATH && puzzle.state.breathTime > 12) break;
  }
}
