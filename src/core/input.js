// Keyboard + mouse input. Keys use KeyboardEvent.code (physical keys, layout-independent).
// Mouse look only counts while the pointer is locked to the canvas.

/**
 * @param {HTMLCanvasElement} canvas
 */
export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let mouseDX = 0;
  let mouseDY = 0;
  const listeners = new Set();

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    down.add(e.code);
    pressed.add(e.code);
    for (const fn of listeners) fn(e.code, e);
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());

  canvas.addEventListener('click', () => {
    if (document.pointerLockElement !== canvas) {
      const p = canvas.requestPointerLock?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvas) return;
    mouseDX += e.movementX;
    mouseDY += e.movementY;
  });

  return {
    /** @param {string} code */
    isDown: (code) => down.has(code),
    /** True only on the frame the key went down. @param {string} code */
    wasPressed: (code) => pressed.has(code),
    /** Mouse movement since the last call, in pixels. */
    consumeMouse() {
      const d = { dx: mouseDX, dy: mouseDY };
      mouseDX = 0;
      mouseDY = 0;
      return d;
    },
    get locked() {
      return document.pointerLockElement === canvas;
    },
    /** Subscribe to raw key-down events (for debug/menus). Returns an unsubscribe function. */
    onKey(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /** Call once at the end of every frame. */
    endFrame() {
      pressed.clear();
    },
  };
}
