// Neon Street Cup — the ball: free physics, dribbling, shots that rise,
// wall bounces, and goal-line detection.

import {
  PITCH, PITCH_CX, PITCH_CY, PITCH_RIGHT, PITCH_BOTTOM, GOAL, BALL_R,
} from './config.js';
import { clamp } from './random.js';

const GRAVITY = 520; // px/s^2 pulling the ball's height back down
const WALL_BOUNCE = 0.55;

export class Ball {
  constructor() {
    this.trail = [];
    this.reset();
  }

  reset() {
    this.x = PITCH_CX;
    this.y = PITCH_CY;
    this.z = 0; // height above the grass: shots rise, then drop
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.owner = null; // the Player dribbling it, or null when loose
    this.lastTouch = null;
    this.trail.length = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // A loose ball rolls with friction, bounces off the arena walls, and
  // remembers a short trail so fast shots read at speed.
  updateFree(dt) {
    const drag = Math.exp(-1.35 * dt);
    this.vx *= drag;
    this.vy *= drag;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.z > 0 || this.vz !== 0) {
      this.vz -= GRAVITY * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
      }
    }

    this.bounceOffWalls();
    this.trail.push({ x: this.x, y: this.y - this.z });
    if (this.trail.length > 10) this.trail.shift();
  }

  bounceOffWalls() {
    const inMouth = Math.abs(this.y - PITCH_CY) < GOAL.mouth / 2;
    const leftEdge = PITCH.x - (inMouth ? GOAL.depth : 0);
    const rightEdge = PITCH_RIGHT + (inMouth ? GOAL.depth : 0);
    if (this.x < leftEdge + BALL_R) {
      this.x = leftEdge + BALL_R;
      this.vx = Math.abs(this.vx) * WALL_BOUNCE;
    } else if (this.x > rightEdge - BALL_R) {
      this.x = rightEdge - BALL_R;
      this.vx = -Math.abs(this.vx) * WALL_BOUNCE;
    }
    if (this.y < PITCH.y + BALL_R) {
      this.y = PITCH.y + BALL_R;
      this.vy = Math.abs(this.vy) * WALL_BOUNCE;
    } else if (this.y > PITCH_BOTTOM - BALL_R) {
      this.y = PITCH_BOTTOM - BALL_R;
      this.vy = -Math.abs(this.vy) * WALL_BOUNCE;
    }
  }

  // True when the whole ball crossed a goal line inside the mouth, low
  // enough to count: a shot that sails over the bar does not count.
  crossedGoalLine() {
    const inMouth = Math.abs(this.y - PITCH_CY) < GOAL.mouth / 2 - BALL_R;
    if (!inMouth || this.z > 30) return 0;
    if (this.x < PITCH.x - GOAL.depth + 4) return -1; // into the left goal
    if (this.x > PITCH_RIGHT + GOAL.depth - 4) return 1; // into the right goal
    return 0;
  }

  kick(vx, vy, vz, player) {
    this.owner = null;
    this.vx = vx;
    this.vy = vy;
    this.vz = vz || 0;
    this.lastTouch = player;
  }

  draw(ctx) {
    // Motion trail for fast balls.
    if (this.speed > 320) {
      for (let i = 0; i < this.trail.length; i++) {
        const p = this.trail[i];
        ctx.globalAlpha = (i / this.trail.length) * 0.25;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, BALL_R * (0.4 + 0.6 * (i / this.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Ground shadow shrinks as the ball rises.
    const shadowScale = clamp(1 - this.z / 220, 0.35, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 5, BALL_R * 1.2 * shadowScale, BALL_R * 0.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // The ball itself, lifted by its height.
    const by = this.y - this.z;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1c2733';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.x, by, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath();
    ctx.arc(this.x - 1.5, by - 1.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
