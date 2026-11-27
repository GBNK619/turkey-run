// Shared constants for TURKEY RUN — Gobble or Be Gobbled.
export const W = 1024;
export const H = 640;
export const GROUND_Y = 520;
export const PLAYER_X = 170;
export const STEP = 1 / 60;
export const GRAVITY = 2300;
export const JUMP_V = -860;
export const BASE_SPEED = 260;
export const MAX_SPEED = 540;
export const SPEED_RAMP = 0.055; // px/s gained per metre run
export const ESCAPE_DISTANCE = 2000; // metres to freedom
export const START_LIVES = 3;
export const BEST_KEY = 'turkey-run-best';

// Seeded RNG (mulberry32) so staged screenshots are deterministic.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
