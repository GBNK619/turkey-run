// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the obstacle pattern. ?shot=1..4 (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { H, STEP, W } from './config.js';
import { drawTurkey } from './turkey.js';
import { drawWorld } from './world.js';
import { drawFarmer, ovenThreat } from './farmer.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, drawFlash, drawHud, drawOver, drawPaused, drawTitle } from './hud.js';
import { createAudio } from './audio.js';
import { createGame } from './engine.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const game = createGame(seed, audio);

function draw() {
  const s = game.state;
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, s.world, ovenThreat(s.farmer, s.lives, s.maxLives));
  drawFarmer(ctx, s.farmer, s.turkey.x);
  drawTurkey(ctx, s.turkey);
  if (s.screen === SCREEN_PLAY || s.screen === SCREEN_PAUSED) drawHud(ctx, s);
  if (s.screen === SCREEN_TITLE) drawTitle(ctx, s.best);
  if (s.screen === SCREEN_PAUSED) drawPaused(ctx);
  if (s.screen === SCREEN_OVER) drawOver(ctx, s);
  drawFlash(ctx, Math.max(0, s.flash));
  status.textContent = `Score ${s.score}, distance ${Math.floor(s.distance)} metres, ${s.lives} lives.`;
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const keys = {};
  let jumpQueued = false;
  let confirmQueued = false;
  function onKey(e) {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.type === 'keydown' && !e.repeat) {
      keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') jumpQueued = true;
      if (e.code === 'Enter') confirmQueued = true;
      if (e.code === 'KeyP') togglePause();
      if (e.code === 'KeyM') audio.toggleMute();
      if (e.code === 'KeyR' && game.state.screen === SCREEN_OVER) restart();
    }
    if (e.type === 'keyup') keys[e.code] = false;
  }
  function togglePause() {
    if (game.state.screen === SCREEN_PLAY) game.state.screen = SCREEN_PAUSED;
    else if (game.state.screen === SCREEN_PAUSED) game.state.screen = SCREEN_PLAY;
  }
  function restart() {
    const best = game.state.best;
    game.reset();
    game.state.best = best;
    game.state.screen = SCREEN_PLAY;
  }
  function start() {
    game.reset();
    game.state.screen = SCREEN_PLAY;
  }
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  canvas.addEventListener('pointerdown', () => {
    if (game.state.screen === SCREEN_TITLE) start();
    else if (game.state.screen === SCREEN_OVER) restart();
    else if (game.state.screen === SCREEN_PAUSED) togglePause();
    else jumpQueued = true;
  });
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (game.state.screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const input = {
          jump: jumpQueued,
          slide: !!(keys.ArrowDown || keys.KeyS),
        };
        jumpQueued = false;
        game.step(STEP, input);
        if (game.state.screen !== SCREEN_PLAY) { accumulator = 0; break; }
      }
    } else {
      accumulator = 0;
      if (confirmQueued) {
        confirmQueued = false;
        if (game.state.screen === SCREEN_TITLE) start();
        else if (game.state.screen === SCREEN_OVER) restart();
      }
      jumpQueued = false;
    }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
