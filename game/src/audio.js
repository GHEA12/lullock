// The sound of Lullock, made on the spot with the Web Audio API: no audio files,
// nothing fetched. A low, slow pad hums underneath the session, each moon that
// settles answers with one soft chime, and the whole of it quiets as the night dims.
// Everything here is guarded: where audio cannot start, the game plays silent.

/** The pad's two low voices and the chime's two high ones. */
const PAD_FREQUENCIES = [110, 164.81];
const CHIME_FREQUENCIES = [880, 1318.51];

export function createAudio() {
  let context = null;
  let padGain = null;
  let masterGain = null;
  let muted = false;
  let started = false;

  /** Start the pad. Call from a user gesture; browsers refuse audio before one. */
  function start() {
    if (started) return;
    started = true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      masterGain = context.createGain();
      masterGain.gain.value = muted ? 0 : 0.9;
      masterGain.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = 0.05;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      padGain.connect(filter);
      filter.connect(masterGain);
      for (const frequency of PAD_FREQUENCIES) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        voice.detune.value = (frequency === PAD_FREQUENCIES[0] ? -4 : 5);
        voice.connect(padGain);
        voice.start();
      }
      // One very slow swell, so the pad breathes instead of sitting still.
      const swell = context.createOscillator();
      swell.type = 'sine';
      swell.frequency.value = 0.07;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.02;
      swell.connect(swellGain);
      swellGain.connect(padGain.gain);
      swell.start();
    } catch {
      context = null;
    }
  }

  /** One soft chime for a moon settling: two sines fading over three slow seconds. */
  function chime() {
    if (!context || !masterGain) return;
    try {
      const now = context.currentTime;
      for (const frequency of CHIME_FREQUENCIES) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
        voice.connect(gain);
        gain.connect(masterGain);
        voice.start(now);
        voice.stop(now + 3.1);
      }
    } catch {
      // A chime that cannot sound is a missed chime, never a broken game.
    }
  }

  /** Follow the night: `level` is 1 at the bright opening, QUIET_AT_REST at rest. */
  function setLevel(level) {
    if (!context || !padGain) return;
    try {
      padGain.gain.setTargetAtTime(0.05 * level, context.currentTime, 1.2);
    } catch {
      // The pad keeps its last level.
    }
  }

  function toggleMuted() {
    muted = !muted;
    if (context && masterGain) {
      try {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, context.currentTime, 0.2);
      } catch {
        // The mute state still flips for the button label.
      }
    }
    return muted;
  }

  return { start, chime, setLevel, toggleMuted, isMuted: () => muted };
}
