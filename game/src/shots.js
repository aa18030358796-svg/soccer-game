// Neon Street Cup — screenshot modes: the same game, frozen at three
// moments the judge should see. Driven by ?shot=start|play|end&seed=N.
// start: kickoff, both teams in formation, KICK OFF banner.
// play:  a real mid-match moment — the AI plays both sides for 25 seconds
//        from the seed, then the frame is frozen.
// end:   full time, RED HAWKS win 3-2, confetti and the FULL TIME banner.

import { PITCH_CX, PITCH_CY } from './config.js';

const SIM_TICKS = 1500; // 25 seconds of AI-vs-AI play at 60 ticks a second

export function shotMode() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot'),
    seed: Number.parseInt(params.get('seed') || '1', 10) || 1,
  };
}

// Set the match up for a screenshot, then freeze live updates. Returns true
// when the game is in a frozen shot mode (the main loop then only renders).
export function applyShotMode(match, mode) {
  if (mode.shot === 'start') {
    match.startKickoff(0);
    return true;
  }
  if (mode.shot === 'play') {
    match.startKickoff(0);
    match.phase = 'play';
    match.banner = '';
    match.bannerSub = '';
    // Let both teams play themselves: the human's input stays off and the
    // controlled player is AI-driven for the simulation.
    const idleInput = { mx: 0, my: 0, sprint: false, shoot: false, pass: false, tackle: false };
    const controlled = match.controlled;
    let ticks = 0;
    while (ticks < SIM_TICKS) {
      match.controlled = null;
      match.update(1 / 60, idleInput);
      ticks++;
      if (match.phase === 'goal') {
        // A goal mid-simulation: kick off again and keep playing, so the
        // frozen frame is a live moment, not a celebration still.
        match.startKickoff(1 - match.lastScorer);
        match.phase = 'play';
        match.banner = '';
        match.bannerSub = '';
      }
      if (match.phase === 'fulltime') break;
    }
    match.controlled = controlled;
    match.phase = 'play';
    match.banner = '';
    match.bannerSub = '';
    return true;
  }
  if (mode.shot === 'end') {
    match.startKickoff(0);
    match.score = [3, 2];
    match.clock = 90;
    match.phase = 'fulltime';
    match.winner = 0;
    match.goldenGoal = false;
    match.banner = 'FULL TIME';
    match.bannerSub = 'RED HAWKS WIN 3 : 2';
    match.excitement = 1;
    match.spawnConfetti(PITCH_CX, PITCH_CY - 60, 160);
    // The frame is frozen, so let the confetti fall for a moment now or it
    // would sit in one clump behind the banner.
    for (let i = 0; i < 42; i++) match.updateConfetti(1 / 60);
    for (const p of match.teams[0]) p.celebrate = 3;
    // Winners gather near the centre circle for the photo.
    match.teams[0][4].x = PITCH_CX - 40;
    match.teams[0][4].y = PITCH_CY + 30;
    match.teams[0][3].x = PITCH_CX + 60;
    match.teams[0][3].y = PITCH_CY - 50;
    match.ball.x = PITCH_CX;
    match.ball.y = PITCH_CY + 90;
    match.ball.owner = null;
    return true;
  }
  return false;
}
