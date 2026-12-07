// Pocket Pitch rendering: pitch, goals, players, ball, scoreboard, clock
// and the title / goal / full-time overlays. Everything is drawn with the
// canvas 2D API; no images, no web fonts, no network use. Text is kept
// large and high-contrast so the scoreboard and clock read at a glance
// even in a small screenshot thumbnail.

import {
  AGAIN_BUTTON, BALL_R, GOAL_DEPTH, GOAL_MOUTH, H, HUD_H, PITCH, PLAYER_R,
  START_BUTTON, TEAMS, W, fmtClock,
} from './config.js';
import { winnerText } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Surround + grass stripes.
  ctx.fillStyle = '#1d7a38';
  ctx.fillRect(0, HUD_H, W, H - HUD_H);
  const stripes = 10;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i += 1) {
    if (i % 2 === 0) {
      ctx.fillStyle = '#2e9e4f';
      ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw, PITCH.h);
    }
  }
  // Mowing sheen.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, 90);

  // Goals: pale net boxes behind the goal lines, white posts on top.
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    ctx.fillStyle = '#e8f4ff';
    ctx.fillRect(gx, GOAL_MOUTH.y, GOAL_DEPTH, GOAL_MOUTH.h);
    ctx.strokeStyle = 'rgba(90,120,150,0.55)';
    ctx.lineWidth = 1;
    for (let gx2 = gx + 7; gx2 < gx + GOAL_DEPTH; gx2 += 7) {
      ctx.beginPath(); ctx.moveTo(gx2, GOAL_MOUTH.y); ctx.lineTo(gx2, GOAL_MOUTH.y + GOAL_MOUTH.h); ctx.stroke();
    }
    for (let gy = GOAL_MOUTH.y + 9; gy < GOAL_MOUTH.y + GOAL_MOUTH.h; gy += 9) {
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + GOAL_DEPTH, gy); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(gx, GOAL_MOUTH.y, GOAL_DEPTH, GOAL_MOUTH.h);
  }

  // White markings.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 388, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(640, 388, 5, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes + six-yard boxes + spots + D arcs.
  for (const side of ['left', 'right']) {
    const bx = side === 'left' ? PITCH.x : PITCH.x + PITCH.w - 168;
    ctx.strokeRect(bx, 238, 168, 300);
    const sx = side === 'left' ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sx, 313, 62, 150);
    const px = side === 'left' ? PITCH.x + 116 : PITCH.x + PITCH.w - 116;
    ctx.beginPath(); ctx.arc(px, 388, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(px, 388, 62, side === 'left' ? -0.9 : Math.PI - 0.9, side === 'left' ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath(); ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#1c2733';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.stroke();
  // Pentagon dots.
  ctx.fillStyle = '#1c2733';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, 4, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 7.5, ball.y + Math.sin(a) * 7.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team];
  const r = p.gk ? 18 : PLAYER_R;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + r - 2, r * 0.95, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Controlled-player ring + marker.
  if (isControlled) {
    const pulse = 3 + Math.sin(time * 5) * 1.5;
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 6 + pulse * 0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r - 20);
    ctx.lineTo(p.x - 8, p.y - r - 32);
    ctx.lineTo(p.x + 8, p.y - r - 32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c2733';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', p.x, p.y - r - 36);
  }
  // Body: shirt disc, head, shirt number; goalkeepers get a GK tag below.
  ctx.fillStyle = team.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = team.skin;
  ctx.beginPath(); ctx.arc(p.x, p.y - 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 9);
  ctx.textBaseline = 'alphabetic';
  if (p.gk) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('GK', p.x, p.y + r + 14);
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = '#10231a';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('POCKET PITCH', 24, 47);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8b4';
  ctx.fillText('5-A-SIDE  •  2:00 MATCH', 24, 66);

  // Scoreboard pill: team colour blocks, names, and the score.
  const cx = 640;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, cx - 250, 10, 500, 56, 12);
  ctx.fill();
  ctx.fillStyle = TEAMS.red.shirt;
  roundRect(ctx, cx - 250, 10, 148, 56, 12);
  ctx.fill();
  ctx.fillRect(cx - 114, 10, 14, 56);
  ctx.fillStyle = TEAMS.blue.shirt;
  roundRect(ctx, cx + 102, 10, 148, 56, 12);
  ctx.fill();
  ctx.fillRect(cx + 88, 10, 14, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CRIMSON', cx - 176, 45);
  ctx.fillText('AZURE', cx + 176, 45);
  // Scores flank the clock box (which would cover a centred score):
  // Crimson's score just left of the clock, Azure's just right of it.
  ctx.fillStyle = '#10231a';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(world.score.red), cx - 75, 47);
  ctx.fillText(String(world.score.blue), cx + 75, 47);

  // Clock box, front and centre so 0:00 is unmistakable at full time.
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, cx - 62, 14, 124, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#10231a';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(fmtClock(world.clock), cx, 47);
  ctx.fillStyle = '#cfe8d8';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(world.phase === 'fulltime' ? 'FULL TIME' : 'MATCH CLOCK', W - 24, 47);
}

function drawHint(ctx, world) {
  ctx.fillStyle = 'rgba(16,35,26,0.82)';
  roundRect(ctx, 56, H - 34, 1168, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#eafaf0';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const msg = world.phase === 'play'
    ? 'WASD / ARROWS move  •  SPACE or CLICK shoot toward cursor  •  F pass  •  ENTER restart'
    : 'Click START / PLAY AGAIN, or press ENTER';
  ctx.fillText(msg, 640, H - 15);
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,24,16,0.78)';
  ctx.fillRect(0, HUD_H, W, H - HUD_H);
  ctx.fillStyle = '#fdfdf8';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 5;
  ctx.stroke();
}

function drawButton(ctx, rect, label) {
  ctx.fillStyle = '#e5484d';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 9);
}

export function drawWorld(ctx, world, input) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#2e9e4f';
  ctx.fillRect(0, 0, W, H);
  drawPitch(ctx);

  // Aim guide while playing: faint line from the ball toward the cursor.
  if (world.phase === 'play' && input) {
    const b = world.ball;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(input.mouse.x, input.mouse.y); ctx.stroke();
    ctx.setLineDash([]);
  }

  const reds = world.players.filter((p) => p.team === 'red');
  const controlled = reds[world.controlledIndex] || reds[4];
  // Draw in y order so nearer players overlap correctly.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, world.phase === 'play' && p === controlled, world.time);
  drawBall(ctx, world.ball);
  drawHud(ctx, world);

  if (world.phase === 'title') {
    drawPanel(ctx, 330, 150, 620, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5484d';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('POCKET PITCH', 640, 232);
    ctx.fillStyle = '#10231a';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('CRIMSON  vs  AZURE  •  5-a-side', 640, 276);
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillStyle = '#3d4a42';
    ctx.fillText('First to the final whistle wins. Score more goals', 640, 318);
    ctx.fillText('than Azure before the 2:00 clock runs out.', 640, 344);
    ctx.fillText('Move: WASD / Arrows   •   Shoot: SPACE or Click', 640, 386);
    ctx.fillText('Pass: F   •   You control the ringed Crimson player', 640, 414);
    ctx.fillText('Goalkeepers dive. Teammates chase, pass and shoot.', 640, 442);
    drawButton(ctx, START_BUTTON, '▶  START MATCH');
  } else if (world.phase === 'goal') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,24,16,0.55)';
    roundRect(ctx, 340, 170, 600, 110, 16);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(world.goalMessage, 640, 228);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`CRIMSON ${world.score.red} – ${world.score.blue} AZURE`, 640, 262);
  } else if (world.phase === 'fulltime') {
    drawPanel(ctx, 330, 150, 620, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#10231a';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText('FULL TIME', 640, 224);
    ctx.fillStyle = '#e5484d';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(`CRIMSON ${world.score.red} – ${world.score.blue} AZURE`, 640, 296);
    ctx.fillStyle = '#10231a';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(winnerText(world), 640, 348);
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillStyle = '#3d4a42';
    ctx.fillText('The clock hit 0:00. Play again for a rematch?', 640, 386);
    ctx.fillText('The team with more goals takes the match.', 640, 414);
    ctx.fillText('Final score shown above — kick off again below.', 640, 442);
    drawButton(ctx, AGAIN_BUTTON, '↻  PLAY AGAIN');
  }

  drawHint(ctx, world);
}
