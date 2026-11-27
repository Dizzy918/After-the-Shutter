// Short messages that fade out on their own (hints, "The booth is waiting in the alley.").

/** @param {HTMLElement} ui */
export function createToasts(ui) {
  const box = document.createElement('div');
  box.className = 'toasts';
  ui.appendChild(box);
  return {
    /** @param {string} text @param {number} [seconds] */
    show(text, seconds = 5) {
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = text;
      box.appendChild(el);
      requestAnimationFrame(() => el.classList.add('in'));
      setTimeout(() => {
        el.classList.remove('in');
        setTimeout(() => el.remove(), 400);
      }, seconds * 1000);
    },
    clear() {
      box.replaceChildren();
    },
  };
}
