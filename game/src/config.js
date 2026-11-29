// Lullock: every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How fast the dial drifts on its own, degrees a second: a slow turn, never a spin. */
export const DRIFT_DEGREES_PER_SECOND = 1.6;

/** How fast the arrow keys turn the dial, degrees a second. */
export const KEY_DEGREES_PER_SECOND = 55;

/** How close, in degrees, a moon must be to its hollow before it settles into it. */
export const SETTLE_TOLERANCE_DEGREES = 6;

/** The six moons, one per hollow: their phase (0 new .. 1 full) and their soft hue. */
export const MOONS = [
  { phase: 0.12, hue: '#e8d9a8', name: 'New crescent' },
  { phase: 0.3, hue: '#d9c9f2', name: 'Young moon' },
  { phase: 0.5, hue: '#f2d7c9', name: 'Half moon' },
  { phase: 0.72, hue: '#c9e2f2', name: 'Waxing moon' },
  { phase: 0.92, hue: '#f7ecc8', name: 'Nearly full' },
  { phase: 1.0, hue: '#fdf6dd', name: 'Full moon' },
];

/** Where each hollow sits on the dial, in degrees: deliberately uneven, so the moons
 *  settle one at a time as the dial turns instead of all at once. */
export const HOLLOW_ANGLES = [-152, -96, -38, 24, 82, 141];

/** The moons start on the dial 60 degrees apart, from this offset. */
export const DIAL_START_DEGREES = 18;

/** How dark the night gets, as an overlay alpha, once every moon has settled. */
export const DIM_AT_REST = 0.62;

/** How quiet the sound gets, as a fraction of its opening volume, once all moons settle. */
export const QUIET_AT_REST = 0.22;

/** One slow breath: seconds in, seconds out. Three breaths close the session. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

/** The pause, in seconds, between the last moon settling and the first breath. */
export const REST_BEFORE_BREATH = 2.5;

export const PALETTE = {
  skyTop: '#1c2340',
  skyBottom: '#0a0d1f',
  hillFar: '#141a33',
  hillNear: '#0d1126',
  star: '#f4ecd2',
  dialRing: '#8d97c4',
  hollow: '#3a4266',
  dialFace: '#232a4a',
  text: '#f2ead6',
  muted: '#a9b0d0',
  breathRing: '#e8d9a8',
  button: '#2c355e',
  buttonText: '#f2ead6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Buttons, in logical coordinates: the renderer draws them, the input hit-tests them. */
export const BUTTONS = {
  begin: { x: 540, y: 592, width: 200, height: 56 },
  again: { x: 540, y: 656, width: 200, height: 56 },
  sound: { x: 1152, y: 24, width: 104, height: 36 },
};
