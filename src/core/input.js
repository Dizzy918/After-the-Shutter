// Keyboard + mouse input. Keys use KeyboardEvent.code (physical keys, layout-independent).
// Mouse look only counts while the pointer is locked to the canvas.
// Gamepad (GAME_DESIGN §14.5): mapped onto the same key codes and look deltas,
// so the rest of the game doesn't know the difference.

/** Standard-mapping button index → key code. */
const PAD_BUTTONS = { 0: 'KeyE', 2: 'KeyF', 1: 'KeyQ', 3: 'KeyG', 4: 'ShiftLeft', 5: 'ShiftLeft', 10: 'ShiftLeft', 9: 'Escape', 8: 'Escape' };
const DEAD = 0.3;
const LOOK_SPEED = 900; // "pixels" per second at full stick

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

  // ---- gamepad ----
  const padDown = new Set();
  let padActiveUntil = 0;
  const now = () => performance.now() / 1000;

  function padKey(code, on) {
    if (on && !padDown.has(code)) {
      padDown.add(code);
      if (!down.has(code)) pressed.add(code);
      for (const fn of listeners) fn(code, { code, gamepad: true });
    } else if (!on && padDown.has(code)) {
      padDown.delete(code);
    }
  }

  /** In menus (no pointer lock needed): D-pad moves between visible buttons, A clicks. */
  function menuNav(pad, prev) {
    const btns = [...document.querySelectorAll('#ui .btn')].filter((b) => b.offsetParent !== null);
    if (!btns.length) return;
    const i = btns.indexOf(/** @type {any} */ (document.activeElement));
    const edge = (n) => pad.buttons[n]?.pressed && !prev[n];
    if (edge(13) || edge(12)) {
      const next = i < 0 ? 0 : (i + (edge(13) ? 1 : btns.length - 1)) % btns.length;
      btns[next].focus();
    }
    if (edge(0) && i >= 0) btns[i].click();
  }

  let prevButtons = [];
  let anyBefore = false;
  /** Call once per frame, before the game update. */
  function pollGamepad(dt, inMenu) {
    const pads = navigator.getGamepads?.() ?? [];
    const pad = [...pads].find((p) => p && p.connected);
    if (!pad) return;
    const used = pad.buttons.some((b) => b.pressed) || pad.axes.some((a) => Math.abs(a) > DEAD);
    if (used) padActiveUntil = now() + 5;
    if (inMenu) menuNav(pad, prevButtons);
    const [lx = 0, ly = 0, rx = 0, ry = 0] = pad.axes;
    padKey('KeyW', ly < -DEAD);
    padKey('KeyS', ly > DEAD);
    padKey('KeyA', lx < -DEAD);
    padKey('KeyD', lx > DEAD);
    const look = (v) => (Math.abs(v) > 0.15 ? Math.sign(v) * (Math.abs(v) - 0.15) / 0.85 : 0);
    mouseDX += look(rx) * LOOK_SPEED * dt;
    mouseDY += look(ry) * LOOK_SPEED * dt;
    const want = new Set();
    pad.buttons.forEach((b, n) => {
      if (b.pressed && PAD_BUTTONS[n] && !(inMenu && n === 0)) want.add(PAD_BUTTONS[n]);
    });
    for (const code of new Set(Object.values(PAD_BUTTONS))) padKey(code, want.has(code));
    prevButtons = pad.buttons.map((b) => b.pressed);
  }

  return {
    /** @param {string} code */
    isDown: (code) => down.has(code) || padDown.has(code),
    /** True only on the frame the key went down. @param {string} code */
    wasPressed: (code) => pressed.has(code),
    pollGamepad,
    /** True on the frame any gamepad button goes down (e.g. to skip the cinematic). */
    padAnyPressed() {
      const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p && p.connected);
      const any = !!pad?.buttons.some((b) => b.pressed);
      const edge = any && !anyBefore;
      anyBefore = any;
      return edge;
    },
    /** A gamepad was used in the last few seconds (no mouse lock needed). */
    get usingGamepad() {
      return now() < padActiveUntil;
    },
    /** Mouse movement since the last call, in pixels. */
    consumeMouse() {
      const d = { dx: mouseDX, dy: mouseDY };
      mouseDX = 0;
      mouseDY = 0;
      return d;
    },
    get locked() {
      return document.pointerLockElement === canvas || now() < padActiveUntil;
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
