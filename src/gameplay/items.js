// The player's inventory rules (GAME_DESIGN §7.2). Pure logic, no DOM/Three.js:
// - one item slot; picking up or being given a new item swaps, and the old
//   item comes back to the caller to drop at the player's feet;
// - the coin is separate from the slot; one per run; spent exactly once.

export const START_COINS = 1;

export function createInventory() {
  /** @type {string | null} */
  let held = null;
  let coins = START_COINS;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const changed = () => {
    for (const fn of listeners) fn();
  };

  return {
    get held() {
      return held;
    },
    get coins() {
      return coins;
    },
    get hasCoin() {
      return coins > 0;
    },
    /**
     * Take an item into the slot (pickup or an interaction giving it).
     * @param {string} itemId
     * @returns {string | null} the item that was in the slot, which must be dropped
     */
    take(itemId) {
      const previous = held;
      held = itemId;
      changed();
      return previous;
    },
    /** Empty the slot. @returns {string | null} the dropped item */
    drop() {
      const previous = held;
      held = null;
      if (previous) changed();
      return previous;
    },
    /** Use up the held item if it matches (gin to the sergeant, notes to the driver…). */
    consume(itemId) {
      if (held !== itemId) return false;
      held = null;
      changed();
      return true;
    },
    /** Spend the coin. False if it is already gone. */
    spendCoin() {
      if (coins <= 0) return false;
      coins -= 1;
      changed();
      return true;
    },
    reset() {
      held = null;
      coins = START_COINS;
      changed();
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
