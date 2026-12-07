// Neon Street Cup — draws one frame: the pitch, the players, the ball,
// the scoreboard and clock, the banners, and the confetti.

import { PITCH_CX, PITCH_CY, TEAMS } from './config.js';
import { drawPitch } from './pitch.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawScoreboard(ctx, match) {
  const x = 330;
  const y = 10;
  const w = 620;
  const h = 66;
  ctx.fillStyle = 'rgba(7, 11, 22, 0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(55, 230, 200, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  // Team names.
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS[0].color;
  ctx.fillText(TEAMS[0].name, 585, y + 24);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS[1].color;
  ctx.fillText(TEAMS[1].name, 695, y + 24);

  // Score, big in the middle.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]}  :  ${match.score[1]}`, 640, y + 26);

  // Clock and period under the score.
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${match.clockLabel}   ·   ${match.periodLabel}`, 640, y + 54);
}

function drawTitleAndHints(ctx) {
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff4d8d';
  ctx.shadowColor = '#ff4d8d';
  ctx.shadowBlur = 12;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('NEON STREET CUP', 18, 30);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(234, 246, 255, 0.6)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('5 v 5  ·  90 seconds  ·  golden goal if level', 18, 56);

  // Controls hint on a dark pill so the crowd dots never sit on the text.
  const hint = 'WASD / arrows move   ·   SPACE shoot / tackle   ·   K pass   ·   CLICK switch player';
  ctx.textAlign = 'right';
  ctx.font = '13px system-ui, sans-serif';
  const hintW = ctx.measureText(hint).width;
  ctx.fillStyle = 'rgba(7, 11, 22, 0.75)';
  roundRect(ctx, 1262 - hintW - 14, 696, hintW + 28, 20, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(234, 246, 255, 0.75)';
  ctx.fillText(hint, 1262, 706);
}

function drawBanner(ctx, match, time) {
  if (!match.banner) return;
  const pulse = 1 + Math.sin(time * 5) * 0.03;
  ctx.save();
  ctx.translate(PITCH_CX, PITCH_CY - 40);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff4d8d';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px system-ui, sans-serif';
  ctx.fillText(match.banner, 0, 0);
  ctx.restore();
  if (match.bannerSub) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd23e';
    ctx.shadowColor = '#ffd23e';
    ctx.shadowBlur = 12;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(match.bannerSub, PITCH_CX, PITCH_CY + 30);
    ctx.shadowBlur = 0;
  }
}

function drawConfetti(ctx, confetti) {
  for (const c of confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.min(1, c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawFrame(ctx, match, crowd, time) {
  drawPitch(ctx, crowd, time, match.excitement);
  drawScoreboard(ctx, match);
  drawTitleAndHints(ctx);

  // Ball under the players when it is on the ground, over them when high.
  const ballHigh = match.ball.z > 26;
  if (!ballHigh) match.ball.draw(ctx);
  for (let t = 0; t < 2; t++) {
    for (const p of match.teams[t]) {
      p.draw(ctx, p === match.controlled);
    }
  }
  if (ballHigh) match.ball.draw(ctx);

  drawConfetti(ctx, match.confetti);
  drawBanner(ctx, match, time);
}
