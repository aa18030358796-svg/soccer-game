// Neon Street Cup — entry point: fixed-timestep loop, input wiring, and
// the screenshot modes. Human team: RED HAWKS (red). AI team: BLUE SHARKS.

import { makeRng } from './random.js';
import { makeCrowd } from './pitch.js';
import { Match } from './match.js';
import { drawFrame } from './render.js';
import { createInput } from './input.js';
import { SoundBank } from './sound.js';
import { shotMode, applyShotMode } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const mode = shotMode();
const rng = makeRng(mode.seed);
const crowd = makeCrowd(rng);
const match = new Match(rng);
const sounds = new SoundBank();

const frozen = applyShotMode(match, mode);

let lastScore = [...match.score];
let lastPhase = match.phase;

function switchPlayer(kind, x, y) {
  if (kind === 'click' && x !== undefined) {
    match.switchToNearest(x, y);
    return;
  }
  // Tab cycles control to the teammate nearest the ball.
  const mates = match.teams[0];
  let best = match.controlled;
  let bestD = Infinity;
  for (const p of mates) {
    const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
    if (p !== match.controlled && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  match.controlled = best;
}

const input = createInput(canvas, switchPlayer);
window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });
window.addEventListener('keydown', () => sounds.unlock(), { once: true });

function announce() {
  if (!statusEl) return;
  statusEl.textContent =
    `Neon Street Cup: RED HAWKS ${match.score[0]}, BLUE SHARKS ${match.score[1]}, ` +
    `${match.clockLabel} ${match.periodLabel}.`;
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
let elapsed = 0;
let shotReady = false;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (!frozen) {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      input.poll();
      const edges = input.consumeEdges();
      match.update(STEP, {
        mx: input.mx,
        my: input.my,
        sprint: input.sprint,
        tackle: input.tackle,
        shoot: edges.shoot,
        pass: edges.pass,
      });
      // Sound cues on the moments that matter.
      if (match.score[0] !== lastScore[0] || match.score[1] !== lastScore[1]) {
        sounds.whistle(false);
        lastScore = [...match.score];
      }
      if (match.phase === 'fulltime' && lastPhase !== 'fulltime') {
        sounds.whistle(true);
      }
      lastPhase = match.phase;
    }
    elapsed += dt;
    announce();
  }

  drawFrame(ctx, match, crowd, elapsed);

  if (frozen && !shotReady) {
    shotReady = true;
    document.title = 'shot-ready';
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);
