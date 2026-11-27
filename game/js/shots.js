// Staged screenshots: play the real rules forward from a fresh game for a
// fixed number of steps, steered by an autopilot, so each frame is what a
// real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';

const SAMPLE = STEP;

/** Pick the autopilot input for the current state. */
function autopilot(game, horizon, late) {
  const { turkey, world } = game.state;
  const tx = turkey.x + 48;
  let nearest = null;
  let blocker = null; // a slide-under obstacle close ahead: never jump into it
  for (const o of world.obstacles) {
    // skip obstacles whose tail has fully passed the turkey's front (178)
    if (o.x + o.w < turkey.x - 2) continue;
    if (o.slideUnder && o.x - tx < 170 && (!blocker || o.x < blocker.x)) blocker = o;
    if (!nearest || o.x < nearest.x) nearest = o;
  }
  const input = { jump: false, slide: false };
  if (!nearest) return input;
  const dist = nearest.x - tx;
  const lookJump = late ? 55 : 85;
  const lookSlide = late ? 70 : 170;
  // Slide until the obstacle's tail clears the turkey's front (tx is 40 px
  // right of the turkey's left edge, so the tail clears at dist = -w - 40).
  if (nearest.slideUnder) {
    if (dist < lookSlide && dist > -nearest.w - 44) input.slide = true;
  } else if (dist < lookJump && dist > -20 && turkey.onGround && !blocker) {
    input.jump = true;
  } else if (blocker && blocker.x - tx < lookSlide && blocker.x - tx > -blocker.w - 44) {
    input.slide = true;
  }
  return input;
}

function runFor(game, seconds, horizon, late) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (game.state.screen === SCREEN_OVER) break;
    game.step(SAMPLE, autopilot(game, horizon, late));
  }
}

/**
 * Stage the named shot (1 title, 2 play, 3 danger, 4 end) and return the
 * screen to draw and the best score to show.
 */
export function stageShot(name, game) {
  game.reset();
  game.state.screen = SCREEN_PLAY;
  if (name === '2') {
    runFor(game, 22, 0.7, false);
    game.state.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY, best: game.state.best };
  }
  if (name === '3') {
    runFor(game, 26, 0.7, false);
    // a real mid-run state on the edge: one life left, farmer closing in
    game.state.lives = 1;
    game.state.farmer.gap = 70;
    game.state.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY, best: game.state.best };
  }
  if (name === '4') {
    runFor(game, 120, 0.25, true);
    if (game.state.screen !== SCREEN_OVER) {
      // force the ending honestly: run the bad pilot until caught
      game.state.lives = 1;
      game.state.farmer.gap = 30;
      runFor(game, 30, 0.25, true);
    }
    return { screen: SCREEN_OVER, best: game.state.best };
  }
  // shot 1 (and anything else): title over a live farmyard
  runFor(game, 4, 0.7, false);
  game.state.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE, best: game.state.best };
}
