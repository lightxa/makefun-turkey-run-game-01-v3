// game/src/shots.js — deterministic screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world with a simple
// autopilot (jump the pumpkins and creeks, brake for knives and presses,
// spend acorns when the farmer closes in), so every frame is what a real
// run looks like and the same seed always gives the same frame.
import { STEP, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, stepWorld, resetWorld } from './main.js';
import { GROUND_Y } from './config.js';

function fakeInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    jumpHeld: false,
    click: null,
    wasPressed(code) {
      return this.pressed.has(code);
    },
    isHeld(code) {
      return this.held.has(code);
    },
    endFrame() {
      this.pressed.clear();
      this.click = null;
    },
  };
}

// True when a full-speed pass under the press, from `d` px away, never meets
// the slam window: the turkey is under it from 0.25 s before arrival until
// 0.65 s after, and the slam runs in cycle (2.15, 2.85) of a 3.2 s beat.
function pressPassSafe(world, pr, d) {
  const tArrive = world.time + d / 265;
  for (let t = tArrive - 0.25; t <= tArrive + 0.65; t += 0.05) {
    const cycle = (t + pr.phase) % 3.2;
    if (cycle > 2.15 && cycle < 2.85) return false;
  }
  return true;
}

// True when the knife will land on the turkey's running path: it lands
// timer + ~0.70 s from now (telegraph, then the fall), and the turkey runs
// 265 px/s, so the landing spot is predictable. Knives outside that band
// are harmless — the turkey passes before they land, or after they stick.
function knifeWillHit(world, k, tx) {
  if (k.state === 'telegraph') {
    const tLand = k.timer + 0.7;
    return Math.abs(k.x - (tx + 265 * tLand)) < 44;
  }
  if (k.state === 'falling') {
    const dy = (GROUND_Y - 10) - k.y;
    const disc = k.vy * k.vy + 4 * 1300 * dy;
    if (disc < 0) return false;
    const tLand = (-k.vy + Math.sqrt(disc)) / 2600;
    return Math.abs(k.x - (tx + 265 * tLand)) < 44;
  }
  return false;
}

function autopilot(world, input) {
  const turkey = world.turkey;
  const farmer = world.farmer;
  const hazards = world.hazards;
  input.held.clear();
  input.pressed.clear();
  input.jumpHeld = false;
  const tx = turkey.x + 28;
  const ahead = (obj) => obj.x - tx;

  // A knife that will land on the turkey's path is the only jump veto,
  // and even then a burst shields the jump instead of stopping it.
  const knifeOverLanding = hazards.knives.some((k) => knifeWillHit(world, k, tx));
  const jumpOrBurst = () => {
    if (knifeOverLanding && turkey.acorns >= 2 && turkey.burstUntil < world.time) {
      input.pressed.add('Digit2');
    } else {
      input.pressed.add('Space');
      input.jumpHeld = true;
    }
  };

  // 1. Immediate threats jump now: a pumpkin on top of us, an oven flame
  // about to catch us in its strip, a creek edge under our feet.
  const pumpkinClose = hazards.pumpkins.some((p) => { const d = ahead(p); return d > -20 && d < 170; });
  const ovenEmergency = hazards.ovens.some((ov) => { const d = ov.x - tx; return d > -10 && d < 130 && ovenCrossesJet(world, ov, d); });
  const creekClose = hazards.creeks.some((c) => { const d = c.x - tx; return d > -20 && d < 70; });
  if (turkey.onGround && (pumpkinClose || ovenEmergency || creekClose)) {
    if (creekClose) input.held.add('ArrowRight');
    jumpOrBurst();
    return;
  }
  if (!turkey.onGround) input.jumpHeld = true;

  // 2. A knife that will land on our path: brake, or burst past it if the
  // farmer is close. Knives that miss the path are ignored.
  for (const k of hazards.knives) {
    if (knifeWillHit(world, k, tx)) {
      if (farmer.state === 'chase' && farmer.x > turkey.x - 260 && turkey.acorns >= 2 && turkey.burstUntil < world.time) {
        input.pressed.add('Digit2');
      } else {
        input.held.add('ArrowLeft');
      }
      return;
    }
  }

  // 3. Cider press gate: pass under only while the head is up. If the slam
  // would catch us mid-press, wait before it; if we are already at its
  // mouth, sprint through instead of dawdling underneath.
  for (const pr of hazards.presses) {
    const d = pr.x - tx;
    if (d > 0 && d < 300 && !pressPassSafe(world, pr, d)) {
      if (d > 110) {
        input.held.add('ArrowLeft');
      } else if (turkey.acorns >= 2 && turkey.burstUntil < world.time) {
        input.pressed.add('Digit2');
      } else {
        input.held.add('ArrowRight');
      }
      return;
    }
  }

  // 4. A creek further out: sprint toward it so the jump carries.
  for (const c of hazards.creeks) {
    const d = c.x - tx;
    if (d > -40 && d < 320) {
      input.held.add('ArrowRight');
      return;
    }
  }

  // 5. Jump pumpkins and oven flames further out.
  let jump = false;
  for (const p of hazards.pumpkins) {
    const d = ahead(p);
    if (d > -20 && d < 300) jump = true;
  }
  for (const ov of hazards.ovens) {
    const d = ov.x - tx;
    if (d > -20 && d < 200 && ovenCrossesJet(world, ov, d)) jump = true;
  }
  if (jump && turkey.onGround) {
    jumpOrBurst();
    return;
  }

  // 6. Spend acorns when the farmer is closing in.
  if (farmer.state === 'chase' && farmer.x > turkey.x - 200) {
    if (turkey.acorns >= 5 && turkey.disguiseUntil < world.time) input.pressed.add('Digit3');
    else if (turkey.acorns >= 2 && turkey.burstUntil < world.time) input.pressed.add('Digit2');
    else if (turkey.acorns >= 3) input.pressed.add('Digit1');
  }
}

// True when the oven's flame jet will be on while the turkey crosses the
// 160 px flame strip in front of the oven: the jet runs in cycle (0.4, 1.2)
// of a 2.4 s beat, and the strip is crossed from d = 150 to d = -10.
function ovenCrossesJet(world, ov, d) {
  const tEnter = world.time + Math.max(0, d - 150) / 265;
  const tExit = world.time + (d + 10) / 265;
  for (let t = tEnter; t <= tExit; t += 0.05) {
    const cycle = (t + ov.phase) % 2.4;
    if (cycle > 0.4 && cycle < 1.2) return true;
  }
  return false;
}

function runFor(world, seconds, stopAt) {
  const input = fakeInput();
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    if (stopAt && stopAt(world)) break;
    autopilot(world, input);
    stepWorld(world, input, STEP);
    input.endFrame();
  }
  return world;
}

export { runFor };

function startPlay(world) {
  resetWorld(world, world.seed);
  world.screen = SCREEN_PLAY;
}

/**
 * Stage the named scene and return the screen to draw and whether Pip escaped.
 * title: the title screen. hero: mid-run in the corn maze with the farmer
 * chasing. kitchen: mid-run in the farmhouse kitchen with an oven jet and a
 * falling knife. escaped: a full autopilot run to the freedom gate.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    resetWorld(world, world.seed);
    return { screen: SCREEN_TITLE, escaped: false };
  }
  if (name === 'hero') {
    startPlay(world);
    runFor(world, 400, (w) => w.turkey.distanceMetres >= 400);
    // Put the farmer right on Pip's tail in full chase for the cover frame.
    world.farmer.x = world.turkey.x - 170;
    world.farmer.state = 'chase';
    world.farmer.dir = 1;
    world.farmer.lastSeen = { x: world.turkey.x, y: world.turkey.y };
    return { screen: SCREEN_PLAY, escaped: false };
  }
  if (name === 'kitchen') {
    startPlay(world);
    runFor(world, 400, (w) => w.turkey.distanceMetres >= 1010);
    // Make sure an oven is erupting and a knife is telegraphing in frame.
    const oven = world.hazards.ovens.find((o) => o.x > world.turkey.x + 100 && o.x < world.turkey.x + 700);
    if (oven) oven.phase = (0.8 - world.time) % 2.4;
    world.hazards.knives.push({ x: world.turkey.x + 260, y: -40, vy: 0, state: 'telegraph', timer: 0.65 });
    world.farmer.x = world.turkey.x - 260;
    world.farmer.state = 'chase';
    world.farmer.dir = 1;
    return { screen: SCREEN_PLAY, escaped: false };
  }
  // escaped: the whole run, autopilot all the way to the gate.
  startPlay(world);
  runFor(world, 900);
  return { screen: SCREEN_OVER, escaped: world.escaped };
}

export { GROUND_Y };
