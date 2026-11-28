// Screen effects. Phase 2: the white travel/shutter flash as a DOM overlay,
// driven by the state machine (opacity set every frame, so it never gets stuck).
// Phase 6 adds the post-processing pass (grade, vignette, grain, radial tear).

/** @param {HTMLElement} ui */
export function createFlash(ui) {
  const el = document.createElement('div');
  el.className = 'flash';
  ui.appendChild(el);
  let current = -1;
  let currentColour = '';
  return {
    /**
     * @param {number} alpha 0..1
     * @param {string} [colour] white for travel/shutter, black for the arrest fade
     */
    set(alpha, colour = '#fffdf6') {
      const a = Math.max(0, Math.min(1, alpha));
      if (colour !== currentColour) {
        currentColour = colour;
        el.style.background = colour;
      }
      if (Math.abs(a - current) < 0.002) return;
      current = a;
      el.style.opacity = a.toFixed(3);
      el.style.display = a > 0 ? 'block' : 'none';
    },
  };
}
