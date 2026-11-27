// game/src/turkey.js — Pip the turkey: auto-run, jump, hold-to-glide, duck,
// hearts, acorns, disguise and hiding. Drawn from canvas primitives: brown
// body, fanned tail, red wattle, orange beak and a pumpkin shell when disguised.
import { GROUND_Y, TURKEY } from './config.js';

export function createTurkey() {
  return {
    x: 120,
    y: GROUND_Y - TURKEY.height,
    vy: 0,
    onGround: true,
    ducking: false,
    hearts: TURKEY.maxHearts,
    acorns: 4,
    acornsCollected: 0,
    nearMisses: 0,
    score: 0,
    distanceMetres: 0,
    invulnerableUntil: 0,
    disguiseUntil: 0,
    hiddenUntil: 0,
    burstUntil: 0,
    runCycle: 0,
    nearMiss: 0,
  };
}

export function turkeyIsHidden(turkey, time) {
  return time < turkey.hiddenUntil;
}

export function turkeyIsDisguised(turkey, time) {
  return time < turkey.disguiseUntil;
}

export function turkeyIsInvulnerable(turkey, time) {
  return time < turkey.invulnerableUntil || time < turkey.burstUntil;
}

export function updateTurkey(turkey, input, dt, time) {
  let speed = TURKEY.runSpeed + (time < turkey.burstUntil ? 190 : 0);
  if (input.isHeld('ArrowLeft') || input.isHeld('KeyA')) speed = Math.min(speed, 130);
  if (input.isHeld('ArrowRight') || input.isHeld('KeyD')) speed = Math.max(speed, 320);
  turkey.x += speed * dt;
  turkey.distanceMetres = turkey.x / 50;
  turkey.runCycle += dt * (turkey.onGround ? 11 : 4);

  turkey.ducking = turkey.onGround && (input.isHeld('ArrowDown') || input.isHeld('KeyS'));

  if ((input.wasPressed('Space') || input.wasPressed('ArrowUp') || input.wasPressed('KeyW')) && turkey.onGround && !turkey.ducking) {
    turkey.vy = -TURKEY.jumpSpeed;
    turkey.onGround = false;
  }
  if (!turkey.onGround) {
    turkey.vy += TURKEY.gravity * dt;
    if (input.jumpHeld && turkey.vy > TURKEY.glideFall) turkey.vy = TURKEY.glideFall;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - TURKEY.height) {
      turkey.y = GROUND_Y - TURKEY.height;
      turkey.vy = 0;
      turkey.onGround = true;
    }
  }
}

export function hurtTurkey(turkey, time, knock) {
  if (turkeyIsInvulnerable(turkey, time)) return false;
  turkey.hearts -= 1;
  turkey.invulnerableUntil = time + 2;
  if (knock) turkey.x += 260;
  return true;
}

export function drawTurkey(ctx, turkey, time) {
  const hidden = turkeyIsHidden(turkey, time);
  if (hidden) return; // tucked inside the haystack; the haystack draws him
  const blink = turkeyIsInvulnerable(turkey, time) && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.45;
  const x = turkey.x;
  const y = turkey.y;
  const w = TURKEY.width;
  const h = TURKEY.height;
  const bob = turkey.onGround ? Math.sin(turkey.runCycle) * 3 : 0;
  const duck = turkey.ducking ? 14 : 0;

  ctx.save();
  ctx.translate(x, y + bob);

  // Fanned tail feathers.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(w * 0.28, h * 0.42);
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(-16, -14, 7, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a3d';
    ctx.beginPath();
    ctx.ellipse(-16, -26, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.62 - duck, w * 0.42, h * 0.34 - duck * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a06838';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.68 - duck, w * 0.3, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping while gliding.
  const flap = turkey.onGround ? Math.sin(turkey.runCycle) * 4 : -14;
  ctx.fillStyle = '#54331a';
  ctx.beginPath();
  ctx.ellipse(w * 0.42, h * 0.58 - duck + flap * 0.4, 16, 10, -0.4 + flap * 0.02, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(w * 0.68, h * 0.08 - duck * 0.5, 12, h * 0.3);
  ctx.fillStyle = '#c98a3d';
  ctx.beginPath();
  ctx.arc(w * 0.76, h * 0.14 - duck * 0.5, 13, 0, Math.PI * 2);
  ctx.fill();
  // Beak, wattle, eye.
  ctx.fillStyle = '#e07820';
  ctx.beginPath();
  ctx.moveTo(w * 0.86, h * 0.12 - duck * 0.5);
  ctx.lineTo(w * 1.08, h * 0.17 - duck * 0.5);
  ctx.lineTo(w * 0.86, h * 0.22 - duck * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(w * 0.82, h * 0.26 - duck * 0.5, 5, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(w * 0.79, h * 0.11 - duck * 0.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Legs, running.
  ctx.strokeStyle = '#e07820';
  ctx.lineWidth = 4;
  const legSwing = turkey.onGround ? Math.sin(turkey.runCycle) * 10 : 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.92 - duck);
  ctx.lineTo(w * 0.42 + legSwing, h + 4);
  ctx.moveTo(w * 0.58, h * 0.92 - duck);
  ctx.lineTo(w * 0.58 - legSwing, h + 4);
  ctx.stroke();
  // Pumpkin shell disguise: a big orange dome over the body.
  if (turkeyIsDisguised(turkey, time)) {
    ctx.fillStyle = '#e07820';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.55 - duck, 34, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b85c10';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(w * 0.5 + i * 14, h * 0.55 - duck, 30, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d8a2a';
    ctx.fillRect(w * 0.46, h * 0.55 - duck - 44, 6, 12);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
