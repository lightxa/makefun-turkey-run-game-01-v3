// game/src/zones.js — the five fairground zones of Maple Hollow Farm, each
// with its own sky, ground and horizon. Two layers: drawSkyScreen paints the
// sky in screen space (it never scrolls), drawWorldBackdrop paints the ground
// and the scenery in world space inside the camera window, so the farm
// scrolls past as Pip runs. Scenery repeats on a fixed spacing per zone.
import { GROUND_Y, ZONE_LIST, FINISH_METRES } from './config.js';

const VIEW_W = 1280;

function drawSun(ctx, zone, w) {
  ctx.fillStyle = zone.sun;
  ctx.beginPath();
  ctx.arc(w - 180, 96, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(w - 180, 96, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = zone.sun;
  ctx.beginPath();
  ctx.arc(w - 180, 96, 52, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, time, w) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 12) % (w + 240)) - 120;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The sky, in screen space: a gradient, the sun and drifting clouds.
export function drawSkyScreen(ctx, zone, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, zone.skyTop);
  sky.addColorStop(1, zone.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  if (zone.id !== 'kitchen') {
    drawSun(ctx, zone, VIEW_W);
    drawClouds(ctx, time, VIEW_W);
  }
}

function windowed(cameraX, step, offset, fn) {
  const left = cameraX - 80;
  const right = cameraX + VIEW_W + 80;
  const first = Math.floor((left - offset) / step) * step + offset;
  for (let x = first; x < right; x += step) fn(x);
}

function drawScarecrow(ctx, sx, time) {
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sx, GROUND_Y - 110);
  ctx.lineTo(sx, GROUND_Y);
  ctx.moveTo(sx - 40, GROUND_Y - 84);
  ctx.lineTo(sx + 40, GROUND_Y - 84);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(sx, GROUND_Y - 122, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y - 140, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPumpkin(ctx, px, time) {
  ctx.fillStyle = '#e07820';
  ctx.beginPath();
  ctx.arc(px, GROUND_Y - 16, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85c10';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, GROUND_Y - 16, 12, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBarn(ctx, bx) {
  ctx.fillStyle = '#a83226';
  ctx.fillRect(bx, GROUND_Y - 190, 220, 190);
  ctx.fillStyle = '#7d241a';
  ctx.beginPath();
  ctx.moveTo(bx - 20, GROUND_Y - 190);
  ctx.lineTo(bx + 110, GROUND_Y - 250);
  ctx.lineTo(bx + 240, GROUND_Y - 190);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(bx + 90, GROUND_Y - 120, 40, 120);
}

function drawAppleTree(ctx, tx) {
  ctx.fillStyle = '#5d4a2a';
  ctx.fillRect(tx, GROUND_Y - 120, 16, 120);
  ctx.fillStyle = '#5d8a2a';
  ctx.beginPath();
  ctx.arc(tx + 8, GROUND_Y - 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(tx - 30 + (i % 3) * 30, GROUND_Y - 170 + Math.floor(i / 3) * 28, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWillow(ctx, tx, time) {
  ctx.fillStyle = '#3a6b2f';
  ctx.fillRect(tx, GROUND_Y - 150, 18, 150);
  ctx.beginPath();
  ctx.arc(tx + 9, GROUND_Y - 170, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a6b2f';
  ctx.lineWidth = 4;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(tx + 9 + i * 22, GROUND_Y - 190);
    ctx.quadraticCurveTo(tx + 9 + i * 30, GROUND_Y - 110, tx + 9 + i * 26, GROUND_Y - 60);
    ctx.stroke();
  }
}

function drawFreedomGate(ctx, gx) {
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(gx - 65, GROUND_Y - 150, 12, 150);
  ctx.fillRect(gx + 53, GROUND_Y - 150, 12, 150);
  ctx.fillRect(gx - 65, GROUND_Y - 150, 130, 10);
  ctx.fillStyle = '#2f6fb2';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', gx, GROUND_Y - 164);
  ctx.textAlign = 'left';
}

function drawKitchenWindow(ctx, wx) {
  ctx.fillStyle = '#7ec8f2';
  ctx.fillRect(wx, 90, 180, 150);
  ctx.fillStyle = '#8a6b34';
  ctx.fillRect(wx, 90, 180, 10);
  ctx.fillRect(wx + 84, 90, 12, 150);
  ctx.fillRect(wx, 160, 180, 10);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(wx + 50, 130, 26, 0, Math.PI * 2);
  ctx.fill();
}

function drawKitchenTable(ctx, tx) {
  ctx.fillStyle = '#8a6b34';
  ctx.fillRect(tx, GROUND_Y - 130, 340, 16);
  ctx.fillRect(tx + 20, GROUND_Y - 114, 14, 114);
  ctx.fillRect(tx + 306, GROUND_Y - 114, 14, 114);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(tx + 170, GROUND_Y - 148, 60, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(tx + 170, GROUND_Y - 160, 44, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The ground and the scenery, in world space inside the camera window.
export function drawWorldBackdrop(ctx, zone, time, cameraX) {
  const left = cameraX - 80;
  const width = VIEW_W + 160;
  ctx.fillStyle = zone.ground;
  ctx.fillRect(left, GROUND_Y, width, 720 - GROUND_Y);
  ctx.fillStyle = zone.groundDark;
  ctx.fillRect(left, GROUND_Y, width, 10);

  if (zone.id === 'patch') {
    ctx.fillStyle = '#8a6b34';
    windowed(cameraX, 90, 40, (x) => ctx.fillRect(x, GROUND_Y - 46, 8, 46));
    ctx.fillRect(left, GROUND_Y - 40, width, 6);
    ctx.fillRect(left, GROUND_Y - 22, width, 6);
    windowed(cameraX, 240, 180, (x) => drawPumpkin(ctx, x, time));
    windowed(cameraX, 1200, 800, (x) => drawScarecrow(ctx, x, time));
  } else if (zone.id === 'maze') {
    ctx.fillStyle = zone.accent;
    windowed(cameraX, 34, 0, (x) => {
      const sway = Math.sin(time * 1.2 + x * 0.05) * 5;
      ctx.fillRect(x + sway, GROUND_Y - 150, 7, 150);
      ctx.beginPath();
      ctx.ellipse(x + 14 + sway, GROUND_Y - 150, 16, 9, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + 22 + sway, GROUND_Y - 128, 14, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#f2c14e';
    windowed(cameraX, 170, 60, (x) => {
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y - 96, 10, 18, 0.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (zone.id === 'mill') {
    windowed(cameraX, 1500, 200, (x) => drawBarn(ctx, x));
    windowed(cameraX, 420, 300, (x) => drawAppleTree(ctx, x));
    ctx.fillStyle = '#8a6b34';
    windowed(cameraX, 300, 100, (x) => {
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y - 24, 26, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (zone.id === 'kitchen') {
    ctx.fillStyle = 'rgba(255,123,28,0.18)';
    ctx.fillRect(left, GROUND_Y - 60, width, 60);
    windowed(cameraX, 1280, 90, (x) => drawKitchenWindow(ctx, x));
    windowed(cameraX, 1280, 700, (x) => drawKitchenTable(ctx, x));
  } else if (zone.id === 'river') {
    windowed(cameraX, 420, 160, (x) => drawWillow(ctx, x, time));
    const gateX = FINISH_METRES * 50;
    if (gateX > left && gateX < left + width) drawFreedomGate(ctx, gateX);
  }

  // Grass tufts drifting past on the ground, all zones but the kitchen.
  if (zone.id !== 'kitchen') {
    ctx.fillStyle = zone.accent;
    windowed(cameraX, 173, 0, (x) => {
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y + 34, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

export { ZONE_LIST };
