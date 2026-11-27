// game/src/farmer.js — Farmer Bramwell: a learnable patrol with a vision cone,
// a suspicious look, a full chase, a peck at scattered acorns, and a slow walk
// past a turkey he believes is a pumpkin. His patrol waypoints are fixed per
// zone, so a player who watches him learns exactly where he turns.
import { FARMER, GROUND_Y } from './config.js';
import { clamp } from './random.js';

export function createFarmer(startX) {
  return {
    x: startX,
    y: GROUND_Y - FARMER.height,
    dir: -1,
    state: 'patrol',
    patrolMin: startX - 260,
    patrolMax: startX + 260,
    patrolTarget: startX - 260,
    lastSeen: null,
    searchUntil: 0,
    calmUntil: 0,
    distractUntil: 0,
    distractX: 0,
    alert: 0,
    walkCycle: 0,
  };
}

export function farmerSeesTurkey(farmer, turkey, turkeyHidden, turkeyDisguised) {
  if (turkeyHidden || turkeyDisguised) return false;
  const dx = turkey.x + 28 - (farmer.x + FARMER.width / 2);
  const dy = turkey.y + 30 - (farmer.y + 40);
  if (dx * farmer.dir < 0) return false;
  const dist = Math.hypot(dx, dy);
  if (dist > FARMER.visionRange) return false;
  const angle = Math.atan2(dy, dx);
  const facing = farmer.dir > 0 ? 0 : Math.PI;
  let diff = angle - facing;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < FARMER.visionHalfAngle;
}

export function updateFarmer(farmer, turkey, dt, time, zone, turkeyHidden, turkeyDisguised) {
  const seen = farmerSeesTurkey(farmer, turkey, turkeyHidden, turkeyDisguised);
  if (seen && time < farmer.calmUntil) {
    // Just caught Pip: give him a few seconds to get away.
  } else if (seen) {
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    if (farmer.state !== 'chase') {
      farmer.state = 'chase';
      farmer.alert = 1;
    }
  }
  farmer.walkCycle += dt * 8;

  if (time < farmer.distractUntil) {
    farmer.state = 'distracted';
    const dx = farmer.distractX - farmer.x;
    farmer.dir = dx >= 0 ? 1 : -1;
    farmer.x += clamp(dx, -FARMER.patrolSpeed * dt, FARMER.patrolSpeed * dt);
    return;
  }

  if (farmer.state === 'chase') {
    if (!seen && farmer.lastSeen) {
      const dx = farmer.lastSeen.x - farmer.x;
      if (Math.abs(dx) < 24) {
        farmer.state = 'search';
        farmer.searchUntil = time + 2.2;
      } else {
        farmer.dir = dx >= 0 ? 1 : -1;
        farmer.x += farmer.dir * FARMER.chaseSpeed * dt;
      }
    } else if (seen) {
      const dx = turkey.x - farmer.x;
      farmer.dir = dx >= 0 ? 1 : -1;
      farmer.x += farmer.dir * FARMER.chaseSpeed * dt;
    } else {
      farmer.state = 'patrol';
    }
    return;
  }

  if (farmer.state === 'search') {
    if (time > farmer.searchUntil) {
      farmer.state = 'patrol';
      farmer.patrolTarget = farmer.x < (farmer.patrolMin + farmer.patrolMax) / 2 ? farmer.patrolMax : farmer.patrolMin;
    }
    return;
  }

  // Patrol: walk to the waypoint, turn, walk back. Learnable by watching.
  const target = farmer.patrolTarget;
  const step = Math.sign(target - farmer.x) * zone.farmerSpeed * dt;
  farmer.dir = target >= farmer.x ? 1 : -1;
  farmer.x += step;
  if (Math.abs(target - farmer.x) < 8) {
    farmer.patrolTarget = target === farmer.patrolMin ? farmer.patrolMax : farmer.patrolMin;
  }
}

export function drawFarmer(ctx, farmer, time) {
  const x = farmer.x;
  const y = farmer.y;
  const w = FARMER.width;
  const h = FARMER.height;
  const flip = farmer.dir < 0;
  ctx.save();
  ctx.translate(x + w / 2, y);
  if (flip) ctx.scale(-1, 1);
  ctx.translate(-w / 2, 0);
  const step = Math.sin(farmer.walkCycle) * 5;

  // Vision cone, drawn behind him so the player reads the danger. The
  // title screen's farmer stands without one.
  if (farmer.state !== 'title') {
    ctx.save();
    ctx.translate(w / 2, 42);
    ctx.rotate(farmer.state === 'chase' ? 0 : 0);
    const cone = ctx.createLinearGradient(0, 0, FARMER.visionRange, 0);
    cone.addColorStop(0, farmer.state === 'chase' ? 'rgba(220,40,30,0.30)' : 'rgba(255,220,90,0.20)');
    cone.addColorStop(1, 'rgba(255,220,90,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, FARMER.visionRange, -FARMER.visionHalfAngle, FARMER.visionHalfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Legs and boots.
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.4, h * 0.72);
  ctx.lineTo(w * 0.4 + step, h);
  ctx.moveTo(w * 0.6, h * 0.72);
  ctx.lineTo(w * 0.6 - step, h);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#2f5d8a';
  ctx.fillRect(w * 0.3, h * 0.42, w * 0.4, h * 0.34);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(w * 0.3, h * 0.42, w * 0.4, 10);
  // Shirt and arms.
  ctx.fillStyle = '#d8cdb4';
  ctx.fillRect(w * 0.28, h * 0.3, w * 0.44, h * 0.2);
  ctx.fillRect(w * 0.2, h * 0.32, 10, h * 0.3);
  ctx.fillRect(w * 0.7, h * 0.32, 10, h * 0.3);
  // Head, hat and moustache.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6b34';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.1, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.32, h * 0.02, w * 0.36, 12);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(w * 0.42, h * 0.22, 16, 5);
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(w * 0.56, h * 0.18, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Alert mark.
  if (farmer.state === 'chase') {
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', w * 0.5, -8);
  } else if (farmer.state === 'search') {
    ctx.fillStyle = '#e07820';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', w * 0.5, -8);
  }
  ctx.restore();
}
