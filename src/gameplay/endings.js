// The ending resolver (CLAUDE.md rule 5). PURE: no DOM, no Three.js.
// resolveEnding(flags, endings) walks endings in priority order and returns
// the id of the first whose condition is true. Conditions support flag names,
// true/false, !, &&, || and parentheses (standard precedence: ! > && > ||).

/**
 * Parse a condition into a function of the flags.
 * @param {string} src e.g. "doors_unlocked && camera_turned"
 * @returns {(flags: Record<string, boolean>) => boolean}
 */
export function compileCondition(src) {
  const tokens = tokenize(src);
  let i = 0;
  const peek = () => tokens[i];
  const take = (expected) => {
    const tok = tokens[i];
    if (expected && tok !== expected) throw new SyntaxError(`Condition "${src}": expected "${expected}" but found "${tok ?? 'end'}"`);
    i++;
    return tok;
  };

  // or := and ('||' and)* ; and := not ('&&' not)* ; not := '!' not | primary
  function parseOr() {
    let left = parseAnd();
    while (peek() === '||') {
      take();
      const l = left, r = parseAnd();
      left = (f) => l(f) || r(f);
    }
    return left;
  }
  function parseAnd() {
    let left = parseNot();
    while (peek() === '&&') {
      take();
      const l = left, r = parseNot();
      left = (f) => l(f) && r(f);
    }
    return left;
  }
  function parseNot() {
    if (peek() === '!') {
      take();
      const inner = parseNot();
      return (f) => !inner(f);
    }
    return parsePrimary();
  }
  function parsePrimary() {
    const tok = take();
    if (tok === undefined) throw new SyntaxError(`Condition "${src}": unexpected end`);
    if (tok === '(') {
      const e = parseOr();
      take(')');
      return e;
    }
    if (tok === 'true') return () => true;
    if (tok === 'false') return () => false;
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(tok)) return (f) => f[tok] === true;
    throw new SyntaxError(`Condition "${src}": unexpected "${tok}"`);
  }

  const fn = parseOr();
  if (i !== tokens.length) throw new SyntaxError(`Condition "${src}": unexpected "${tokens[i]}"`);
  return fn;
}

function tokenize(src) {
  const re = /\s*(\|\||&&|!|\(|\)|[A-Za-z_][A-Za-z0-9_]*|\S)/g;
  const out = [];
  let m;
  while ((m = re.exec(src)) !== null) {
    if (m[1]) out.push(m[1]);
  }
  return out;
}

const cache = new Map();
function compiled(src) {
  if (!cache.has(src)) cache.set(src, compileCondition(src));
  return cache.get(src);
}

/**
 * @param {Record<string, boolean>} flags
 * @param {{ endings: { id: string, priority: number, condition: string }[] } | { id: string, priority: number, condition: string }[]} endingsData
 * @returns {string} the winning ending id (the last, always-true ending is the fallback)
 */
export function resolveEnding(flags, endingsData) {
  const list = Array.isArray(endingsData) ? endingsData : endingsData.endings;
  const ordered = [...list].sort((a, b) => a.priority - b.priority);
  for (const e of ordered) {
    if (compiled(e.condition)(flags)) return e.id;
  }
  return ordered[ordered.length - 1]?.id ?? null;
}

/**
 * posed_in_frame, computed at t = 60 (GAME_DESIGN §10.1 #11).
 * @param {Record<string, boolean>} flags
 * @param {{ x: number, z: number }} player
 * @param {number[]} poseMark [x, z]
 */
export function posedInFrame(flags, player, poseMark, radius = 2.5) {
  return !!flags.posed && !flags.camera_turned && Math.hypot(player.x - poseMark[0], player.z - poseMark[1]) <= radius;
}

/**
 * Combined endings (GAME_DESIGN §14.1): every other ending whose condition is
 * also true, in priority order (never the fallback or the main one).
 * @param {Record<string, boolean>} flags
 * @param {any} endingsData
 * @param {string} mainId
 * @returns {string[]}
 */
export function extraEndings(flags, endingsData, mainId) {
  const list = Array.isArray(endingsData) ? endingsData : endingsData.endings;
  const ordered = [...list].sort((a, b) => a.priority - b.priority);
  const fallback = ordered[ordered.length - 1]?.id;
  return ordered.filter((e) => e.id !== mainId && e.id !== fallback && e.condition !== 'true' && compiled(e.condition)(flags)).map((e) => e.id);
}

/**
 * The small "echo" of an ending shown when it isn't the main one: one
 * collider-free dressing group, and the spot (group) it occupies so two echoes
 * never share a wall or the sky.
 */
export const ECHOES = {
  empire: { dressing: 'hartigan_signs', spot: 'walls' },
  the_crate: { dressing: 'crate_billboard', spot: 'skyline' },
  bolting_horse: { dressing: 'horse_wharf_signs', spot: 'walls' },
  prime_minister: { dressing: 'pemberton_banners', spot: 'lamps' },
  strike_over: { dressing: 'open_247_signs', spot: 'walls' },
  the_speech: { dressing: 'speech_tower_words', spot: 'skyline' },
  dancing_sergeant: { dressing: 'bunting', spot: 'overhead' },
  famous_face: { dressing: 'traveller_posters', spot: 'posters' },
};

/** Which spots a main ending's own dressing already uses. */
const MAIN_SPOTS = {
  hartigan_signs: 'walls', open_247_signs: 'walls', horse_wharf_signs: 'walls', no_weekend_billboard: 'walls',
  pemberton_banners: 'lamps', pemberton_pub_sign: 'walls',
  crate_billboard: 'skyline', crate_tower: 'skyline', hartigan_tower: 'skyline', speech_tower_words: 'skyline',
  bunting: 'overhead', traveller_posters: 'posters', traveller_mural: 'posters',
};

/**
 * Dressing groups to add for the extra endings: at most `max`, one per spot,
 * none when the main ending replaces the whole baseline.
 * @param {{ dressing?: string[], replacesBaseline?: boolean } | null} main
 * @param {string[]} extras ids from extraEndings()
 */
export function echoDressings(main, extras, max = 2) {
  if (!main || main.replacesBaseline) return [];
  const used = new Set((main.dressing ?? []).map((d) => MAIN_SPOTS[d]).filter(Boolean));
  const out = [];
  for (const id of extras) {
    const echo = ECHOES[id];
    if (!echo || used.has(echo.spot) || (main.dressing ?? []).includes(echo.dressing)) continue;
    used.add(echo.spot);
    out.push(echo.dressing);
    if (out.length >= max) break;
  }
  return out;
}
