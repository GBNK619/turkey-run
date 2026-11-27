// The turkey: physics (run, jump, slide) and canvas drawing.
import { GRAVITY, GROUND_Y, JUMP_V, PLAYER_X } from './config.js';

export const TURKEY_W = 64;
export const TURKEY_H = 56;
export const SLIDE_H = 34;

export function createTurkey() {
  return {
    x: PLAYER_X,
    y: GROUND_Y - TURKEY_H, // top of the bird
    vy: 0,
    sliding: false,
    onGround: true,
    runPhase: 0,
    invuln: 0, // seconds of post-hit flashing
    dead: false,
  };
}

export function turkeyHeight(t) {
  return t.sliding && t.onGround ? SLIDE_H : TURKEY_H;
}

export function updateTurkey(t, dt, input, speed) {
  t.runPhase += dt * (speed / 28);
  if (t.invuln > 0) t.invuln -= dt;
  if (input.jump && t.onGround) {
    t.vy = JUMP_V;
    t.onGround = false;
    t.sliding = false;
    return 'jump';
  }
  t.sliding = input.slide && t.onGround;
  if (!t.onGround) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y - TURKEY_H) {
      t.y = GROUND_Y - TURKEY_H;
      t.vy = 0;
      t.onGround = true;
    }
  }
  return null;
}

// Draw the turkey with plain canvas paths: brown body, fanned tail,
// white head, orange beak, red wattle, animated legs.
export function drawTurkey(ctx, t) {
  const h = turkeyHeight(t);
  const x = t.x;
  const y = t.y + (TURKEY_H - h);
  const blink = t.invuln > 0 && Math.floor(t.invuln * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  const legSwing = Math.sin(t.runPhase) * (t.onGround ? 9 : 2);
  // legs
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 24, y + h - 4); ctx.lineTo(x + 24 + legSwing, GROUND_Y + 2);
  ctx.moveTo(x + 40, y + h - 4); ctx.lineTo(x + 40 - legSwing, GROUND_Y + 2);
  ctx.stroke();
  // tail fan
  ctx.fillStyle = '#8b5a2b';
  for (let i = -2; i <= 2; i += 1) {
    const a = -Math.PI / 2 + i * 0.42;
    ctx.beginPath();
    ctx.ellipse(x + 6 + Math.cos(a) * 22, y + 16 + Math.sin(a) * 20, 9, 22, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#a0522d';
  ctx.beginPath();
  ctx.ellipse(x + 6 + Math.cos(-Math.PI / 2) * 22, y + 16 + Math.sin(-Math.PI / 2) * 20, 6, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(x + 32, y + h - 18, 30, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath();
  ctx.ellipse(x + 32, y + h - 20, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // wing
  const flap = t.onGround ? Math.sin(t.runPhase * 2) * 3 : -8;
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.ellipse(x + 30, y + h - 20 + flap, 16, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();
  if (!t.sliding) {
    // neck + head
    ctx.fillStyle = '#f3e2c7';
    ctx.beginPath();
    ctx.ellipse(x + 56, y + 8, 7, 14, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 58, y - 6, 10, 0, Math.PI * 2);
    ctx.fill();
    // beak
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(x + 66, y - 8); ctx.lineTo(x + 80, y - 4); ctx.lineTo(x + 66, y - 1);
    ctx.closePath(); ctx.fill();
    // wattle
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(x + 62, y + 4, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // eye
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.arc(x + 60, y - 8, 2.4, 0, Math.PI * 2); ctx.fill();
  } else {
    // sliding: head low, beak forward
    ctx.fillStyle = '#f3e2c7';
    ctx.beginPath(); ctx.arc(x + 58, y + 8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(x + 65, y + 6); ctx.lineTo(x + 79, y + 10); ctx.lineTo(x + 65, y + 13);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.arc(x + 60, y + 6, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
