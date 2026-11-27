// The farmer chasing from behind, and the oven threat level.
// The farmer's gap (px behind the turkey) shrinks on every hit and grows
// back while the turkey runs clean and grabs corn.
import { GROUND_Y } from './config.js';

export function createFarmer() {
  return { gap: 260, runPhase: 0, shout: 0 };
}

export function updateFarmer(f, dt, speed, cleanSeconds) {
  f.runPhase += dt * (speed / 26);
  if (f.shout > 0) f.shout -= dt;
  // creep back while running clean, faster the longer the clean streak
  if (cleanSeconds > 4) f.gap = Math.min(300, f.gap + dt * 14);
}

export function farmerHit(f) {
  f.gap = Math.max(40, f.gap - 95);
  f.shout = 1.2;
}

// 0 (safe) .. 1 (the oven is right behind you) from lives lost + gap.
export function ovenThreat(f, lives, maxLives) {
  const lifePart = (maxLives - lives) / maxLives;
  const gapPart = 1 - Math.min(1, f.gap / 300);
  return Math.min(1, lifePart * 0.7 + gapPart * 0.5);
}

export function drawFarmer(ctx, f, turkeyX) {
  const x = turkeyX - f.gap;
  if (x < -90) return;
  const y = GROUND_Y;
  const swing = Math.sin(f.runPhase) * 10;
  ctx.save();
  // legs
  ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 34); ctx.lineTo(x + 18 + swing, y);
  ctx.moveTo(x + 34, y - 34); ctx.lineTo(x + 34 - swing, y);
  ctx.stroke();
  // body: overalls + shirt
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(x + 8, y - 66, 44, 34);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(x + 10, y - 40, 40, 12);
  // arm reaching forward, holding a fork
  ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + 44, y - 58); ctx.lineTo(x + 62, y - 48 + swing * 0.4); ctx.stroke();
  ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 62, y - 48); ctx.lineTo(x + 76, y - 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 74, y - 56); ctx.lineTo(x + 78, y - 50); ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#f3c892';
  ctx.beginPath(); ctx.arc(x + 30, y - 76, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.ellipse(x + 30, y - 86, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x + 20, y - 100, 20, 14);
  // angry eye
  ctx.fillStyle = '#1f2937';
  ctx.beginPath(); ctx.arc(x + 36, y - 78, 2.4, 0, Math.PI * 2); ctx.fill();
  if (f.shout > 0) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + 62, y - 116, 44, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1f2937'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('COME BACK!', x + 62, y - 112);
  }
  ctx.restore();
}
