// The farm world: parallax sunset sky, fences, ground, obstacles and corn.
import { GROUND_Y, H, W, createRandom } from './config.js';

export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_CART = 'cart';
export const KIND_BRANCH = 'branch';
export const KIND_KNIFE = 'knife';

// Obstacle shapes: { kind, x, w, h, yTop, slideUnder }
function makeObstacle(kind, x, rng) {
  switch (kind) {
    case KIND_HAY: return { kind, x, w: 48, h: 58, slideUnder: false, bob: 0 };
    case KIND_PUMPKIN: return { kind, x, w: 42, h: 36, slideUnder: false, bob: 0 };
    case KIND_CART: return { kind, x, w: 96, h: 74, slideUnder: true, bob: 0 };
    case KIND_BRANCH: return { kind, x, w: 70, h: 26, slideUnder: true, bob: 0 };
    case KIND_KNIFE: return { kind, x, w: 64, h: 16, slideUnder: true, bob: rng() * Math.PI * 2 };
    default: return { kind, x, w: 40, h: 40, slideUnder: false, bob: 0 };
  }
}

function obstacleTop(o) {
  if (o.kind === KIND_BRANCH) return GROUND_Y - 70;
  if (o.kind === KIND_KNIFE) return GROUND_Y - 60 + Math.sin(o.bob) * 5;
  return GROUND_Y - o.h;
}

// Solid hitboxes in world coords. Slide-under obstacles (branch, knife,
// cart) leave a gap at the bottom the sliding turkey (top 486) fits through.
function obstacleSolids(o) {
  const top = obstacleTop(o);
  if (o.kind === KIND_CART) return [{ x: o.x, y: top + 8, w: o.w, h: 20 }];
  if (o.kind === KIND_BRANCH || o.kind === KIND_KNIFE) return [{ x: o.x, y: top, w: o.w, h: o.h }];
  return [{ x: o.x, y: top, w: o.w, h: GROUND_Y - top }];
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  return {
    rng,
    distance: 0, // metres
    speed: 260,
    obstacles: [],
    corns: [],
    spawnIn: 1.2, // seconds until next obstacle
    time: 0,
    clouds: Array.from({ length: 6 }, (_, i) => ({ x: rng() * W, y: 40 + rng() * 120, s: 0.6 + rng() * 0.9, v: 12 + i * 3 })),
    fences: Array.from({ length: 14 }, (_, i) => ({ x: i * 80 })),
    pumpkins: Array.from({ length: 10 }, (_, i) => ({ x: 60 + i * 110 + rng() * 40, s: 0.7 + rng() * 0.5 })),
  };
}

function pickKind(rng, distance) {
  const r = rng();
  if (distance < 150) return r < 0.6 ? KIND_HAY : KIND_PUMPKIN;
  if (distance < 600) {
    if (r < 0.34) return KIND_HAY;
    if (r < 0.62) return KIND_PUMPKIN;
    if (r < 0.82) return KIND_BRANCH;
    return KIND_KNIFE;
  }
  if (r < 0.26) return KIND_HAY;
  if (r < 0.46) return KIND_PUMPKIN;
  if (r < 0.62) return KIND_BRANCH;
  if (r < 0.82) return KIND_KNIFE;
  return KIND_CART;
}

export function updateWorld(world, dt, speed) {
  world.time += dt;
  world.speed = speed;
  world.distance += (speed * dt) / 24; // ~24 px per metre
  // parallax drift
  for (const c of world.clouds) { c.x -= c.v * dt; if (c.x < -160) { c.x = W + 40; c.y = 40 + world.rng() * 120; } }
  for (const f of world.fences) { f.x -= speed * dt; if (f.x < -80) f.x += 14 * 80; }
  for (const p of world.pumpkins) { p.x -= speed * dt * 0.9; if (p.x < -60) p.x += 10 * 110; }
  // spawn obstacles
  world.spawnIn -= dt;
  if (world.spawnIn <= 0) {
    const kind = pickKind(world.rng, world.distance);
    world.obstacles.push(makeObstacle(kind, W + 40, world.rng));
    // corn arc over jumpable obstacles, or a low row of corn
    if (kind === KIND_HAY || kind === KIND_PUMPKIN || kind === KIND_CART) {
      for (let i = 0; i < 3; i += 1) world.corns.push({ x: W + 60 + i * 34, y: GROUND_Y - 130 - Math.abs(i - 1) * -22, got: false });
    } else if (world.rng() < 0.5) {
      for (let i = 0; i < 3; i += 1) world.corns.push({ x: W + 60 + i * 36, y: GROUND_Y - 40, got: false });
    }
    // Keep obstacles at least ~1.2 s of travel apart so a jump or a slide
    // always finishes before the next obstacle arrives.
    const gap = Math.max(1.15, 1.6 - world.distance / 4000);
    world.spawnIn = gap * (0.9 + world.rng() * 0.35);
  }
  // move + cull
  for (const o of world.obstacles) { o.x -= speed * dt; if (o.kind === KIND_KNIFE) o.bob += dt * 5; }
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > -80);
  for (const c of world.corns) c.x -= speed * dt;
  world.corns = world.corns.filter((c) => c.x > -30 && !c.got);
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// Returns { hit: obstacle|null, corn: number } for this step.
export function checkCollisions(world, turkey, turkeyH) {
  let hit = null;
  const tx = turkey.x + 8, ty = turkey.y + (56 - turkeyH), tw = 48, th = turkeyH;
  for (const o of world.obstacles) {
    for (const s of obstacleSolids(o)) {
      if (rectsOverlap(tx, ty, tw, th, s.x + 4, s.y, s.w - 8, s.h)) { hit = o; break; }
    }
    if (hit) break;
  }
  let corn = 0;
  for (const c of world.corns) {
    if (!c.got && rectsOverlap(tx, ty, tw, th, c.x - 10, c.y - 10, 20, 20)) { c.got = true; corn += 1; }
  }
  return { hit, corn };
}

export function drawWorld(ctx, world, ovenThreat) {
  // sunset sky
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#f97316');
  sky.addColorStop(0.55, '#f7b267');
  sky.addColorStop(1, '#fde68a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);
  // sun
  ctx.fillStyle = '#fff7cc';
  ctx.beginPath(); ctx.arc(830, 110, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,247,204,0.35)';
  ctx.beginPath(); ctx.arc(830, 110, 66, 0, Math.PI * 2); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 34 * c.s, c.y + 6, 36 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // distant hills
  ctx.fillStyle = '#c2703d';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 60);
  ctx.quadraticCurveTo(260, GROUND_Y - 150, 520, GROUND_Y - 70);
  ctx.quadraticCurveTo(780, GROUND_Y - 130, W, GROUND_Y - 60);
  ctx.lineTo(W, GROUND_Y); ctx.lineTo(0, GROUND_Y);
  ctx.fill();
  // the giant oven on the horizon: looms larger as lives are lost
  const ovenScale = 0.55 + ovenThreat * 0.75;
  const ox = 880, oy = GROUND_Y - 150 * ovenScale;
  ctx.save();
  ctx.globalAlpha = 0.55 + ovenThreat * 0.45;
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(ox - 55 * ovenScale, oy, 110 * ovenScale, 150 * ovenScale);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(ox - 38 * ovenScale, oy + 30 * ovenScale, 76 * ovenScale, 90 * ovenScale);
  ctx.fillStyle = ovenThreat > 0.6 ? '#f97316' : '#52525b';
  ctx.fillRect(ox - 30 * ovenScale, oy + 42 * ovenScale, 60 * ovenScale, 66 * ovenScale);
  ctx.fillStyle = '#e4e4e7';
  ctx.fillRect(ox - 55 * ovenScale, oy + 126 * ovenScale, 110 * ovenScale, 8 * ovenScale);
  ctx.restore();
  ctx.fillStyle = '#7c2d12';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE OVEN', ox, oy - 8);
  // barn silhouette
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.moveTo(60, GROUND_Y - 96); ctx.lineTo(60, GROUND_Y - 30);
  ctx.lineTo(170, GROUND_Y - 30); ctx.lineTo(170, GROUND_Y - 96);
  ctx.lineTo(115, GROUND_Y - 128); ctx.closePath(); ctx.fill();
  // fence line
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  for (const f of world.fences) {
    ctx.beginPath();
    ctx.moveTo(f.x, GROUND_Y - 34); ctx.lineTo(f.x, GROUND_Y - 6);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y - 30); ctx.lineTo(W, GROUND_Y - 30); ctx.stroke();
  // ground
  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#854d0e';
  ctx.fillRect(0, GROUND_Y, W, 8);
  // pumpkins in the field
  for (const p of world.pumpkins) {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath(); ctx.ellipse(p.x, GROUND_Y + 34, 20 * p.s, 14 * p.s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(p.x - 2, GROUND_Y + 34 - 20 * p.s, 4, 8);
  }
  // corn pickups
  for (const c of world.corns) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 8, 12, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#65a30d';
    ctx.beginPath(); ctx.ellipse(c.x - 4, c.y + 8, 5, 8, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  // obstacles
  for (const o of world.obstacles) drawObstacle(ctx, o);
}

function drawObstacle(ctx, o) {
  const top = obstacleTop(o);
  if (o.kind === KIND_HAY) {
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.ellipse(o.x + 24, top + 30, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(o.x + 24, top + 30, 16, 19, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.x + 6, top + 18); ctx.lineTo(o.x + 42, top + 18); ctx.stroke();
  } else if (o.kind === KIND_PUMPKIN) {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath(); ctx.ellipse(o.x + 21, top + 20, 21, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(o.x + 21, top + 4); ctx.lineTo(o.x + 21, top + 36); ctx.stroke();
    ctx.fillStyle = '#16a34a'; ctx.fillRect(o.x + 19, top - 2, 4, 8);
  } else if (o.kind === KIND_CART) {
    // a hay cart with room underneath: slide under the bed
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.ellipse(o.x + 48, top + 2, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(o.x, top + 20, 96, 14);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(o.x + 6, top + 8, 84, 14);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(o.x, top + 34, 6, 40);
    ctx.fillRect(o.x + 90, top + 34, 6, 40);
    ctx.beginPath(); ctx.arc(o.x + 22, top + 62, 11, 0, Math.PI * 2); ctx.arc(o.x + 74, top + 62, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SLIDE!', o.x + 48, top - 6);
  } else if (o.kind === KIND_BRANCH) {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(o.x, top, 70, 12);
    ctx.fillStyle = '#16a34a';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath(); ctx.ellipse(o.x + 10 + i * 16, top + 14, 10, 6, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('DUCK!', o.x + 35, top - 6);
  } else if (o.kind === KIND_KNIFE) {
    ctx.save();
    ctx.translate(o.x + 32, top + 8);
    ctx.rotate(0.12);
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath(); ctx.moveTo(-32, -4); ctx.lineTo(14, -7); ctx.lineTo(30, 0); ctx.lineTo(14, 7); ctx.lineTo(-32, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-32, -5, 14, 10);
    ctx.restore();
  }
}
