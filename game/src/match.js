// Neon Street Cup — the match: kickoff, the 90-second clock, goals,
// golden-goal overtime, full time, and the confetti that follows a goal.

import {
  PITCH, PITCH_CX, PITCH_CY, PITCH_RIGHT, PITCH_BOTTOM, GOAL,
  MATCH_SECONDS, PLAYER_R, BALL_R, TEAMS, CONFETTI_COLORS,
} from './config.js';
import { Ball } from './ball.js';
import { createTeams, updatePlayerAI, bestPassTarget } from './players.js';
import { clamp, dist, angleTo, range } from './random.js';

const KICKOFF_PAUSE = 1.1;
const GOAL_PAUSE = 2.6;
const PASS_SPEED = 560;

export class Match {
  constructor(rng) {
    this.rng = rng;
    this.ball = new Ball();
    this.teams = createTeams();
    this.score = [0, 0];
    this.clock = 0; // seconds of play, shown as minutes
    this.phase = 'kickoff'; // kickoff | play | goal | fulltime
    this.phaseTimer = KICKOFF_PAUSE;
    this.kickoffTeam = 0;
    this.goldenGoal = false;
    this.winner = -1;
    this.banner = 'KICK OFF';
    this.bannerSub = 'RED HAWKS to start';
    this.bannerTimer = 0;
    this.lastScorer = -1;
    this.excitement = 0;
    this.confetti = [];
    this.controlled = this.teams[0][4]; // the human starts on the forward
    this.resetPositions(0);
    this.ball.owner = this.teams[0][4];
  }

  get periodLabel() {
    if (this.phase === 'fulltime') return 'FULL TIME';
    if (this.goldenGoal) return 'GOLDEN GOAL';
    return this.clock < 45 ? '1ST HALF' : '2ND HALF';
  }

  get clockLabel() {
    const minute = Math.min(90, Math.floor(this.clock));
    return `${minute}'`;
  }

  resetPositions(kickoffTeam) {
    this.kickoffTeam = kickoffTeam;
    for (let t = 0; t < 2; t++) {
      for (const p of this.teams[t]) {
        p.x = p.homeX;
        p.y = p.homeY;
        p.vx = 0;
        p.vy = 0;
        p.facing = TEAMS[t].dir === 1 ? 0 : Math.PI;
        p.tackleTimer = 0;
        p.tackleCooldown = 0;
        p.celebrate = 0;
      }
    }
    this.ball.reset();
  }

  startKickoff(kickoffTeam) {
    this.resetPositions(kickoffTeam);
    this.ball.owner = this.teams[kickoffTeam][4];
    this.phase = 'kickoff';
    this.phaseTimer = KICKOFF_PAUSE;
    this.banner = 'KICK OFF';
    this.bannerSub = `${TEAMS[kickoffTeam].name} to start`;
    // Control follows the kickoff forward.
    this.controlled = this.teams[kickoffTeam][4];
  }

  // --- actions -------------------------------------------------------------

  pass(passer, target) {
    if (!target) return;
    const lead = 0.22;
    const tx = target.x + target.vx * lead;
    const ty = target.y + target.vy * lead;
    const d = dist(passer.x, passer.y, tx, ty);
    const speed = Math.min(PASS_SPEED, 420 + d * 0.55);
    const a = angleTo(passer.x, passer.y, tx, ty);
    passer.facing = a;
    this.ball.kick(Math.cos(a) * speed, Math.sin(a) * speed, 0, passer);
    this.ball.x = passer.x + Math.cos(a) * (PLAYER_R + BALL_R + 2);
    this.ball.y = passer.y + Math.sin(a) * (PLAYER_R + BALL_R + 2);
  }

  shoot(shooter, aimY) {
    const goalX = shooter.team === 0 ? PITCH_RIGHT : PITCH.x;
    const dir = shooter.teamDef.dir;
    const targetY = aimY !== undefined
      ? aimY
      : PITCH_CY + range(this.rng, -52, 52);
    const dx = goalX - shooter.x;
    const dy = targetY - shooter.y;
    const d = Math.hypot(dx, dy);
    const speed = 760 + this.rng() * 90;
    shooter.facing = Math.atan2(dy, dx);
    this.ball.kick(
      (dx / d) * speed,
      (dy / d) * speed,
      150 + this.rng() * 130, // shots rise off the grass
      shooter,
    );
    this.ball.x = shooter.x + Math.cos(shooter.facing) * (PLAYER_R + BALL_R + 2);
    this.ball.y = shooter.y + Math.sin(shooter.facing) * (PLAYER_R + BALL_R + 2);
  }

  // --- goals, time, and phases --------------------------------------------

  onGoal(scorer) {
    this.score[scorer] += 1;
    this.phase = 'goal';
    this.phaseTimer = GOAL_PAUSE;
    this.banner = 'GOAL!';
    this.bannerSub = `${TEAMS[scorer].name} score — ${this.score[0]} : ${this.score[1]}`;
    this.excitement = 1;
    const goalX = scorer === 0 ? PITCH_RIGHT : PITCH.x;
    this.spawnConfetti(goalX, PITCH_CY, 130);
    for (const p of this.teams[scorer]) p.celebrate = 2.4;
    if (this.goldenGoal) this.winner = scorer;
  }

  endMatch() {
    this.phase = 'fulltime';
    this.phaseTimer = 0;
    this.winner = this.score[0] > this.score[1] ? 0 : this.score[1] > this.score[0] ? 1 : -1;
    this.banner = 'FULL TIME';
    this.bannerSub = this.winner >= 0
      ? `${TEAMS[this.winner].name} WIN ${this.score[0]} : ${this.score[1]}`
      : `DRAW ${this.score[0]} : ${this.score[1]}`;
    this.excitement = 1;
    this.spawnConfetti(PITCH_CX, PITCH_CY - 60, 160);
    if (this.winner >= 0) {
      for (const p of this.teams[this.winner]) p.celebrate = 3;
    }
  }

  spawnConfetti(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const speed = 60 + this.rng() * 260;
      this.confetti.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 120,
        rot: this.rng() * Math.PI,
        vr: (this.rng() - 0.5) * 12,
        color: CONFETTI_COLORS[Math.floor(this.rng() * CONFETTI_COLORS.length)],
        size: 4 + this.rng() * 5,
        life: 1.6 + this.rng() * 1.2,
      });
    }
  }

  updateConfetti(dt) {
    for (const c of this.confetti) {
      c.vy += 320 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.life -= dt;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0 && c.y < 730);
    if (this.phase === 'fulltime' && this.confetti.length < 60 && this.rng() < 0.3) {
      this.spawnConfetti(PITCH_CX + range(this.rng, -300, 300), 120, 4);
    }
  }

  // --- per-frame update ----------------------------------------------------

  update(dt, input) {
    this.excitement = Math.max(0, this.excitement - dt * 0.22);
    this.updateConfetti(dt);

    if (this.phase === 'kickoff') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'play';
        this.banner = '';
        this.bannerSub = '';
      }
      return;
    }
    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        if (this.goldenGoal) this.endMatch();
        else this.startKickoff(1 - this.lastScorer);
      }
      return;
    }
    if (this.phase === 'fulltime') return;

    // Clock runs only while the ball is live.
    this.clock += dt;
    if (!this.goldenGoal && this.clock >= MATCH_SECONDS) {
      if (this.score[0] === this.score[1]) {
        this.goldenGoal = true;
        this.clock = MATCH_SECONDS;
        this.banner = 'GOLDEN GOAL';
        this.bannerSub = 'Next goal wins it';
        this.bannerTimer = 2.0;
      } else {
        this.endMatch();
        return;
      }
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.banner = '';
        this.bannerSub = '';
      }
    }

    this.updatePlayers(dt, input);
    this.updateBall(dt);
    this.separatePlayers();
  }

  updatePlayers(dt, input) {
    const ball = this.ball;
    for (let t = 0; t < 2; t++) {
      for (const p of this.teams[t]) {
        const isControlled = p === this.controlled;
        if (isControlled && input) {
          this.updateControlled(p, input, dt);
        } else {
          const ctx = {
            ball,
            rng: this.rng,
            teammates: this.teams[t],
            opponents: this.teams[1 - t],
            shoot: (shooter) => this.shoot(shooter),
            pass: (passer, target) => this.pass(passer, target),
          };
          updatePlayerAI(p, ctx, dt);
        }
        p.integrate(dt, isControlled && input ? input.sprint : false);
      }
    }

    // The human's tackle can win the ball back.
    const carrier = ball.owner;
    if (carrier && this.controlled && carrier.team !== this.controlled.team) {
      const c = this.controlled;
      if (c.tackleTimer > 0 && dist(c.x, c.y, carrier.x, carrier.y) < 30) {
        ball.owner = c;
        ball.x = c.x;
        ball.y = c.y;
        ball.vx = 0;
        ball.vy = 0;
        ball.lastTouch = c;
      }
    }
    // AI tackles steal the same way.
    if (carrier) {
      for (let t = 0; t < 2; t++) {
        if (t === carrier.team) continue;
        for (const p of this.teams[t]) {
          if (p === this.controlled) continue;
          if (p.tackleTimer > 0 && dist(p.x, p.y, carrier.x, carrier.y) < 30) {
            ball.owner = p;
            ball.x = p.x;
            ball.y = p.y;
            ball.vx = 0;
            ball.vy = 0;
            ball.lastTouch = p;
          }
        }
      }
    }
  }

  updateControlled(p, input, dt) {
    const speed = BASE_SPEED_HUMAN * (input.sprint && p.stamina > 1 ? SPRINT_MULT : 1);
    const mx = input.mx;
    const my = input.my;
    const mag = Math.hypot(mx, my);
    if (mag > 0.01) {
      const nx = mx / Math.max(1, mag);
      const ny = my / Math.max(1, mag);
      p.vx = nx * speed * Math.min(1, mag);
      p.vy = ny * speed * Math.min(1, mag);
      p.facing = Math.atan2(ny, nx);
    } else {
      p.vx *= Math.max(0, 1 - 10 * dt);
      p.vy *= Math.max(0, 1 - 10 * dt);
    }
    if (input.tackle && this.ball.owner !== p) p.startTackle();
    if (input.shoot && this.ball.owner === p) {
      const aimY = PITCH_CY + clamp(my, -1, 1) * 55;
      this.shoot(p, aimY);
    }
    if (input.pass && this.ball.owner === p) {
      const target = bestPassTarget(p, this.teams[p.team], this.ball.x, this.ball.y);
      if (target) this.pass(p, target);
    }
  }

  updateBall(dt) {
    const ball = this.ball;
    if (ball.owner) {
      const o = ball.owner;
      ball.x = o.x + Math.cos(o.facing) * (PLAYER_R + BALL_R + 3);
      ball.y = o.y + Math.sin(o.facing) * (PLAYER_R + BALL_R + 3);
      ball.z = 0;
      ball.vx = o.vx;
      ball.vy = o.vy;
      ball.trail.length = 0;
      return;
    }
    ball.updateFree(dt);
    const side = ball.crossedGoalLine();
    if (side !== 0) {
      this.lastScorer = side === 1 ? 0 : 1;
      this.onGoal(this.lastScorer);
      return;
    }
    // A loose ball is trapped by the first player it rolls into.
    for (let t = 0; t < 2; t++) {
      for (const p of this.teams[t]) {
        if (ball.z > 14) continue;
        if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + BALL_R + 4 && ball.speed < 620) {
          ball.owner = p;
          ball.x = p.x;
          ball.y = p.y;
          ball.vx = 0;
          ball.vy = 0;
          ball.lastTouch = p;
          // Control follows the ball when your team wins it.
          if (p.team === 0 && p !== this.controlled) {
            this.controlled = p;
          }
          return;
        }
      }
    }
  }

  // Keep players from standing inside each other.
  separatePlayers() {
    const all = [...this.teams[0], ...this.teams[1]];
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i];
        const b = all[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER_R * 2 - 2;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  // Switch the human's control to the teammate nearest a clicked point.
  switchToNearest(x, y) {
    let best = this.controlled;
    let bestD = Infinity;
    for (const p of this.teams[0]) {
      const d = dist(p.x, p.y, x, y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    this.controlled = best;
  }
}

const BASE_SPEED_HUMAN = 245;
const SPRINT_MULT = 1.28;
