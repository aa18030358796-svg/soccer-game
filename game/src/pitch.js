// Neon Street Cup — draws the pitch: striped neon-lit grass, white markings,
// two goals with nets, and the crowd that rings the arena.

import { PITCH, PITCH_CX, PITCH_CY, PITCH_RIGHT, PITCH_BOTTOM, GOAL, CROWD_COLORS } from './config.js';

const LINE = '#eaf6ff';
const STRIPE_A = '#177245';
const STRIPE_B = '#1b8250';
const NEON_CYAN = '#37e6c8';
const NEON_PINK = '#ff4d8d';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Build the crowd once per page load: dots in the strips around the pitch.
export function makeCrowd(rng, count = 420) {
  const dots = [];
  for (let i = 0; i < count; i++) {
    const zone = rng();
    let x;
    let y;
    if (zone < 0.36) {
      // Left stand.
      x = 8 + rng() * (PITCH.x - 16);
      y = PITCH.y + rng() * PITCH.h;
    } else if (zone < 0.72) {
      // Right stand.
      x = PITCH_RIGHT + 8 + rng() * (PITCH.x - 16);
      y = PITCH.y + rng() * PITCH.h;
    } else {
      // Bottom stand.
      x = PITCH.x + rng() * PITCH.w;
      y = PITCH_BOTTOM + 8 + rng() * 36;
    }
    dots.push({
      x,
      y,
      color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
      phase: rng() * Math.PI * 2,
      size: 2 + rng() * 2.4,
    });
  }
  return dots;
}

export function drawCrowd(ctx, crowd, time, excitement) {
  for (const dot of crowd) {
    const bounce = excitement > 0
      ? Math.abs(Math.sin(time * 9 + dot.phase)) * 5 * excitement
      : Math.sin(time * 1.6 + dot.phase) * 0.7;
    ctx.fillStyle = dot.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - bounce, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGoal(ctx, side) {
  // side: -1 for the left goal, +1 for the right goal.
  const mouthTop = PITCH_CY - GOAL.mouth / 2;
  const mouthBottom = PITCH_CY + GOAL.mouth / 2;
  const outerX = side < 0 ? PITCH.x - GOAL.depth : PITCH_RIGHT;
  const innerX = side < 0 ? PITCH.x : PITCH_RIGHT;

  // Net: dark box with a crosshatch.
  ctx.fillStyle = 'rgba(6, 14, 26, 0.9)';
  ctx.fillRect(Math.min(outerX, innerX), mouthTop, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(234, 246, 255, 0.28)';
  ctx.lineWidth = 1;
  for (let gx = Math.min(outerX, innerX) + 6; gx < Math.max(outerX, innerX); gx += 8) {
    ctx.beginPath();
    ctx.moveTo(gx, mouthTop);
    ctx.lineTo(gx, mouthBottom);
    ctx.stroke();
  }
  for (let gy = mouthTop + 8; gy < mouthBottom; gy += 10) {
    ctx.beginPath();
    ctx.moveTo(Math.min(outerX, innerX), gy);
    ctx.lineTo(Math.max(outerX, innerX), gy);
    ctx.stroke();
  }

  // Posts and crossbar, glowing white.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = GOAL.post;
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(innerX, mouthTop);
  ctx.lineTo(outerX, mouthTop);
  ctx.lineTo(outerX, mouthBottom);
  ctx.lineTo(innerX, mouthBottom);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

export function drawPitch(ctx, crowd, time, excitement) {
  // Arena floor.
  ctx.fillStyle = '#0a0f1e';
  ctx.fillRect(0, 0, 1280, 720);

  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? STRIPE_A : STRIPE_B;
    ctx.fillRect(
      PITCH.x + (PITCH.w / stripes) * i,
      PITCH.y,
      PITCH.w / stripes + 1,
      PITCH.h,
    );
  }

  // Neon border glow around the pitch.
  ctx.strokeStyle = NEON_CYAN;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.shadowColor = NEON_CYAN;
  ctx.shadowBlur = 14;
  ctx.strokeRect(PITCH.x - 6, PITCH.y - 6, PITCH.w + 12, PITCH.h + 12);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // Touchlines and halfway line.
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.y);
  ctx.lineTo(PITCH_CX, PITCH_BOTTOM);
  ctx.stroke();

  // Centre circle and spot.
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes and arcs, both ends.
  for (const side of [-1, 1]) {
    const boxW = 150;
    const boxH = 300;
    const sixW = 62;
    const sixH = 170;
    const edgeX = side < 0 ? PITCH.x : PITCH_RIGHT;
    const boxX = side < 0 ? edgeX : edgeX - boxW;
    const sixX = side < 0 ? edgeX : edgeX - sixW;
    ctx.strokeRect(boxX, PITCH_CY - boxH / 2, boxW, boxH);
    ctx.strokeRect(sixX, PITCH_CY - sixH / 2, sixW, sixH);
    // Penalty spot and arc.
    const spotX = side < 0 ? PITCH.x + 108 : PITCH_RIGHT - 108;
    ctx.beginPath();
    ctx.arc(spotX, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const arcStart = side < 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2;
    const arcEnd = side < 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2;
    ctx.arc(spotX, PITCH_CY, 78, arcStart, arcEnd, side > 0);
    ctx.stroke();
    // Corner arcs, quarter circles inside the pitch.
    const corners = [
      { x: PITCH.x, y: PITCH.y, a0: 0, a1: Math.PI / 2 },
      { x: PITCH_RIGHT, y: PITCH.y, a0: Math.PI / 2, a1: Math.PI },
      { x: PITCH_RIGHT, y: PITCH_BOTTOM, a0: Math.PI, a1: Math.PI * 1.5 },
      { x: PITCH.x, y: PITCH_BOTTOM, a0: Math.PI * 1.5, a1: Math.PI * 2 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 16, c.a0, c.a1);
      ctx.stroke();
    }
  }

  drawGoal(ctx, -1);
  drawGoal(ctx, 1);

  // Pink neon kick-off marker at the centre spot.
  ctx.strokeStyle = NEON_PINK;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 2;
  ctx.shadowColor = NEON_PINK;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  drawCrowd(ctx, crowd, time, excitement);
}
