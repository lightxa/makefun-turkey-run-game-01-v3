// game/src/main.js — Pip's Harvest Fair Dash: the world, the fixed-step loop,
// the title / play / caught / escaped states, collisions, scoring and the
// render order. Boots in the browser; shots.js drives the same world
// headlessly for the screenshots.
import { CANVAS, FINISH_METRES, GROUND_Y, TOOLS, FARMER } from './config.js';
import { zoneForMetres, zoneIndexForMetres } from './config.js';
import { createInput } from './input.js';
import { createTurkey, updateTurkey, hurtTurkey, drawTurkey, turkeyIsHidden, turkeyIsDisguised } from './turkey.js';
import { createFarmer, updateFarmer, drawFarmer } from './farmer.js';
import { createHazards, spawnAhead, updateHazards, hazardHit, drawHazards } from './hazards.js';
import { tryUseTool, toolButtonRects } from './tools.js';
import { drawSkyScreen, drawWorldBackdrop } from './zones.js';
import { drawHud, drawTitle, drawEnd } from './hud.js';
import { createAudio } from './audio.js';

export const STEP = 1 / 60;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createWorld(seed) {
  const turkey = createTurkey();
  const farmer = createFarmer(turkey.x - 480);
  farmer.patrolMin = turkey.x - 700;
  farmer.patrolMax = turkey.x - 260;
  farmer.patrolTarget = farmer.patrolMin;
  const hazards = createHazards(seed);
  return {
    seed,
    turkey,
    farmer,
    hazards,
    screen: SCREEN_TITLE,
    escaped: false,
    time: 0,
    zoneTime: 0,
    zoneIndex: 0,
    best: 0,
    hits: {},
    hitLog: [],
    message: '',
    messageUntil: 0,
    cameraX: 0,
  };
}

export function resetWorld(world, seed) {
  const best = world.best;
  const fresh = createWorld(seed);
  fresh.best = best;
  Object.assign(world, fresh);
}

function currentZone(world) {
  return zoneForMetres(world.turkey.distanceMetres);
}

function recenterFarmer(world) {
  const farmer = world.farmer;
  const turkey = world.turkey;
  if (turkey.x - farmer.x > 760) {
    farmer.x = turkey.x - 460;
    farmer.patrolMin = turkey.x - 680;
    farmer.patrolMax = turkey.x - 280;
    farmer.patrolTarget = farmer.patrolMin;
    if (farmer.state === 'chase') farmer.state = 'patrol';
  }
  if (farmer.x > turkey.x - 60 && farmer.state !== 'chase') {
    farmer.x = turkey.x - 420;
  }
}

function collectAcorns(world) {
  const turkey = world.turkey;
  for (const a of world.hazards.acorns) {
    if (a.taken) continue;
    if (Math.abs(a.x - (turkey.x + 28)) < 34 && Math.abs(a.y - (turkey.y + 30)) < 44) {
      a.taken = true;
      turkey.acorns += 1;
      turkey.acornsCollected += 1;
      world.audio?.pickup();
    }
  }
  world.hazards.acorns = world.hazards.acorns.filter((a) => !a.taken && a.x > turkey.x - 400);
  for (const h of world.hazards.hearts) {
    if (h.taken) continue;
    if (Math.abs(h.x - (turkey.x + 28)) < 36 && Math.abs(h.y - (turkey.y + 30)) < 46) {
      h.taken = true;
      turkey.hearts = Math.min(3, turkey.hearts + 1);
      world.message = '+1 HEART!';
      world.messageUntil = world.time + 1;
      world.audio?.pickup();
    }
  }
  world.hazards.hearts = world.hazards.hearts.filter((h) => !h.taken && h.x > turkey.x - 400);
}

function checkNearMiss(world) {
  const turkey = world.turkey;
  for (const p of world.hazards.pumpkins) {
    if (!p.nearMissed && !turkey.onGround && p.x < turkey.x - 20 && p.x > turkey.x - 160) {
      p.nearMissed = true;
      turkey.nearMisses += 1;
      world.message = 'NEAR MISS! +25';
      world.messageUntil = world.time + 1;
    }
  }
}

export function stepWorld(world, input, dt) {
  if (world.screen !== SCREEN_PLAY) return;
  world.time += dt;
  const turkey = world.turkey;
  const farmer = world.farmer;
  const zone = currentZone(world);
  const zoneIndex = zoneIndexForMetres(turkey.distanceMetres);
  if (zoneIndex !== world.zoneIndex) {
    world.zoneIndex = zoneIndex;
    world.zoneTime = 0;
    world.message = zone.name + ' — ' + zone.tagline;
    world.messageUntil = world.time + 3;
  }
  world.zoneTime += dt;

  // Tools on keys 1-4, H for haystack, M to mute.
  const toolKeys = { Digit1: 'scatter', Digit2: 'burst', Digit3: 'shell', Digit4: 'haystack' };
  for (const [code, id] of Object.entries(toolKeys)) {
    if (input.wasPressed(code)) {
      const res = tryUseTool(id, turkey, farmer, world.hazards, world.time);
      if (res.ok) {
        world.message = TOOLS[id].name + '!';
        world.messageUntil = world.time + 1.2;
        world.audio?.gobble();
      } else if (res.reason === 'not enough acorns') {
        world.message = 'Not enough acorns!';
        world.messageUntil = world.time + 1.2;
      }
    }
  }
  if (input.wasPressed('KeyH')) {
    const res = tryUseTool('haystack', turkey, farmer, world.hazards, world.time);
    if (res.ok) {
      world.message = 'Hidden in the hay!';
      world.messageUntil = world.time + 1.2;
    }
  }
  if (input.wasPressed('KeyM')) world.muted = world.audio?.toggleMute();

  // Clickable HUD tool buttons.
  if (input.click) {
    for (const btn of toolButtonRects()) {
      if (input.click.x >= btn.x && input.click.x <= btn.x + btn.w && input.click.y >= btn.y && input.click.y <= btn.y + btn.h) {
        const res = tryUseTool(btn.id, turkey, farmer, world.hazards, world.time);
        if (res.ok) world.audio?.gobble();
      }
    }
  }

  updateTurkey(turkey, input, dt, world.time);
  const hidden = turkeyIsHidden(turkey, world.time);
  const disguised = turkeyIsDisguised(turkey, world.time);
  const wasChasing = farmer.state === 'chase';
  updateFarmer(farmer, turkey, dt, world.time, zone, hidden, disguised);
  if (farmer.state === 'chase' && !wasChasing) world.audio?.alarm();
  recenterFarmer(world);

  const cameraRight = world.cameraX + CANVAS.width;
  spawnAhead(world.hazards, cameraRight, zone, turkey.distanceMetres);
  updateHazards(world.hazards, dt, world.time, cameraRight, turkey, zone);
  collectAcorns(world);
  checkNearMiss(world);

  // Farmer catch.
  if (farmer.state === 'chase' && Math.abs(farmer.x - turkey.x) < FARMER.catchDistance && !hidden && !disguised) {
    if (hurtTurkey(turkey, world.time, true)) {
      world.hits.farmer = (world.hits.farmer || 0) + 1;
      world.hitLog.push({ type: 'farmer', time: +world.time.toFixed(2), x: Math.round(turkey.x), hearts: turkey.hearts });
      world.audio?.thud();
      world.message = 'The farmer grabbed a feather!';
      world.messageUntil = world.time + 1.2;
      farmer.state = 'patrol';
      farmer.calmUntil = world.time + 4;
      farmer.x = turkey.x - 420;
    }
  }

  // Hazard hits.
  const hit = hazardHit(world.hazards, turkey, world.time);
  if (hit) {
    if (hit === 'creek') {
      const creek = world.hazards.creeks.find((c) => turkey.x + 50 > c.x && turkey.x + 6 < c.x + c.w);
      if (hurtTurkey(turkey, world.time, false)) {
        world.hits.creek = (world.hits.creek || 0) + 1;
        world.hitLog.push({ type: 'creek', time: +world.time.toFixed(2), x: Math.round(turkey.x), hearts: turkey.hearts });
        turkey.x = (creek ? creek.x : turkey.x) - 120;
        turkey.y = GROUND_Y - 64;
        turkey.vy = 0;
        turkey.onGround = true;
        world.message = 'Splash! Into the creek!';
        world.messageUntil = world.time + 1.2;
      }
    } else if (hurtTurkey(turkey, world.time, false)) {
      world.hits[hit] = (world.hits[hit] || 0) + 1;
      world.hitLog.push({ type: hit, time: +world.time.toFixed(2), x: Math.round(turkey.x), hearts: turkey.hearts });
      world.audio?.thud();
      world.message = hit === 'pumpkin' ? 'Bonked by a pumpkin!' : hit === 'knife' ? 'The carving knife!' : hit === 'press' ? 'Squashed by the press!' : 'Oven flames!';
      world.messageUntil = world.time + 1.2;
    }
  }

  // Score follows distance, acorns gathered and near misses.
  turkey.score = Math.floor(turkey.distanceMetres) + 10 * turkey.acornsCollected + 25 * turkey.nearMisses;

  // Win and lose.
  if (turkey.distanceMetres >= FINISH_METRES) {
    world.screen = SCREEN_OVER;
    world.escaped = true;
    world.best = Math.max(world.best, turkey.score);
    world.audio?.fanfare();
  } else if (turkey.hearts <= 0) {
    world.screen = SCREEN_OVER;
    world.escaped = false;
    world.best = Math.max(world.best, turkey.score);
    world.audio?.caught();
  }

  world.cameraX = Math.max(0, turkey.x - 300);
}

export function renderWorld(ctx, world) {
  const turkey = world.turkey;
  const zone = currentZone(world);
  ctx.save();
  if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world.best);
    ctx.restore();
    return;
  }
  drawSkyScreen(ctx, zone, world.time);
  ctx.translate(-world.cameraX, 0);
  drawWorldBackdrop(ctx, zone, world.time, world.cameraX);
  drawHazards(ctx, world.hazards, world.cameraX, world.time);
  drawTurkey(ctx, turkey, world.time);
  drawFarmer(ctx, world.farmer, world.time);
  ctx.restore();
  drawHud(ctx, turkey, zone, world.zoneTime, world.muted);
  if (world.time < world.messageUntil) {
    ctx.fillStyle = 'rgba(30,20,10,0.75)';
    const tw = ctx.measureText(world.message).width + 32;
    ctx.fillRect((CANVAS.width - tw) / 2, 200, tw, 36);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, CANVAS.width / 2, 224);
    ctx.textAlign = 'left';
  }
  if (world.screen === SCREEN_OVER) {
    drawEnd(ctx, world.escaped, turkey, world.best);
  }
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 7);
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const world = createWorld(seed);
  world.audio = createAudio();
  const input = createInput(canvas);

  // Screenshot scenes (?shot=title|hero|kitchen|escaped) stage the real world
  // with the autopilot in shots.js, then freeze on one frame.
  const shot = params.get('shot');
  if (shot) {
    import('./shots.js').then((shots) => {
      const frozen = shots.stageShot(shot, world);
      world.screen = frozen.screen;
      world.escaped = frozen.escaped;
      renderWorld(ctx, world);
      document.title = 'shot:' + shot;
    });
    return;
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (world.screen === SCREEN_TITLE) {
      world.audio.unlock();
      if (input.wasPressed('Enter') || input.click) {
        world.screen = SCREEN_PLAY;
        world.audio.gobble();
      }
    } else if (world.screen === SCREEN_OVER) {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.click) {
        resetWorld(world, seed);
        world.screen = SCREEN_PLAY;
      }
    } else {
      acc += dt;
      while (acc >= STEP) {
        stepWorld(world, input, STEP);
        input.endFrame();
        acc -= STEP;
      }
    }
    input.endFrame();
    renderWorld(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
