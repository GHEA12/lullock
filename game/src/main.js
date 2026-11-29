// Boot and the one loop: input is read every frame, the puzzle advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The session moves between four screens: title, play, breathing and done.
//
// ?seed=N fixes the night sky. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BUTTONS, FONT, QUIET_AT_REST, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createPuzzle, EVENT_REST, EVENT_SETTLED, PHASE_BREATH, PHASE_DONE, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const puzzle = createPuzzle(createRandom(seed));
const renderer = createRenderer(canvas, FONT);

function inside(point, button) {
  return (
    point &&
    typeof point.x === 'number' &&
    point.x >= button.x &&
    point.x <= button.x + button.width &&
    point.y >= button.y &&
    point.y <= button.y + button.height
  );
}

function runShot(name) {
  stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle, audio, puzzle.state.elapsed, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    audio.start();
    puzzle.begin();
    announce('Playing. Turn the dial slowly. Settle each moon into its hollow.');
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (click.mute) {
        const muted = audio.toggleMuted();
        announce(muted ? 'Sound off.' : 'Sound on.');
        continue;
      }
      if (click.confirm) {
        if (puzzle.state.phase === PHASE_TITLE || puzzle.state.phase === PHASE_DONE) beginSession();
        continue;
      }
      if (inside(click, BUTTONS.sound)) {
        const muted = audio.toggleMuted();
        announce(muted ? 'Sound off.' : 'Sound on.');
      } else if (puzzle.state.phase === PHASE_TITLE && inside(click, BUTTONS.begin)) {
        beginSession();
      } else if (puzzle.state.phase === PHASE_DONE && inside(click, BUTTONS.again)) {
        beginSession();
      } else if (puzzle.state.phase === PHASE_TITLE) {
        // A click anywhere on the title screen begins, gently: no hunting for a button.
        beginSession();
      }
    }
  }

  function step() {
    const turn = input.takeTurn(STEP);
    const events = puzzle.step(STEP, turn);
    if (events & EVENT_SETTLED) {
      audio.chime();
      const left = puzzle.state.moons.length - puzzle.state.settledCount;
      announce(left === 0 ? 'The last moon is resting.' : `${puzzle.state.settledCount} moons resting. ${left} still to settle.`);
    }
    if (events & EVENT_REST) {
      announce('All the moons are resting. Three slow breaths, then sleep.');
    }
    audio.setLevel(1 - (1 - QUIET_AT_REST) * puzzle.progress());
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    if (puzzle.state.phase === PHASE_PLAY || puzzle.state.phase === PHASE_BREATH) {
      while (accumulator >= STEP && (puzzle.state.phase === PHASE_PLAY || puzzle.state.phase === PHASE_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(puzzle, audio, puzzle.state.elapsed, input.isDragging());
  }

  // Leaving the tab pauses the drift's sound rather than letting it play unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.setLevel(0.15);
    else audio.setLevel(1 - (1 - QUIET_AT_REST) * puzzle.progress());
  });
  window.addEventListener('resize', () => renderer.resize());

  renderer.resize();
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
