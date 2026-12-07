// Pocket Pitch world: players, ball physics, simple team AI, goals and the
// match clock. Phases: 'title' | 'play' | 'goal' | 'fulltime'.
// The human controls the Crimson outfield player nearest the ball (with a
// short hold so control does not flicker); every other player is AI,
// including both goalkeepers, who hold their line and dive at fast shots.

import {
  AI_SHOOT_RANGE, AI_SPEED, BALL_FRICTION, BALL_R, FORMATIONS, GK_R, GK_SPEED,
  GOAL_DEPTH, GOAL_MOUTH, KICK_POWER, MATCH_SECONDS, PASS_POWER, PITCH,
  PLAYER_R, PLAYER_SPEED, TEAMS, clamp, dist,
} from './config.js';
import { makeRng } from './rng.js';

export function createWorld(seed = 1) {
  const world = {
    phase: 'title',
    clock: MATCH_SECONDS,
    score: { red: 0, blue: 0 },
    goalTimer: 0,
    lastScorer: null,
    goalMessage: '',
    kickCooldown: 0,
    controlledIndex: 4, // Crimson #10 starts as the controlled player
    holdTimer: 0,
    time: 0,
    rng: makeRng(seed),
    players: [],
    ball: { x: 640, y: 388, vx: 0, vy: 0 },
  };
  resetPositions(world, 'red');
  return world;
}

export function resetPositions(world, kickoffTeam) {
  world.players = [];
  for (const team of ['red', 'blue']) {
    FORMATIONS[team].forEach(([x, y, number], i) => {
      world.players.push({
        team, number, x, y, vx: 0, vy: 0,
        homeX: x, homeY: y,
        gk: i === 0,
        dive: 0, // goalkeeper lunge: -1 up, +1 down, 0 none
        facing: team === 'red' ? 1 : -1,
      });
    });
  }
  // Kickoff: ball dead centre, the kicking team's #9 just behind it.
  world.ball = { x: 640, y: 388, vx: 0, vy: 0 };
  const kicker = world.players.find((p) => p.team === kickoffTeam && p.number === 9);
  if (kicker) {
    kicker.x = 640 - (kickoffTeam === 'red' ? 34 : -34);
    kicker.y = 388;
  }
  world.controlledIndex = 4;
  world.holdTimer = 0;
}

export function resetMatch(world) {
  world.clock = MATCH_SECONDS;
  world.score = { red: 0, blue: 0 };
  world.goalTimer = 0;
  world.lastScorer = null;
  world.goalMessage = '';
  world.kickCooldown = 0;
  world.time = 0;
  resetPositions(world, 'red');
  world.phase = 'play';
}

function teamPlayers(world, team) {
  return world.players.filter((p) => p.team === team);
}

function nearestPlayer(world, x, y, team, outfieldOnly = false) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (team && p.team !== team) continue;
    if (outfieldOnly && p.gk) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, d / Math.max(dt, 1e-6));
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.abs(dx) > 4) p.facing = dx > 0 ? 1 : -1;
}

function keepInPitch(p, r) {
  p.x = clamp(p.x, PITCH.x + r, PITCH.x + PITCH.w - r);
  p.y = clamp(p.y, PITCH.y + r, PITCH.y + PITCH.h - r);
}

function kickBall(world, power, tx, ty) {
  const b = world.ball;
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.vx = (dx / d) * power;
  b.vy = (dy / d) * power;
  world.kickCooldown = 0.35;
}

// One AI decision tick for a single player. `human` is the controlled player,
// who never takes an AI turn.
function aiStep(world, p, dt, human) {
  const b = world.ball;
  const team = TEAMS[p.team];
  const oppGoalX = team.goalX;
  const ballDist = dist(p.x, p.y, b.x, b.y);
  const ballSpeed = Math.hypot(b.vx, b.vy);

  if (p.gk) {
    // Goalkeeper: hold the line, track the ball, lunge when it rushes in.
    const lineX = p.team === 'red' ? PITCH.x + 16 : PITCH.x + PITCH.w - 16;
    const targetY = clamp(b.y, GOAL_MOUTH.y + 24, GOAL_MOUTH.y + GOAL_MOUTH.h - 24);
    const danger = ballSpeed > 260 && dist(b.x, b.y, lineX, b.y) < 190;
    p.dive = danger ? (b.y > p.y ? 1 : -1) : 0;
    const speed = danger ? GK_SPEED * 1.7 : GK_SPEED;
    moveToward(p, lineX, targetY + p.dive * 26, speed, dt);
    p.x = lineX;
    if (ballDist < BALL_R + GK_R + 6 && world.kickCooldown <= 0 && ballSpeed > 120) {
      // Parry: punch the ball away from goal, upfield.
      const dir = p.team === 'red' ? 1 : -1;
      kickBall(world, 430, b.x + dir * 200, b.y + (world.rng() - 0.5) * 220);
    }
    return;
  }

  const hasBall = ballDist < BALL_R + PLAYER_R + 8 && ballSpeed < 240;
  const chaser = nearestPlayer(world, b.x, b.y, p.team, true);
  const shift = (b.x - 640) * 0.28;
  const homeX = clamp(p.homeX + shift, PITCH.x + 30, PITCH.x + PITCH.w - 30);
  const homeY = p.homeY + (b.y - 388) * 0.18;

  if (hasBall && p !== human) {
    // Dribble toward the opponent goal; shoot when in range.
    const goalY = 388 + (world.rng() - 0.5) * 60;
    if (dist(b.x, b.y, oppGoalX, 388) < AI_SHOOT_RANGE && world.kickCooldown <= 0) {
      kickBall(world, KICK_POWER * 0.92, oppGoalX, goalY);
      return;
    }
    moveToward(p, oppGoalX, goalY, AI_SPEED, dt);
    // Nudge the ball along in the direction of travel while dribbling.
    const dx = oppGoalX - b.x;
    const dy = goalY - b.y;
    const d = Math.hypot(dx, dy) || 1;
    b.x += (dx / d) * AI_SPEED * dt * 0.9;
    b.y += (dy / d) * AI_SPEED * dt * 0.9;
    return;
  }

  if (p === chaser || ballDist < 60) {
    moveToward(p, b.x, b.y, AI_SPEED, dt);
  } else {
    // Hold shape, biased toward the ball; stay goal-side of it.
    const tx = p.team === 'red' ? Math.min(homeX, b.x - 40) : Math.max(homeX, b.x + 40);
    moveToward(p, tx, homeY, AI_SPEED * 0.72, dt);
  }
}

export function stepWorld(world, dt, humanMove, humanAim, actions) {
  world.time += dt;
  if (world.kickCooldown > 0) world.kickCooldown -= dt;

  if (world.phase === 'goal') {
    world.goalTimer -= dt;
    // Ball keeps rolling gently during the celebration, then kickoff.
    world.ball.x += world.ball.vx * dt;
    world.ball.y += world.ball.vy * dt;
    world.ball.vx *= Math.exp(-BALL_FRICTION * dt);
    world.ball.vy *= Math.exp(-BALL_FRICTION * dt);
    if (world.goalTimer <= 0) {
      resetPositions(world, world.lastScorer === 'red' ? 'blue' : 'red');
      world.phase = 'play';
    }
    return;
  }
  if (world.phase !== 'play') return;

  // Match clock.
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    world.phase = 'fulltime';
    world.ball.vx = 0;
    world.ball.vy = 0;
    return;
  }

  const b = world.ball;
  const reds = teamPlayers(world, 'red');
  const controlled = reds[world.controlledIndex] || reds[4];

  // Control follows the Crimson outfield player nearest the ball, with hold.
  world.holdTimer -= dt;
  const nearest = nearestPlayer(world, b.x, b.y, 'red', true);
  if (nearest && nearest !== controlled && world.holdTimer <= 0) {
    const idx = reds.indexOf(nearest);
    if (idx >= 0 && dist(nearest.x, nearest.y, b.x, b.y) < dist(controlled.x, controlled.y, b.x, b.y) - 26) {
      world.controlledIndex = idx;
      world.holdTimer = 0.9;
    }
  }
  const human = reds[world.controlledIndex] || reds[4];

  // Human movement.
  if (humanMove && (humanMove.x !== 0 || humanMove.y !== 0)) {
    human.x += humanMove.x * PLAYER_SPEED * dt;
    human.y += humanMove.y * PLAYER_SPEED * dt;
    if (humanMove.x !== 0) human.facing = humanMove.x > 0 ? 1 : -1;
  }
  keepInPitch(human, PLAYER_R);

  // AI for everyone else (goalkeepers included; the human is skipped).
  for (const p of world.players) {
    if (p === human) continue;
    aiStep(world, p, dt, human);
    keepInPitch(p, p.gk ? GK_R : PLAYER_R);
  }

  // Ball touches: the nearest player within reach holds it at arm's length.
  const carrier = nearestPlayer(world, b.x, b.y, null, false);
  if (carrier && dist(carrier.x, carrier.y, b.x, b.y) < BALL_R + PLAYER_R + 4) {
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 150) {
      const dx = b.x - carrier.x;
      const dy = b.y - carrier.y;
      const d = Math.hypot(dx, dy) || 1;
      const want = BALL_R + PLAYER_R - 2;
      b.x = carrier.x + (dx / d) * want;
      b.y = carrier.y + (dy / d) * want;
    }
  }

  // Human kick / pass.
  const humanDist = dist(human.x, human.y, b.x, b.y);
  if (world.kickCooldown <= 0 && humanDist < BALL_R + PLAYER_R + 14) {
    if (actions.shoot) {
      const aim = humanAim || { x: TEAMS.red.goalX, y: 388 };
      kickBall(world, KICK_POWER, aim.x, aim.y);
    } else if (actions.pass) {
      // Pass to the most open teammate ahead of the ball.
      let best = null;
      let bestScore = -Infinity;
      for (const mate of reds) {
        if (mate === human) continue;
        const d = dist(b.x, b.y, mate.x, mate.y);
        const ahead = (mate.x - b.x) * human.facing;
        const score = ahead - d * 0.35;
        if (score > bestScore) { bestScore = score; best = mate; }
      }
      if (best) kickBall(world, PASS_POWER, best.x, best.y);
    }
  }

  // Ball physics: friction, walls, goal mouths.
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const damp = Math.exp(-BALL_FRICTION * dt);
  b.vx *= damp;
  b.vy *= damp;
  if (Math.hypot(b.vx, b.vy) < 6) { b.vx = 0; b.vy = 0; }

  const inMouth = b.y > GOAL_MOUTH.y && b.y < GOAL_MOUTH.y + GOAL_MOUTH.h;
  if (b.x < PITCH.x - GOAL_DEPTH && inMouth) return scoreGoal(world, 'blue');
  if (b.x > PITCH.x + PITCH.w + GOAL_DEPTH && inMouth) return scoreGoal(world, 'red');
  // Bounce off the top/bottom walls and the goal-line outside the mouth.
  if (b.y < PITCH.y + BALL_R) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.72; }
  if (b.y > PITCH.y + PITCH.h - BALL_R) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.72; }
  if (!inMouth) {
    if (b.x < PITCH.x + BALL_R) { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.72; }
    if (b.x > PITCH.x + PITCH.w - BALL_R) { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.72; }
  } else {
    // Inside the mouth the side netting stops the ball once it is well in.
    if (b.x < PITCH.x - GOAL_DEPTH + 4) { b.x = PITCH.x - GOAL_DEPTH + 4; b.vx = 0; }
    if (b.x > PITCH.x + PITCH.w + GOAL_DEPTH - 4) { b.x = PITCH.x + PITCH.w + GOAL_DEPTH - 4; b.vx = 0; }
  }

  // Gentle player separation so bodies do not stack.
  for (let i = 0; i < world.players.length; i += 1) {
    for (let j = i + 1; j < world.players.length; j += 1) {
      const a = world.players[i];
      const c = world.players[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 4;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        c.x += nx * push; c.y += ny * push;
        keepInPitch(a, PLAYER_R);
        keepInPitch(c, PLAYER_R);
      }
    }
  }
}

function scoreGoal(world, team) {
  world.score[team] += 1;
  world.lastScorer = team;
  world.goalMessage = team === 'red' ? 'GOAL! CRIMSON SCORE!' : 'GOAL! AZURE SCORE!';
  world.phase = 'goal';
  world.goalTimer = 1.9;
  world.ball.vx *= 0.25;
  world.ball.vy *= 0.25;
}

export function winnerText(world) {
  if (world.score.red > world.score.blue) return 'CRIMSON WIN!';
  if (world.score.blue > world.score.red) return 'AZURE WIN!';
  return "IT'S A DRAW!";
}
