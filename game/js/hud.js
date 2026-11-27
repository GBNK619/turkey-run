// HUD and screens: score/distance/lives/speed, title, pause and end screens.
import { ESCAPE_DISTANCE, H, W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function hearts(ctx, lives, maxLives) {
  for (let i = 0; i < maxLives; i += 1) {
    const x = 218 + i * 28;
    const y0 = 16;
    ctx.fillStyle = i < lives ? '#dc2626' : 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y0 + 18);
    ctx.bezierCurveTo(x - 10, y0 + 6, x - 18, y0 + 16, x, y0 + 30);
    ctx.bezierCurveTo(x + 18, y0 + 16, x + 10, y0 + 6, x, y0 + 18);
    ctx.fill();
  }
}

export function drawHud(ctx, state) {
  ctx.save();
  // top-left panel
  ctx.fillStyle = 'rgba(20,12,6,0.72)';
  ctx.beginPath(); ctx.roundRect(12, 12, 300, 86, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${state.score}`, 24, 42);
  ctx.font = '16px sans-serif';
  ctx.fillText(`DISTANCE ${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 24, 66);
  ctx.fillText(`SPEED ${Math.round(state.speed * 3.6 / 24)} km/h`, 24, 88);
  hearts(ctx, state.lives, state.maxLives);
  // distance progress bar
  ctx.fillStyle = 'rgba(20,12,6,0.72)';
  ctx.beginPath(); ctx.roundRect(W - 312, 12, 300, 34, 10); ctx.fill();
  ctx.fillStyle = '#f59e0b';
  const p = Math.min(1, state.distance / ESCAPE_DISTANCE);
  ctx.beginPath(); ctx.roundRect(W - 300, 22, 276 * p, 14, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(p >= 1 ? 'FREEDOM!' : `ESCAPE ${Math.floor(p * 100)}%`, W - 162, 33);
  ctx.restore();
}

function panel(ctx, title, lines, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,6,0.78)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 320, 110, 640, 380, 16); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(W / 2 - 320, 110, 640, 380, 16); ctx.stroke();
  ctx.fillStyle = accent; ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(title, W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 240 + i * 34));
  ctx.restore();
}

export function drawTitle(ctx, best) {
  panel(ctx, 'TURKEY RUN', [
    'Gobble or be gobbled — Thanksgiving is coming!',
    'The farmer is behind you. The oven is waiting.',
    'SPACE / ↑ / CLICK — jump      ↓ — slide under branches & knives',
    'P — pause      M — mute      R — restart after being caught',
    'Grab corn for +25. Reach 2000 m to escape.',
    best > 0 ? `Best score so far: ${best}` : 'No best score yet — make the first run count.',
    'Press ENTER or CLICK to start',
  ], '#f59e0b');
}

export function drawPaused(ctx) {
  panel(ctx, 'PAUSED', [
    'The farmer waits for no turkey.',
    'Press P or CLICK to keep running',
  ], '#38bdf8');
}

export function drawOver(ctx, state) {
  if (state.won) {
    panel(ctx, 'ESCAPED!', [
      `You made it ${Math.floor(state.distance)} m — the farm is behind you!`,
      `Final score: ${state.score}   Corn grabbed: ${state.corn}`,
      `Best score: ${state.best}`,
      'Press R or CLICK to run again',
    ], '#22c55e');
  } else {
    panel(ctx, 'CAUGHT!', [
      'Thanksgiving dinner it is…',
      `You ran ${Math.floor(state.distance)} m and scored ${state.score}.`,
      `Corn grabbed: ${state.corn}   Best score: ${state.best}`,
      'Press R or CLICK to run again',
    ], '#dc2626');
  }
}

export function drawFlash(ctx, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(220,38,38,${alpha})`;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
