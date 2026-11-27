// The game engine: pure state + fixed-step update, no DOM. main.js wires it
// to the canvas and input; tests drive it headlessly.
import {
  BEST_KEY, ESCAPE_DISTANCE, BASE_SPEED, MAX_SPEED, SPEED_RAMP, START_LIVES, STEP,
} from './config.js';
import { createTurkey, turkeyHeight, updateTurkey } from './turkey.js';
import { checkCollisions, createWorld, updateWorld } from './world.js';
import { createFarmer, farmerHit, updateFarmer } from './farmer.js';
import { SCREEN_OVER, SCREEN_PLAY } from './hud.js';

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off */ }
}

export const NO_AUDIO = { jump() {}, coin() {}, hit() {}, win() {}, lose() {} };

export function createGame(seedValue, audio) {
  const sfx = audio || NO_AUDIO;
  const game = {
    state: null,
    reset() {
      this.state = {
        screen: 'title',
        score: 0,
        distance: 0,
        lives: START_LIVES,
        maxLives: START_LIVES,
        speed: BASE_SPEED,
        corn: 0,
        best: readBest(),
        won: false,
        flash: 0,
        cleanTime: 0,
        turkey: createTurkey(),
        world: createWorld(seedValue),
        farmer: createFarmer(),
      };
    },
    step(dt, input) {
      const s = this.state;
      if (s.screen !== SCREEN_PLAY) return;
      s.speed = Math.min(MAX_SPEED, BASE_SPEED + s.distance * SPEED_RAMP);
      const jumped = updateTurkey(s.turkey, dt, input, s.speed);
      if (jumped) sfx.jump();
      updateWorld(s.world, dt, s.speed);
      s.distance = s.world.distance;
      updateFarmer(s.farmer, dt, s.speed, s.cleanTime);
      s.cleanTime += dt;
      const { hit, corn } = checkCollisions(s.world, s.turkey, turkeyHeight(s.turkey));
      if (corn > 0) {
        s.corn += corn;
        s.score += corn * 25;
        sfx.coin();
      }
      s.score = Math.floor(s.distance) + s.corn * 25;
      if (hit && s.turkey.invuln <= 0) {
        s.lives -= 1;
        s.turkey.invuln = 1.2;
        s.flash = 0.35;
        s.cleanTime = 0;
        farmerHit(s.farmer);
        sfx.hit();
        s.world.obstacles = s.world.obstacles.filter((o) => o !== hit);
        if (s.lives <= 0) {
          s.screen = SCREEN_OVER;
          s.won = false;
          if (s.score > s.best) { s.best = s.score; saveBest(s.best); }
          sfx.lose();
        }
      }
      if (s.farmer.gap <= 45 && s.turkey.invuln <= 0) {
        s.lives -= 1;
        s.turkey.invuln = 1.2;
        s.flash = 0.35;
        s.cleanTime = 0;
        s.farmer.gap = 200;
        sfx.hit();
        if (s.lives <= 0) {
          s.screen = SCREEN_OVER;
          s.won = false;
          if (s.score > s.best) { s.best = s.score; saveBest(s.best); }
          sfx.lose();
        }
      }
      if (s.distance >= ESCAPE_DISTANCE) {
        s.screen = SCREEN_OVER;
        s.won = true;
        if (s.score > s.best) { s.best = s.score; saveBest(s.best); }
        sfx.win();
      }
      if (s.flash > 0) s.flash -= dt;
    },
  };
  game.reset();
  return game;
}
