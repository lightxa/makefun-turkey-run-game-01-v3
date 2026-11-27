// game/src/tools.js — Pip's acorn tools. Every tool costs acorns, and acorns
// are earned by running and collecting, so every use is a real choice: spend
// now to escape, or save for the kitchen where the knives fall faster.
import { TOOLS } from './config.js';

export function tryUseTool(toolId, turkey, farmer, hazards, time) {
  const tool = TOOLS[toolId];
  if (!tool) return { ok: false, reason: 'no such tool' };
  if (turkey.acorns < tool.cost) return { ok: false, reason: 'not enough acorns' };

  if (toolId === 'scatter') {
    turkey.acorns -= tool.cost;
    farmer.distractUntil = time + 3;
    farmer.distractX = turkey.x + 260;
    farmer.state = 'distracted';
    return { ok: true, reason: 'scattered' };
  }
  if (toolId === 'burst') {
    if (time < turkey.burstUntil) return { ok: false, reason: 'already bursting' };
    turkey.acorns -= tool.cost;
    turkey.burstUntil = time + 1.2;
    turkey.invulnerableUntil = Math.max(turkey.invulnerableUntil, time + 1.2);
    return { ok: true, reason: 'burst' };
  }
  if (toolId === 'shell') {
    if (time < turkey.disguiseUntil) return { ok: false, reason: 'already disguised' };
    turkey.acorns -= tool.cost;
    turkey.disguiseUntil = time + 6;
    if (farmer.state === 'chase') farmer.state = 'search';
    return { ok: true, reason: 'disguised' };
  }
  if (toolId === 'haystack') {
    const stack = hazards.haystacks.find((s) => Math.abs(s.x + s.w / 2 - (turkey.x + 28)) < 130);
    if (!stack) return { ok: false, reason: 'no haystack nearby' };
    turkey.acorns -= tool.cost;
    turkey.hiddenUntil = time + 4;
    turkey.x = stack.x + stack.w / 2 - 28;
    if (farmer.state === 'chase') farmer.state = 'search';
    return { ok: true, reason: 'hidden' };
  }
  return { ok: false, reason: 'unknown tool' };
}

export function toolButtonRects() {
  // HUD tool buttons, left to right under the top bar.
  return Object.entries(TOOLS).map(([id, tool], i) => ({
    id,
    tool,
    x: 16 + i * 200,
    y: 64,
    w: 192,
    h: 40,
  }));
}
