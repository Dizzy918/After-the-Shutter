// Run flags: everything the endings are decided from (CLAUDE.md rule 5).
// Reset at the start of every run. Pure (no DOM, no Three.js).

/**
 * Every flag name the game knows about, collected from the data files:
 * interaction/item-use `setsFlag`s and every name used in ending conditions
 * (e.g. `arrested`, `dog_chased_ball`, `posed_in_frame`, set by code).
 * @param {{ interactions: any[], itemUses?: any[] }} interactionsData
 * @param {{ endings: any[] }} endingsData
 * @returns {string[]}
 */
export function flagNamesFromData(interactionsData, endingsData) {
  const names = new Set();
  for (const i of interactionsData.interactions) if (i.setsFlag) names.add(i.setsFlag);
  for (const u of interactionsData.itemUses ?? []) if (u.setsFlag) names.add(u.setsFlag);
  for (const e of endingsData.endings) {
    for (const id of e.condition.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []) {
      if (id !== 'true' && id !== 'false') names.add(id);
    }
  }
  return [...names];
}

/**
 * @param {string[]} names known flags (all start false)
 */
export function createFlags(names) {
  /** @type {Record<string, boolean>} */
  let values = {};
  /** @type {Set<(name: string, value: boolean) => void>} */
  const listeners = new Set();

  function reset() {
    values = Object.fromEntries(names.map((n) => [n, false]));
  }
  reset();

  function set(name, value = true) {
    if (!(name in values)) values[name] = false; // unknown flags are allowed, but start false
    if (values[name] === value) return;
    values[name] = value;
    for (const fn of listeners) fn(name, value);
  }

  return {
    /** @param {string} name */
    get: (name) => values[name] === true,
    set,
    toggle: (name) => set(name, !values[name]),
    /** A copy of every flag (for the resolver, the debug panel and tests). */
    all: () => ({ ...values }),
    reset,
    /** Subscribe to changes; returns an unsubscribe function. */
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
