// Text that "decodes" into place: each letter flickers through random glyphs
// before it settles, left to right (the igloo.inc-style type reveal).

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>';

/**
 * Animate `el` from scrambled glyphs to `text`. Returns a cancel function.
 * @param {HTMLElement} el
 * @param {string} text
 * @param {number} [seconds] total reveal time
 */
export function scrambleIn(el, text, seconds = 1.2) {
  const start = performance.now();
  let raf = 0;
  const chars = [...text];
  const tick = () => {
    const t = (performance.now() - start) / 1000 / seconds;
    let out = '';
    chars.forEach((ch, i) => {
      const settle = (i / Math.max(1, chars.length)) * 0.7 + 0.3;
      if (ch === ' ' || t >= settle) out += ch;
      else if (t >= settle - 0.45) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      else out += ' ';
    });
    el.textContent = out;
    if (t < 1) raf = requestAnimationFrame(tick);
    else el.textContent = text;
  };
  tick();
  return () => {
    cancelAnimationFrame(raf);
    el.textContent = text;
  };
}
