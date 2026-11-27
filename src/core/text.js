// All interface and ambient wording, from data/text.json (owned by the writer,
// structure in docs/WRITER_HANDOFF.md §5). Falls back to textDefaults.js when
// the file or a key is missing. Pure: main.js supplies the parsed file.
//
//   t('title.endings', { found: 3, total: 12 })  → "Endings found: 3 / 12"
//   t.list('ambient.alfie')                      → ["…", "…"]
import { TEXT_DEFAULTS } from './textDefaults.js';

/** @type {Record<string, any>} */
let source = {};
const warned = new Set();

/** Install the writer's text (parsed data/text.json), or null/garbage for "none". */
export function setTextSource(obj) {
  source = obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {};
}

/** Parse raw JSON text safely (a malformed file must never break the game). */
export function parseTextFile(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[text] data/text.json is not valid JSON; using fallbacks.', err.message);
    return null;
  }
}

function lookup(obj, key) {
  let o = obj;
  for (const part of key.split('.')) {
    if (!o || typeof o !== 'object') return undefined;
    o = o[part];
  }
  return o;
}

/** Fill {name} placeholders; unknown placeholders are left as they are. */
export function fill(s, vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

function missing(key) {
  if (warned.has(key)) return;
  warned.add(key);
  if (Object.keys(source).length) console.warn(`[text] "${key}" not in data/text.json; using fallback`);
}

/**
 * One string by dotted key.
 * @param {string} key
 * @param {Record<string, string|number>} [vars]
 */
export function t(key, vars) {
  let v = lookup(source, key);
  if (typeof v !== 'string') {
    missing(key);
    v = lookup(TEXT_DEFAULTS, key);
  }
  return typeof v === 'string' ? fill(v, vars) : '';
}

/**
 * A list of lines (ambient chatter, loading tips).
 * @param {string} key
 * @returns {string[]}
 */
t.list = function list(key) {
  let v = lookup(source, key);
  if (!Array.isArray(v) || !v.some((s) => typeof s === 'string')) {
    missing(key);
    v = lookup(TEXT_DEFAULTS, key);
  }
  return Array.isArray(v) ? v.filter((s) => typeof s === 'string' && s.trim()) : [];
};
