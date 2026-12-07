// Neon Street Cup — the players: five-a-side teams, dribbling, passing,
// shooting, tackling, stamina, and the AI that runs every player the human
// is not controlling.

import {
  PITCH, PITCH_CX, PITCH_CY, PITCH_RIGHT, PITCH_BOTTOM, GOAL,
  PLAYER_R, BALL_R, FORMATION, TEAMS, KEEPER_COLOR, KEEPER_DARK,
} from './config.js';
import { clamp, dist, angleTo, lerp } from './random.js';

const BASE_SPEED = 235;
const SPRINT_MULT = 1.28;
const ACCEL = 14; // how fast velocity chases its target, per second

export class Player {
  constructor(team, slot, x, y) {
    this.team = team;
    this.slot = slot;
    this.role = FORMATION[slot].role;
    this.number = FORMATION[slot].number;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = team === 0 ? 0 : Math.PI; // direction the player looks
    this.stamina = 100;
    this.sprinting = false;
    this.tackleTimer = 0;
    this.tackleCooldown = 0;
    this.lungeX = 0;
    this.lungeY = 0;
    this.celebrate = 0; // seconds left of a goal celebration jump
    this.homeX = x;
    this.homeY = y;
  }

  get teamDef() {
    return TEAMS[this.team];
  }

  get isKeeper() {
    return this.role === 'GK';
  }

  get color() {
    return this.isKeeper ? KEEPER_COLOR : this.teamDef.color;
  }

  get dark() {
    return this.isKeeper ? KEEPER_DARK : this.teamDef.dark;
  }

  // Formation anchor for this player, shifted toward the ball so the team
  // shape follows the play instead of standing on painted spots.
  anchor(ballX, ballY) {
    const def = FORMATION[this.slot];
    const ownGoalX = this.team === 0 ? PITCH.x : PITCH_RIGHT;
    const dir = this.teamDef.dir;
    const ballFrac = clamp((ballX - PITCH.x) / PITCH.w, 0, 1);
    const attackShift = this.team === 0 ? ballFrac : 1 - ballFrac;
    const ax = ownGoalX + dir * (def.x + attackShift * 0.22) * PITCH.w * 0.9;
    const ay = PITCH.y + (def.y + (ballY - PITCH_CY) / PITCH.h * 0.12) * PITCH.h;
    return {
      x: clamp(ax, PITCH.x + 20, PITCH_RIGHT - 20),
      y: clamp(ay, PITCH.y + 20, PITCH_BOTTOM - 20),
    };
  }

  moveToward(tx, ty, speed, dt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      this.vx = lerp(this.vx, 0, Math.min(1, ACCEL * dt));
      this.vy = lerp(this.vy, 0, Math.min(1, ACCEL * dt));
      return;
    }
    const want = Math.min(speed, d * 6);
    this.vx = lerp(this.vx, (dx / d) * want, Math.min(1, ACCEL * dt));
    this.vy = lerp(this.vy, (dy / d) * want, Math.min(1, ACCEL * dt));
    this.facing = Math.atan2(this.vy, this.vx);
  }

  // Physics step shared by humans and AI: sprint drains stamina, a tackle
  // lunges, and the pitch walls hold everyone in.
  integrate(dt, sprinting) {
    this.sprinting = sprinting && this.stamina > 1;
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - 24 * dt);
    else this.stamina = Math.min(100, this.stamina + 13 * dt);
    if (this.tackleTimer > 0) {
      this.tackleTimer -= dt;
      this.vx = this.lungeX;
      this.vy = this.lungeY;
    }
    if (this.tackleCooldown > 0) this.tackleCooldown -= dt;
    this.x = clamp(this.x + this.vx * dt, PITCH.x + PLAYER_R, PITCH_RIGHT - PLAYER_R);
    this.y = clamp(this.y + this.vy * dt, PITCH.y + PLAYER_R, PITCH_BOTTOM - PLAYER_R);
    if (this.celebrate > 0) this.celebrate -= dt;
  }

  startTackle() {
    if (this.tackleCooldown > 0 || this.tackleTimer > 0) return false;
    this.tackleTimer = 0.18;
    this.tackleCooldown = 0.85;
    const speed = 430;
    this.lungeX = Math.cos(this.facing) * speed;
    this.lungeY = Math.sin(this.facing) * speed;
    return true;
  }

  draw(ctx, controlled) {
    const jump = this.celebrate > 0 ? Math.abs(Math.sin(this.celebrate * 9)) * 9 : 0;
    const cy = this.y - jump;
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 10, PLAYER_R, PLAYER_R * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Controlled player: white ring plus a stamina arc.
    if (controlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, cy, PLAYER_R + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = this.stamina > 30 ? '#7dff9e' : '#ff5c7a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, cy, PLAYER_R + 9, -Math.PI / 2, -Math.PI / 2 + (this.stamina / 100) * Math.PI * 2);
      ctx.stroke();
    }

    // Kit: circle, dark ring, number, facing tick.
    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.x, cy, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = this.isKeeper ? '#1c2733' : '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), this.x, cy + 0.5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x + Math.cos(this.facing) * (PLAYER_R - 2), cy + Math.sin(this.facing) * (PLAYER_R - 2));
    ctx.lineTo(this.x + Math.cos(this.facing) * (PLAYER_R + 5), cy + Math.sin(this.facing) * (PLAYER_R + 5));
    ctx.stroke();
  }
}

export function createTeams() {
  const teams = [[], []];
  for (let t = 0; t < 2; t++) {
    for (let s = 0; s < FORMATION.length; s++) {
      const def = FORMATION[s];
      const x = TEAMS[t].dir === 1
        ? PITCH.x + def.x * PITCH.w
        : PITCH_RIGHT - def.x * PITCH.w;
      const y = PITCH.y + def.y * PITCH.h;
      teams[t].push(new Player(t, s, x, y));
    }
  }
  return teams;
}

// Pick the teammate best placed to receive a pass in the direction the
// passer is facing: ahead of them, open, and not the keeper if avoidable.
export function bestPassTarget(passer, teammates, ballX, ballY) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.isKeeper) continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 40 || d > 620) continue;
    const ahead = (dx * Math.cos(passer.facing) + dy * Math.sin(passer.facing)) / d;
    if (ahead < 0.15) continue;
    const score = ahead * 2 - d / 500 + (mate.x * passer.teamDef.dir) / PITCH.w;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// --- AI -------------------------------------------------------------------

// The keeper shuffles along an arc in front of its goal, tracking the ball,
// and dives at a shot heading for its goal.
function keeperAI(keeper, ball, dt) {
  const ownGoalX = keeper.team === 0 ? PITCH.x : PITCH_RIGHT;
  const dir = keeper.teamDef.dir;
  const guardX = ownGoalX + dir * 42;
  const guardY = clamp(
    PITCH_CY + (ball.y - PITCH_CY) * 0.42,
    PITCH_CY - GOAL.mouth / 2 + 8,
    PITCH_CY + GOAL.mouth / 2 - 8,
  );
  let speed = BASE_SPEED * 0.9;
  let tx = guardX;
  let ty = guardY;
  const shotComing = ball.owner === null && ball.speed > 380
    && ((dir === 1 && ball.vx < 0) || (dir === -1 && ball.vx > 0));
  if (shotComing) {
    // Dive at where the ball will cross the goal line.
    const t = Math.abs((ownGoalX - ball.x) / (ball.vx || 1));
    const crossY = ball.y + ball.vy * t;
    if (Math.abs(crossY - PITCH_CY) < GOAL.mouth) {
      tx = ownGoalX + dir * 14;
      ty = clamp(crossY, PITCH_CY - GOAL.mouth / 2, PITCH_CY + GOAL.mouth / 2);
      speed = BASE_SPEED * 1.35;
    }
  }
  keeper.moveToward(tx, ty, speed, dt);
}

// The ball carrier dribbles at goal, passes when pressed, shoots in range.
function carrierAI(carrier, ctx, dt) {
  const { ball, opponents, teammates, rng } = ctx;
  const goalX = carrier.team === 0 ? PITCH_RIGHT : PITCH.x;
  const goalY = PITCH_CY;
  const goalDist = dist(carrier.x, carrier.y, goalX, goalY);
  const nearestFoe = opponents.reduce((a, b) =>
    (dist(a.x, a.y, carrier.x, carrier.y) < dist(b.x, b.y, carrier.x, carrier.y) ? a : b));
  const pressure = dist(nearestFoe.x, nearestFoe.y, carrier.x, carrier.y);

  if (goalDist < 270 && Math.abs(carrier.y - PITCH_CY) < 190) {
    ctx.shoot(carrier, rng);
    return;
  }
  if (pressure < 46) {
    const target = bestPassTarget(carrier, teammates, ball.x, ball.y);
    if (target && rng() < 0.75) {
      ctx.pass(carrier, target);
      return;
    }
  }
  // Dribble toward goal, steering away from the nearest defender.
  let tx = goalX;
  let ty = goalY + (carrier.y < PITCH_CY ? -30 : 30);
  if (pressure < 90) {
    const away = angleTo(nearestFoe.x, nearestFoe.y, carrier.x, carrier.y);
    tx = carrier.x + Math.cos(away) * 90;
    ty = carrier.y + Math.sin(away) * 90;
    // Blend the dodge with the run at goal so the carrier still advances.
    tx = (tx + goalX) / 2;
    ty = (ty + goalY) / 2;
  }
  carrier.moveToward(tx, ty, BASE_SPEED * 0.95, dt);
}

function supporterAI(player, ctx, dt) {
  const { ball } = ctx;
  const anchor = player.anchor(ball.x, ball.y);
  // One forward makes a run behind the defence when their team has it.
  const isRunner = player.slot === 4;
  const targetX = isRunner
    ? anchor.x + player.teamDef.dir * 70
    : anchor.x;
  player.moveToward(targetX, anchor.y, BASE_SPEED * 0.92, dt);
}

function defenderAI(player, ctx, dt) {
  const { ball, opponents } = ctx;
  const carrier = ball.owner;
  const anchor = player.anchor(ball.x, ball.y);
  if (!carrier || carrier.team === player.team) {
    player.moveToward(anchor.x, anchor.y, BASE_SPEED * 0.9, dt);
    return;
  }
  // The two closest outfielders press; the rest hold a goal-side shape.
  const mates = ctx.teammates.filter((m) => !m.isKeeper && m !== player);
  const myDist = dist(player.x, player.y, carrier.x, carrier.y);
  const closer = mates.filter((m) => dist(m.x, m.y, carrier.x, carrier.y) < myDist).length;
  if (closer < 1 && myDist < 420) {
    player.moveToward(carrier.x, carrier.y, BASE_SPEED * 1.02, dt);
    // Slide in when close enough to win it.
    if (myDist < 34 && player.tackleCooldown <= 0) {
      player.facing = angleTo(player.x, player.y, carrier.x, carrier.y);
      player.startTackle();
    }
  } else {
    // Goal-side: between the ball and our own goal, on the anchor line.
    const ownGoalX = player.team === 0 ? PITCH.x : PITCH_RIGHT;
    const gx = (anchor.x + ownGoalX) / 2 + (ball.x - ownGoalX) * 0.18;
    player.moveToward(gx, anchor.y, BASE_SPEED * 0.95, dt);
  }
}

// Decide one AI tick for a player. `controlled` is the human's player and
// is skipped here; `ctx` carries the ball, both teams and the match actions.
export function updatePlayerAI(player, ctx, dt) {
  const { ball } = ctx;
  if (player.isKeeper) {
    keeperAI(player, ball, dt);
    return;
  }
  const carrier = ball.owner;
  if (carrier === player) {
    carrierAI(player, ctx, dt);
  } else if (carrier && carrier.team === player.team) {
    supporterAI(player, ctx, dt);
  } else {
    defenderAI(player, ctx, dt);
  }
}
