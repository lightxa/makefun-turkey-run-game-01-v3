// game/src/hud.js — the HUD (hearts, acorns, score, distance progress with
// zone markers, tool buttons with costs) and the title, caught and escaped
// screens. Everything is drawn on the canvas so the screenshots show it.
import { CANVAS, FINISH_METRES, TOOLS, ZONE_LIST } from './config.js';
import { toolButtonRects } from './tools.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';

export function drawHud(ctx, turkey, zone, time, muted) {
  const w = CANVAS.width;
  // Top bar.
  ctx.fillStyle = 'rgba(30,20,10,0.72)';
  ctx.fillRect(0, 0, w, 56);
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < turkey.hearts ? '#e0483e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    const hx = 28 + i * 34;
    ctx.arc(hx, 24, 11, 0, Math.PI * 2);
    ctx.arc(hx + 16, 24, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 9, 30);
    ctx.lineTo(hx + 25, 30);
    ctx.lineTo(hx + 8, 48);
    ctx.closePath();
    ctx.fill();
  }
  // Acorns.
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🌰 ${turkey.acorns}`, 130, 36);
  // Score and distance.
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`SCORE ${turkey.score}`, 250, 36);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.floor(turkey.distanceMetres)} m / ${FINISH_METRES} m`, w - 16, 36);
  ctx.textAlign = 'left';
  // Progress bar with zone markers.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(16, 116, 320, 8);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(16, 116, 320 * Math.min(1, turkey.distanceMetres / FINISH_METRES), 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  for (const z of ZONE_LIST) {
    const zx = 16 + 320 * (z.startMetres / FINISH_METRES);
    ctx.fillRect(zx, 112, 2, 16);
  }
  ctx.fillText(zone.name, 16, 142);
  // Tool buttons.
  for (const btn of toolButtonRects()) {
    const afford = turkey.acorns >= btn.tool.cost;
    ctx.fillStyle = afford ? 'rgba(242,193,78,0.92)' : 'rgba(120,110,100,0.85)';
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.fillStyle = '#241a10';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`[${btn.tool.key}] ${btn.tool.name}`, btn.x + 8, btn.y + 17);
    ctx.font = '12px sans-serif';
    ctx.fillText(`${btn.tool.cost} acorns — ${btn.tool.desc}`, btn.x + 8, btn.y + 33);
  }
  // Zone tagline, fading after a few seconds of entering a zone.
  if (time < 6) {
    ctx.fillStyle = 'rgba(30,20,10,0.75)';
    const tw = ctx.measureText(zone.tagline).width + 32;
    ctx.fillRect((w - tw) / 2, 160, tw, 36);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'italic 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(zone.tagline, w / 2, 184);
    ctx.textAlign = 'left';
  }
}

export function drawTitle(ctx, best) {
  const w = CANVAS.width;
  const h = CANVAS.height;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#7ec8f2');
  sky.addColorStop(1, '#fde9b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(110, 96, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a3d';
  ctx.fillRect(0, 600, w, 120);
  ctx.fillStyle = '#a96f2c';
  ctx.fillRect(0, 600, w, 10);
  // Big Pip on the left and Farmer Bramwell on the right, drawn with the
  // same art as the game itself, scaled up.
  ctx.save();
  ctx.translate(210, 470);
  ctx.scale(2.3, 2.3);
  drawTurkey(ctx, {
    x: 0, y: 0, onGround: true, ducking: false, runCycle: 0.6,
    disguiseUntil: 0, hiddenUntil: 0, invulnerableUntil: 0, burstUntil: 0,
  }, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(1010, 470);
  ctx.scale(1.5, 1.5);
  drawFarmer(ctx, {
    x: 0, y: 0, dir: -1, state: 'title', walkCycle: 0.3,
  }, 0);
  ctx.restore();
  // Title text.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#241a10';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText("PIP'S HARVEST FAIR DASH", w / 2, 150);
  ctx.fillStyle = '#a83226';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Outrun the farmer. Dodge the knife. Beat the oven.', w / 2, 196);
  ctx.fillStyle = '#241a10';
  ctx.font = '20px sans-serif';
  ctx.fillText('Pip the turkey has to cross Maple Hollow Farm before Thanksgiving dinner.', w / 2, 250);
  ctx.fillText('Five zones: Pumpkin Patch, Corn Maze, Cider Mill, Farmhouse Kitchen, Riverbank.', w / 2, 280);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#a83226';
  ctx.fillText('PRESS ENTER OR CLICK TO START', w / 2, 350);
  ctx.fillStyle = '#241a10';
  ctx.font = '18px sans-serif';
  ctx.fillText('SPACE jump (hold to glide)  •  DOWN duck  •  1-4 acorn tools  •  H hide in hay  •  M mute', w / 2, 400);
  ctx.fillText('Tools cost acorns: Scatter 3, Feather Burst 2, Pumpkin Shell 5, Haystack Dive 1.', w / 2, 428);
  if (best > 0) {
    ctx.fillStyle = '#a83226';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Best score: ${best}`, w / 2, 468);
  }
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, escaped, turkey, best) {
  const w = CANVAS.width;
  const h = CANVAS.height;
  ctx.fillStyle = escaped ? 'rgba(20,60,30,0.82)' : 'rgba(60,15,10,0.82)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', w / 2, 220);
  ctx.font = '26px sans-serif';
  ctx.fillText(
    escaped
      ? 'Pip slipped through the freedom gate — no Thanksgiving dinner this year!'
      : 'Farmer Bramwell got you. Dinner is served... better luck next run.',
    w / 2,
    280,
  );
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Score ${turkey.score}   •   Distance ${Math.floor(turkey.distanceMetres)} m`, w / 2, 350);
  ctx.font = '20px sans-serif';
  ctx.fillText(`Best score: ${best}`, w / 2, 390);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', w / 2, 460);
  ctx.textAlign = 'left';
}

export { TOOLS };
