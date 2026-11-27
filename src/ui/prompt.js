// Interaction prompt, bottom centre: "E — Travel", or greyed "Needs: the key".

/** @param {HTMLElement} ui */
export function createPrompt(ui) {
  const el = document.createElement('div');
  el.className = 'prompt hidden';
  const key = document.createElement('kbd');
  const text = document.createElement('span');
  el.append(key, text);
  ui.appendChild(el);
  let last = '';
  return {
    /**
     * @param {string} keyName e.g. 'E'
     * @param {string} label e.g. 'Travel'
     * @param {{ disabled?: boolean }} [opts] disabled: show greyed, no key (a missing requirement)
     */
    show(keyName, label, opts = {}) {
      const sig = `${keyName}|${label}|${!!opts.disabled}`;
      if (sig === last) return;
      last = sig;
      key.textContent = keyName;
      key.style.display = opts.disabled ? 'none' : '';
      text.textContent = opts.disabled ? label : `— ${label}`;
      el.classList.toggle('disabled', !!opts.disabled);
      el.classList.remove('hidden');
    },
    hide() {
      if (last === '') return;
      last = '';
      el.classList.add('hidden');
    },
  };
}
