// A small seeded random source (mulberry32), so a screenshot seed always stages the
// same night sky: the same stars, the same fireflies, the same starting dial.

/** Make a random function from a 32-bit seed: each call returns a number in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** The shortest signed turn, in degrees, from `from` to `to`, in (-180, 180]. */
export function angleDifference(to, from) {
  let diff = (to - from) % 360;
  if (diff > 180) diff -= 360;
  if (diff <= -180) diff += 360;
  return diff;
}

/** Clamp a number between a low and a high bound. */
export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
