// Neon Street Cup — shared constants: pitch geometry, teams, match rules.
// Every number here is the single source of truth for the other modules.

export const VIEW = { w: 1280, h: 720 };

// The pitch sits inside the frame with room for the scoreboard above it and
// a crowd strip on each side and below it.
export const PITCH = { x: 64, y: 96, w: 1152, h: 568 };
export const PITCH_CX = PITCH.x + PITCH.w / 2;
export const PITCH_CY = PITCH.y + PITCH.h / 2;
export const PITCH_RIGHT = PITCH.x + PITCH.w;
export const PITCH_BOTTOM = PITCH.y + PITCH.h;

// Goals sit on the left and right edges, centred vertically.
export const GOAL = { depth: 26, mouth: 150, post: 5 };

// A full match lasts 90 seconds of real time; the clock shows it as 90 minutes.
export const MATCH_SECONDS = 90;
export const HALF_SECONDS = 45;

export const PLAYER_R = 13;
export const BALL_R = 7;

// 5-a-side: one keeper, two defenders, one midfielder, one forward.
// Anchors are fractions of the pitch measured from the team's own goal line.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5, number: 1 },
  { role: 'DF', x: 0.24, y: 0.26, number: 2 },
  { role: 'DF', x: 0.24, y: 0.74, number: 3 },
  { role: 'MF', x: 0.46, y: 0.5, number: 8 },
  { role: 'FW', x: 0.64, y: 0.5, number: 9 },
];

export const TEAMS = [
  {
    name: 'RED HAWKS',
    short: 'RED',
    color: '#ff3b5c',
    dark: '#a3132b',
    glow: '#ff5c7a',
    dir: 1, // attacks to the right
  },
  {
    name: 'BLUE SHARKS',
    short: 'BLU',
    color: '#2ea8ff',
    dark: '#0d5aa8',
    glow: '#5cbcff',
    dir: -1, // attacks to the left
  },
];

export const KEEPER_COLOR = '#ffd23e';
export const KEEPER_DARK = '#a88408';

// Crowd palette for the stands around the pitch.
export const CROWD_COLORS = [
  '#ff5c7a', '#ffd23e', '#5cbcff', '#7dff9e',
  '#ff9f43', '#c58cff', '#f2f2f2', '#ff6b81',
];

export const CONFETTI_COLORS = [
  '#ff3b5c', '#2ea8ff', '#ffd23e', '#7dff9e', '#c58cff', '#ff9f43',
];
