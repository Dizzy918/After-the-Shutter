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
