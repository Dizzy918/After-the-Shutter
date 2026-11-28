// Interaction prompt, bottom centre: "E — Travel", or greyed "Needs: the key".

/** @param {HTMLElement} ui */
export function createPrompt(ui) {
  const el = document.createElement('div');
  el.className = 'prompt hidden';
  const key = document.createElement('kbd');
  const text = document.createElement('span');
  // Optional second action on the same target ("· G — Ask for gossip").
  const extra = document.createElement('span');
  extra.className = 'prompt-extra';
  const key2 = document.createElement('kbd');
  const text2 = document.createElement('span');
  extra.append(key2, text2);
  el.append(key, text, extra);
  ui.appendChild(el);
  let last = '';
  return {
    /**
     * @param {string} keyName e.g. 'E'
     * @param {string} label e.g. 'Travel'
     * @param {{ disabled?: boolean, extra?: { key: string, label: string } }} [opts]
     *   disabled: show greyed, no key (a missing requirement); extra: a second key on the same target
     */
    show(keyName, label, opts = {}) {
      const sig = `${keyName}|${label}|${!!opts.disabled}|${opts.extra?.key ?? ''}|${opts.extra?.label ?? ''}`;
      if (sig === last) return;
      last = sig;
      key.textContent = keyName;
      key.style.display = opts.disabled ? 'none' : '';
      text.textContent = opts.disabled ? label : `— ${label}`;
      el.classList.toggle('disabled', !!opts.disabled);
      extra.style.display = opts.extra ? '' : 'none';
      if (opts.extra) {
        key2.textContent = opts.extra.key;
        text2.textContent = `— ${opts.extra.label}`;
      }
      el.classList.remove('hidden');
    },
    hide() {
      if (last === '') return;
      last = '';
      el.classList.add('hidden');
    },
  };
}
