// game/src/hazards.js — everything that can hurt Pip: pumpkins rolling in
// from the right, carving knives that telegraph with a shadow before they
// fall, the cider press that slams on a beat, oven flame jets in the kitchen,
// and the creek gaps of the final riverbank dash. All spawns are seeded, so
// the same seed builds the same fairground.
import { GROUND_Y } from './config.js';
import { makeRng, range } from './random.js';

export function createHazards(seed) {
  return {
    rng: makeRng(seed),
    pumpkins: [],
    knives: [],
    presses: [],
    ovens: [],
    creeks: [],
    haystacks: [],
    acorns: [],
    hearts: [],
    nextPumpkinAt: 0,
    nextKnifeAt: 0,
    spawnedUntilX: 0,
  };
}

function pumpkinAhead(hazards, x) {
  return hazards.pumpkins.some((p) => Math.abs(p.x - x) < 90);
}

export function spawnAhead(hazards, cameraRight, zone, metres) {
  // Lay down fixed features once, as the camera reaches them.
  while (hazards.spawnedUntilX < cameraRight + 600) {
    const x = hazards.spawnedUntilX + 420;
    hazards.spawnedUntilX = x;
    const m = x / 50;
    if (m > 60 && m < 1450 && hazards.rng() < 0.5) {
      hazards.haystacks.push({ x, y: GROUND_Y - 52, w: 84, h: 52 });
    }
    if (zone.pressCount > 0 && m > zone.startMetres + 40 && m < zone.startMetres + 380) {
      if (hazards.presses.length < zone.pressCount + 2 && hazards.rng() < 0.4) {
        hazards.presses.push({ x, y: GROUND_Y - 260, w: 96, h: 260, phase: hazards.rng() * 3.2, slamming: false });
      }
    }
    if (zone.ovenCount > 0 && m > zone.startMetres + 40 && m < zone.startMetres + 380) {
      if (hazards.ovens.length < zone.ovenCount + 2 && hazards.rng() < 0.4) {
        hazards.ovens.push({ x, y: GROUND_Y - 130, w: 120, h: 130, phase: hazards.rng() * 2.4, jet: 0 });
      }
    }
    if (zone.creekCount > 0 && m > zone.startMetres + 30) {
      if (hazards.creeks.length < zone.creekCount + 1 && hazards.rng() < 0.55) {
        hazards.creeks.push({ x, w: 110 + hazards.rng() * 50 });
      }
    }
    // Acorn pickups in little arcs, always reachable by a jump.
    if (hazards.rng() < 0.35) {
      const base = x + 60;
      for (let i = 0; i < 2; i += 1) {
        hazards.acorns.push({ x: base + i * 34, y: GROUND_Y - 46 - Math.sin((i / 2) * Math.PI) * 46, taken: false });
      }
    }
    // A rare heart on the path: a fair run lets a careful turkey recover.
    if (hazards.rng() < 0.09) {
      hazards.hearts.push({ x: x + 200, y: GROUND_Y - 40, taken: false });
    }
  }
}

export function updateHazards(hazards, dt, time, cameraRight, turkey, zone) {
  // Rolling pumpkins.
  if (zone.pumpkinEvery < 90 && time > hazards.nextPumpkinAt) {
    hazards.nextPumpkinAt = time + zone.pumpkinEvery * range(hazards.rng, 0.8, 1.3);
    if (!pumpkinAhead(hazards, cameraRight)) {
      hazards.pumpkins.push({ x: cameraRight + 80, y: GROUND_Y - 34, r: 34, speed: 210 + zone.farmerSpeed * 0.4, rot: 0 });
    }
  }
  for (const p of hazards.pumpkins) {
    p.x -= p.speed * dt;
    p.rot += dt * 4;
  }
  hazards.pumpkins = hazards.pumpkins.filter((p) => p.x > turkey.x - 500);

  // Falling carving knives with a shadow telegraph.
  if (zone.knifeEvery < 90 && time > hazards.nextKnifeAt) {
    hazards.nextKnifeAt = time + zone.knifeEvery * range(hazards.rng, 0.85, 1.25);
    hazards.knives.push({ x: turkey.x + range(hazards.rng, 120, 420), y: -40, vy: 0, state: 'telegraph', timer: 0.8 });
  }
  for (const k of hazards.knives) {
    if (k.state === 'telegraph') {
      k.timer -= dt;
      if (k.timer <= 0) k.state = 'falling';
    } else if (k.state === 'falling') {
      k.vy += 2600 * dt;
      k.y += k.vy * dt;
      if (k.y > GROUND_Y - 10) k.state = 'stuck';
    }
  }
  hazards.knives = hazards.knives.filter((k) => k.state !== 'stuck' || k.y < GROUND_Y + 400);

  // Cider press: slams on a 3.2 s beat, dangerous only while down.
  for (const pr of hazards.presses) {
    const cycle = (time + pr.phase) % 3.2;
    pr.slamming = cycle > 2.2 && cycle < 2.8;
  }
  // Oven flame jets: erupt on a 2.4 s beat, dangerous while up.
  for (const ov of hazards.ovens) {
    const cycle = (time + ov.phase) % 2.4;
    ov.jet = cycle > 0.4 && cycle < 1.2 ? 1 : 0;
  }
}

export function hazardHit(hazards, turkey, time) {
  // Returns 'pumpkin' | 'knife' | 'press' | 'oven' | 'creek' | null.
  if (turkey.y + 64 >= GROUND_Y - 2) {
    for (const p of hazards.pumpkins) {
      const dx = turkey.x + 28 - p.x;
      const dy = turkey.y + 40 - (GROUND_Y - 34);
      if (Math.abs(dx) < p.r + 18 && Math.abs(dy) < p.r + 20) return 'pumpkin';
    }
  }
  for (const k of hazards.knives) {
    if (k.state === 'falling' && k.y + 70 > turkey.y && k.y < turkey.y + 64 && Math.abs(k.x - (turkey.x + 28)) < 26) return 'knife';
  }
  for (const pr of hazards.presses) {
    // Head overlap hurts in any state; the head hangs high when up (a jump
    // clears under it) and slams to the floor on the beat.
    const drop = pr.slamming ? 200 : 0;
    const headTop = pr.y + 20 + drop;
    const headBottom = headTop + 40;
    if (turkey.x + 50 > pr.x + 8 && turkey.x + 6 < pr.x + pr.w - 8 && turkey.y + 64 > headTop && turkey.y < headBottom) return 'press';
  }
  for (const ov of hazards.ovens) {
    // The flame jet shoots along the floor toward the approaching turkey:
    // jump over it before reaching the oven.
    if (ov.jet && turkey.x + 50 > ov.x - 150 && turkey.x + 6 < ov.x + 10 && turkey.y + 64 > GROUND_Y - 52) return 'oven';
  }
  for (const c of hazards.creeks) {
    if (turkey.onGround && turkey.x + 50 > c.x && turkey.x + 6 < c.x + c.w) return 'creek';
  }
  return null;
}

export function drawHazards(ctx, hazards, cameraX, time) {
  const left = cameraX - 100;
  const right = cameraX + 1400;
  // Creek gaps cut the ground.
  ctx.fillStyle = '#2f6fb2';
  for (const c of hazards.creeks) {
    if (c.x + c.w < left || c.x > right) continue;
    ctx.fillRect(c.x, GROUND_Y, c.w, 120);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(c.x + 10, GROUND_Y + 12, c.w - 20, 4);
    ctx.fillStyle = '#2f6fb2';
  }
  // Haystacks (hiding spots).
  for (const s of hazards.haystacks) {
    if (s.x + s.w < left || s.x > right) continue;
    ctx.fillStyle = '#d8a83c';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + s.h);
    ctx.quadraticCurveTo(s.x + s.w / 2, s.y - 30, s.x + s.w, s.y + s.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b8892a';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s.x + (s.w * i) / 4, s.y + s.h - 6);
      ctx.quadraticCurveTo(s.x + (s.w * i) / 4 + 8, s.y + 10, s.x + (s.w * i) / 4 + 4, s.y + s.h - 6);
      ctx.stroke();
    }
  }
  // Cider presses: tall wooden frames, the head hanging high when up.
  for (const pr of hazards.presses) {
    if (pr.x + pr.w < left || pr.x > right) continue;
    ctx.fillStyle = '#7d5430';
    ctx.fillRect(pr.x, pr.y, 10, pr.h);
    ctx.fillRect(pr.x + pr.w - 10, pr.y, 10, pr.h);
    ctx.fillStyle = '#a83226';
    ctx.fillRect(pr.x, pr.y, pr.w, 26);
    const drop = pr.slamming ? 200 : 0;
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(pr.x + 8, pr.y + 20 + drop, pr.w - 16, 40);
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(pr.x + pr.w / 2, pr.y + 40 + drop, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ovens with flame jets.
  for (const ov of hazards.ovens) {
    if (ov.x + ov.w < left || ov.x > right) continue;
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(ov.x, ov.y, ov.w, ov.h);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(ov.x + 14, ov.y + 30, ov.w - 28, 56);
    ctx.fillStyle = '#c94f1e';
    ctx.fillRect(ov.x + 14, ov.y + 30, ov.w - 28, 8);
    ctx.fillStyle = '#f2f2f2';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(ov.x + 22 + i * 30, ov.y + 96, 18, 5);
    if (ov.jet) {
      const flick = Math.sin(time * 30) * 6;
      ctx.fillStyle = '#ff7b1c';
      ctx.beginPath();
      ctx.moveTo(ov.x + 10, GROUND_Y - 8);
      ctx.quadraticCurveTo(ov.x - 80, GROUND_Y - 52 + flick, ov.x - 150, GROUND_Y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(ov.x + 10, GROUND_Y - 8);
      ctx.quadraticCurveTo(ov.x - 60, GROUND_Y - 30 - flick, ov.x - 110, GROUND_Y - 8);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Rolling pumpkins.
  for (const p of hazards.pumpkins) {
    if (p.x + 60 < left || p.x - 60 > right) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = '#e07820';
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 0.45, p.r * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5d8a2a';
    ctx.fillRect(-4, -p.r - 8, 8, 12);
    ctx.restore();
  }
  // Knives: shadow telegraph, then the falling blade.
  for (const k of hazards.knives) {
    if (k.x < left || k.x > right) continue;
    if (k.state === 'telegraph') {
      const pulse = 0.4 + 0.3 * Math.sin(time * 18);
      ctx.fillStyle = `rgba(192,57,43,${pulse})`;
      ctx.beginPath();
      ctx.ellipse(k.x, GROUND_Y + 4, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', k.x, GROUND_Y - 12);
    } else {
      ctx.fillStyle = '#d7dee8';
      ctx.beginPath();
      ctx.moveTo(k.x, k.y);
      ctx.lineTo(k.x + 16, k.y + 26);
      ctx.lineTo(k.x + 10, k.y + 62);
      ctx.lineTo(k.x - 2, k.y + 70);
      ctx.lineTo(k.x - 8, k.y + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(k.x - 9, k.y - 16, 18, 18);
    }
  }
  // Hearts: a second chance on the path.
  for (const h of hazards.hearts) {
    if (h.taken || h.x < left || h.x > right) continue;
    ctx.fillStyle = '#e0483e';
    ctx.beginPath();
    ctx.arc(h.x - 6, h.y - 4, 9, 0, Math.PI * 2);
    ctx.arc(h.x + 6, h.y - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(h.x - 14, h.y);
    ctx.lineTo(h.x + 14, h.y);
    ctx.lineTo(h.x, h.y + 16);
    ctx.closePath();
    ctx.fill();
  }
  // Acorns.
  for (const a of hazards.acorns) {
    if (a.taken || a.x < left || a.x > right) continue;
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(a.x, a.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a3d';
    ctx.beginPath();
    ctx.arc(a.x, a.y - 4, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#5d8a2a';
    ctx.fillRect(a.x - 1, a.y - 16, 3, 7);
  }
}
