// Deterministic screenshot staging for ?shot=start|play|action|end&seed=N.
// Each scene is a real world state rendered by the same code as live play:
// fixed, seeded positions (no user input needed), so headless renders are
// honest frames of this game. Unknown shot names fall back to 'start'.
// The 'play' scene additionally runs 14 real simulation steps so the ball
// and the chasing players settle into a natural mid-match arrangement.

import { MATCH_SECONDS } from './config.js';
import { resetPositions, stepWorld } from './world.js';
import { makeRng } from './rng.js';

function byNumber(world, team, number) {
  return world.players.find((p) => p.team === team && p.number === number);
}

export function stageShot(name, world, seed = 1) {
  const rng = makeRng(seed * 7919 + 13);
  resetPositions(world, 'red');
  world.score = { red: 0, blue: 0 };
  world.clock = MATCH_SECONDS;
  world.phase = 'play';
  world.rng = rng;

  if (name === 'play') {
    // Mid-match: ball loose near the centre-right, players spread across
    // the pitch, Crimson leading 1-0 with 1:24 left. A few simulated
    // steps with no input let the ball and chasers settle naturally.
    world.score = { red: 1, blue: 0 };
    world.clock = 84;
    world.ball.x = 782;
    world.ball.y = 352;
    world.ball.vx = 42;
    world.ball.vy = 18;
    byNumber(world, 'red', 10).x = 712; byNumber(world, 'red', 10).y = 330;
    byNumber(world, 'red', 9).x = 560; byNumber(world, 'red', 9).y = 452;
    byNumber(world, 'red', 4).x = 430; byNumber(world, 'red', 4).y = 250;
    byNumber(world, 'red', 5).x = 452; byNumber(world, 'red', 5).y = 540;
    byNumber(world, 'blue', 9).x = 868; byNumber(world, 'blue', 9).y = 340;
    byNumber(world, 'blue', 10).x = 930; byNumber(world, 'blue', 10).y = 470;
    byNumber(world, 'blue', 4).x = 1010; byNumber(world, 'blue', 4).y = 250;
    byNumber(world, 'blue', 5).x = 1000; byNumber(world, 'blue', 5).y = 540;
    world.controlledIndex = 3;
    for (let i = 0; i < 14; i += 1) {
      stepWorld(world, 1 / 60, { x: 0.6, y: 0 }, null, { shoot: false, pass: false });
      if (world.phase !== 'play') break;
    }
    world.clock = 84;
    return;
  }

  if (name === 'action') {
    // Shot on goal: Crimson #9 has just struck the ball toward the right
    // goal; the Azure goalkeeper is diving across. The ball sits just
    // short of the line, so the frame stays a live play moment.
    world.score = { red: 1, blue: 0 };
    world.clock = 72;
    const shooter = byNumber(world, 'red', 9);
    shooter.x = 1012; shooter.y = 372;
    const gk = byNumber(world, 'blue', 1);
    gk.x = 1208; gk.y = 342; gk.dive = -1;
    byNumber(world, 'red', 10).x = 900; byNumber(world, 'red', 10).y = 470;
    byNumber(world, 'red', 4).x = 700; byNumber(world, 'red', 4).y = 260;
    byNumber(world, 'red', 5).x = 690; byNumber(world, 'red', 5).y = 540;
    byNumber(world, 'blue', 9).x = 1060; byNumber(world, 'blue', 9).y = 480;
    byNumber(world, 'blue', 10).x = 940; byNumber(world, 'blue', 10).y = 300;
    byNumber(world, 'blue', 4).x = 1120; byNumber(world, 'blue', 4).y = 250;
    byNumber(world, 'blue', 5).x = 1110; byNumber(world, 'blue', 5).y = 530;
    world.ball.x = 1092;
    world.ball.y = 374;
    world.ball.vx = 190;
    world.ball.vy = -14;
    world.controlledIndex = 3;
    world.kickCooldown = 0.3;
    return;
  }

  if (name === 'end') {
    // Full time: the clock has hit 0:00 with Crimson ahead 2-1, and the
    // full-time panel (final score, winner, Play Again) is on screen.
    world.score = { red: 2, blue: 1 };
    world.clock = 0;
    world.phase = 'fulltime';
    world.ball.x = 640;
    world.ball.y = 628;
    world.ball.vx = 0;
    world.ball.vy = 0;
    // Line the teams up where the panel does not cover them: outfielders
    // in two columns flanking the panel, goalkeepers on their lines, so
    // both teams and the ball stay visible behind the full-time panel.
    byNumber(world, 'red', 4).x = 210; byNumber(world, 'red', 4).y = 210;
    byNumber(world, 'red', 5).x = 210; byNumber(world, 'red', 5).y = 575;
    byNumber(world, 'red', 10).x = 300; byNumber(world, 'red', 10).y = 340;
    byNumber(world, 'red', 9).x = 300; byNumber(world, 'red', 9).y = 430;
    byNumber(world, 'blue', 9).x = 980; byNumber(world, 'blue', 9).y = 340;
    byNumber(world, 'blue', 10).x = 980; byNumber(world, 'blue', 10).y = 430;
    byNumber(world, 'blue', 4).x = 1070; byNumber(world, 'blue', 4).y = 210;
    byNumber(world, 'blue', 5).x = 1070; byNumber(world, 'blue', 5).y = 575;
    return;
  }

  // 'start' (and anything else): title screen over the kickoff lineup.
  world.phase = 'title';
  world.clock = MATCH_SECONDS;
  world.score = { red: 0, blue: 0 };
  world.ball.x = 640;
  world.ball.y = 628;
  world.ball.vx = 0;
  world.ball.vy = 0;
  // Same flanking lineup as the full-time scene, so both teams and the
  // ball are visible around the title panel instead of hidden behind it.
  byNumber(world, 'red', 4).x = 210; byNumber(world, 'red', 4).y = 210;
  byNumber(world, 'red', 5).x = 210; byNumber(world, 'red', 5).y = 575;
  byNumber(world, 'red', 10).x = 300; byNumber(world, 'red', 10).y = 340;
  byNumber(world, 'red', 9).x = 300; byNumber(world, 'red', 9).y = 430;
  byNumber(world, 'blue', 9).x = 980; byNumber(world, 'blue', 9).y = 340;
  byNumber(world, 'blue', 10).x = 980; byNumber(world, 'blue', 10).y = 430;
  byNumber(world, 'blue', 4).x = 1070; byNumber(world, 'blue', 4).y = 210;
  byNumber(world, 'blue', 5).x = 1070; byNumber(world, 'blue', 5).y = 575;
}
