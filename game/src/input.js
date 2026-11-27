// game/src/input.js — keyboard and mouse input for Pip's Harvest Fair Dash.
// Space / ArrowUp / W jumps (hold to glide), ArrowDown / S ducks, 1-4 spend
// acorns on tools, Enter starts or restarts, M mutes, H dives for a haystack.
// Clicks on the HUD tool buttons are handled by main.js through hit testing.
export function createInput(canvas) {
  const input = {
    held: new Set(),
    pressed: new Set(),
    jumpHeld: false,
    click: null,
    anyKey() {
      return this.pressed.size > 0;
    },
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

  function onKeyDown(event) {
    const code = event.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) event.preventDefault();
    if (!event.repeat) input.pressed.add(code);
    input.held.add(code);
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') input.jumpHeld = true;
  }

  function onKeyUp(event) {
    input.held.delete(event.code);
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') input.jumpHeld = false;
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.click = { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  return input;
}
