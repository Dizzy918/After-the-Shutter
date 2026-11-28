// localStorage save: found endings, ending photos, first-run flag, settings.
// Every access is wrapped in try/catch (private windows, blocked storage);
// the game works the same without it, it just forgets between visits.

const KEY = 'after-the-shutter:v1';

const DEFAULTS = {
  firstRunDone: false,
  /** endingId -> { foundAt: ISO date } */
  endings: {},
  /** endingId -> JPEG data URL of the most recent photo */
  photos: {},
  settings: { master: 0.8, music: 0.6, sfx: 0.8, sensitivity: 0.0022, invertY: false, viewCones: false },
};

/**
 * @param {Storage | null} [storage] injectable for tests
 */
export function createSave(storage = safeStorage()) {
  let data = structuredClone(DEFAULTS);
  try {
    const raw = storage?.getItem(KEY);
    if (raw) data = merge(structuredClone(DEFAULTS), JSON.parse(raw));
  } catch {
    // Corrupt or unavailable: start fresh.
  }

  function write() {
    if (!storage) return false;
    try {
      storage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch {
      // Quota exceeded (photos are big) or storage blocked: keep going in memory.
      return false;
    }
  }

  return {
    /** @template {keyof typeof DEFAULTS} K @param {K} key @returns {(typeof DEFAULTS)[K]} */
    get(key) {
      return data[key];
    },
    /** @template {keyof typeof DEFAULTS} K @param {K} key @param {(typeof DEFAULTS)[K]} value */
    set(key, value) {
      data[key] = value;
      return write();
    },
    /** Shallow-merge into an object field, e.g. update('settings', { invertY: true }). */
    update(key, patch) {
      data[key] = { ...data[key], ...patch };
      return write();
    },
    /** Wipe everything (Credits/Settings "reset progress", tests). */
    clear() {
      data = structuredClone(DEFAULTS);
      try {
        storage?.removeItem(KEY);
      } catch {
        // ignore
      }
    },
  };
}

function safeStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function merge(base, saved) {
  for (const k of Object.keys(base)) {
    if (!(k in saved)) continue;
    const b = base[k];
    const s = saved[k];
    if (b && typeof b === 'object' && !Array.isArray(b) && s && typeof s === 'object') base[k] = { ...b, ...s };
    else if (typeof s === typeof b) base[k] = s;
  }
  return base;
}
