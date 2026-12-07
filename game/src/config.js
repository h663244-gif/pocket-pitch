// Pocket Pitch constants: pitch geometry, teams, speeds and timing.
// All coordinates are in the 1280x720 logical canvas space. The pitch
// centre is (640, 388): the HUD occupies the top 76 px and a hint bar
// the bottom 34 px, so the playable grass runs y=96..680.

export const W = 1280;
export const H = 720;
export const HUD_H = 76;

// Pitch rectangle (inside the white boundary lines).
export const PITCH = { x: 56, y: 96, w: 1168, h: 584 };
export const GOAL_MOUTH = { y: 293, h: 190 }; // centred on the pitch middle (y=388)
export const GOAL_DEPTH = 28;

export const MATCH_SECONDS = 120;
export const STEP = 1 / 60;

export const BALL_R = 11;
export const PLAYER_R = 17;
export const GK_R = 18;

export const PLAYER_SPEED = 235;
export const GK_SPEED = 175;
export const AI_SPEED = 215;
export const BALL_FRICTION = 1.15; // exponential damping per second
export const KICK_POWER = 660;
export const PASS_POWER = 380;
export const AI_SHOOT_RANGE = 340;

// Start / Play-again button geometry (shared by render and input handling).
export const START_BUTTON = { x: 490, y: 486, w: 300, h: 62 };
export const AGAIN_BUTTON = { x: 490, y: 508, w: 300, h: 62 };

export const TEAMS = {
  red: {
    name: 'CRIMSON',
    short: 'CRI',
    shirt: '#e5484d',
    trim: '#ffffff',
    skin: '#f2c89b',
    attacks: 1, // attacks the right-hand goal
    goalX: PITCH.x + PITCH.w,
  },
  blue: {
    name: 'AZURE',
    short: 'AZU',
    shirt: '#2f6df6',
    trim: '#ffffff',
    skin: '#8a5a3b',
    attacks: -1, // attacks the left-hand goal
    goalX: PITCH.x,
  },
};

// Kickoff formations: [x, y, number] per team, goalkeeper first.
export const FORMATIONS = {
  red: [
    [118, 388, 1],
    [386, 252, 4],
    [386, 524, 5],
    [618, 322, 9],
    [618, 454, 10],
  ],
  blue: [
    [1162, 388, 1],
    [894, 252, 4],
    [894, 524, 5],
    [662, 322, 9],
    [662, 454, 10],
  ],
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const fmtClock = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
