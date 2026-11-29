// The puzzle itself: one dial, six moons, six hollows. The dial turns slowly on its
// own and faster under the player's hand; each moon that drifts over its hollow
// settles into it with a soft chime. When the last moon settles, the dial rests and
// the session closes on three slow breaths. There is no score, no timer and no fail:
// a moon that misses its hollow simply comes around again on the next slow turn.

import {
  BREATH,
  DIAL_START_DEGREES,
  DRIFT_DEGREES_PER_SECOND,
  HOLLOW_ANGLES,
  MOONS,
  REST_BEFORE_BREATH,
  SETTLE_TOLERANCE_DEGREES,
} from './config.js';
import { angleDifference, clamp } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_DONE = 'done';

/** A settling is reported to the caller, so it can play the chime and count it. */
export const EVENT_SETTLED = 1;
export const EVENT_REST = 2;

/**
 * Make the puzzle's state. `random` seeds the night (stars, fireflies); the dial
 * itself always starts from the same place so every session opens alike.
 */
export function createPuzzle(random) {
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 560,
      radius: 0.6 + random() * 1.4,
      twinkle: random() * Math.PI * 2,
      speed: 0.4 + random() * 0.9,
    });
  }
  const fireflies = [];
  for (let index = 0; index < 14; index += 1) {
    fireflies.push({
      x: 80 + random() * 1120,
      y: 480 + random() * 180,
      drift: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.5,
      glow: random() * Math.PI * 2,
    });
  }

  const state = {
    phase: PHASE_TITLE,
    dialDegrees: DIAL_START_DEGREES,
    moons: MOONS.map((moon, index) => ({
      ...moon,
      slotDegrees: HOLLOW_ANGLES[index],
      seatDegrees: index * 60,
      settled: false,
      settleTime: 0,
    })),
    settledCount: 0,
    restTime: 0,
    breathTime: 0,
    breathsDone: 0,
    elapsed: 0,
    stars,
    fireflies,
  };

  function progress() {
    return state.settledCount / state.moons.length;
  }

  /** How dark the night is now: 0 at the bright opening, DIM_AT_REST when all rest. */
  function dimness() {
    return progress();
  }

  /** Where a moon sits right now: its hollow, once settled, else its seat on the dial. */
  function moonAngle(moon) {
    if (moon.settled) return moon.slotDegrees;
    return state.dialDegrees + moon.seatDegrees;
  }

  function settle(moon, now) {
    moon.settled = true;
    moon.settleTime = now;
    state.settledCount += 1;
  }

  function begin() {
    if (state.phase === PHASE_TITLE || state.phase === PHASE_DONE) {
      state.phase = PHASE_PLAY;
      state.dialDegrees = DIAL_START_DEGREES;
      for (const moon of state.moons) {
        moon.settled = false;
        moon.settleTime = 0;
      }
      state.settledCount = 0;
      state.restTime = 0;
      state.breathTime = 0;
      state.breathsDone = 0;
    }
  }

  /**
   * Advance the puzzle by `dt` seconds. `turnDegrees` is the player's turn this step
   * (0 when the hand is still); the dial's own slow drift is added inside. Returns
   * EVENT_SETTLED when a moon settles, EVENT_REST when the last one does.
   */
  function step(dt, turnDegrees) {
    state.elapsed += dt;
    if (state.phase === PHASE_PLAY) {
      state.dialDegrees = (state.dialDegrees + (DRIFT_DEGREES_PER_SECOND * dt + turnDegrees)) % 360;
      let event = 0;
      for (const moon of state.moons) {
        if (moon.settled) continue;
        if (Math.abs(angleDifference(moon.slotDegrees, moonAngle(moon))) <= SETTLE_TOLERANCE_DEGREES) {
          settle(moon, state.elapsed);
          event |= EVENT_SETTLED;
        }
      }
      if (state.settledCount === state.moons.length) {
        state.phase = PHASE_BREATH;
        state.restTime = 0;
        state.breathTime = 0;
        state.breathsDone = 0;
        event |= EVENT_REST;
      }
      return event;
    }
    if (state.phase === PHASE_BREATH) {
      state.restTime += dt;
      if (state.restTime < REST_BEFORE_BREATH) return 0;
      state.breathTime += dt;
      const breathLength = BREATH.inSeconds + BREATH.outSeconds;
      state.breathsDone = Math.min(BREATH.count, Math.floor(state.breathTime / breathLength));
      if (state.breathTime >= breathLength * BREATH.count) {
        state.phase = PHASE_DONE;
      }
      return 0;
    }
    return 0;
  }

  /** Where the breathing cue is now: 0 at the start of a breath in, 1 at its end. */
  function breathPhase() {
    const breathLength = BREATH.inSeconds + BREATH.outSeconds;
    const within = state.breathTime % breathLength;
    const breathing = state.restTime >= REST_BEFORE_BREATH;
    if (!breathing) return { amount: 0, breathingIn: true, started: false };
    if (within < BREATH.inSeconds) {
      return { amount: clamp(within / BREATH.inSeconds, 0, 1), breathingIn: true, started: true };
    }
    return {
      amount: clamp(1 - (within - BREATH.inSeconds) / BREATH.outSeconds, 0, 1),
      breathingIn: false,
      started: true,
    };
  }

  return { state, progress, dimness, moonAngle, begin, step, breathPhase };
}
