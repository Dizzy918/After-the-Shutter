import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveEnding, compileCondition, posedInFrame } from '../src/gameplay/endings.js';

const endings = JSON.parse(readFileSync(new URL('../data/endings.json', import.meta.url), 'utf8'));
const r = (...on) => resolveEnding(Object.fromEntries(on.map((f) => [f, true])), endings);

test('condition parser: names, true/false, !, &&, ||, parentheses and precedence', () => {
  const f = { a: true, b: false, c: true };
  assert.equal(compileCondition('a')(f), true);
  assert.equal(compileCondition('b')(f), false);
  assert.equal(compileCondition('missing')(f), false);
  assert.equal(compileCondition('true')(f), true);
  assert.equal(compileCondition('false')(f), false);
  assert.equal(compileCondition('!b')(f), true);
  assert.equal(compileCondition('!!a')(f), true);
  assert.equal(compileCondition('a && b')(f), false);
  assert.equal(compileCondition('a || b')(f), true);
  assert.equal(compileCondition('b || b && a')(f), false, '&& binds tighter than ||');
  assert.equal(compileCondition('a || b && b')(f), true);
  assert.equal(compileCondition('(a || b) && !b')(f), true);
  assert.equal(compileCondition('!(a && c)')(f), false);
  assert.equal(compileCondition('  a&&c  ')(f), true);
});

test('condition parser rejects malformed conditions', () => {
  for (const bad of ['a &&', '(a', 'a)', '&& a', 'a b', 'a & b', '']) {
    assert.throws(() => compileCondition(bad), SyntaxError, bad);
  }
});

test('every ending condition in the data parses', () => {
  for (const e of endings.endings) assert.doesNotThrow(() => compileCondition(e.condition), e.id);
});

test('each of the 12 endings is reachable on its own', () => {
  assert.equal(r('arrested'), 'arrested');
  assert.equal(r('gang_has_key'), 'empire');
  assert.equal(r('crate_dropped'), 'the_crate');
  assert.equal(r('doors_unlocked', 'camera_turned'), 'gin_scandal');
  assert.equal(r('horse_untied', 'dog_chased_ball'), 'bolting_horse');
  assert.equal(r('driver_joined'), 'prime_minister');
  assert.equal(r('lorry_released'), 'docks_never_closed');
  assert.equal(r('whistle_blown'), 'docks_never_closed');
  assert.equal(r('headline_shouted'), 'strike_over');
  assert.equal(r('notes_taken'), 'the_speech');
  assert.equal(r('sergeant_drunk'), 'dancing_sergeant');
  assert.equal(r('posed_in_frame'), 'famous_face');
  assert.equal(r(), 'nothing_changed');
});

test('priority conflicts', () => {
  assert.equal(r('gang_has_key', 'crate_dropped'), 'empire');
  assert.equal(r('arrested', 'gang_has_key', 'crate_dropped', 'posed_in_frame'), 'arrested');
  assert.equal(r('doors_unlocked'), 'nothing_changed', 'doors without the camera is not the gin scandal');
  assert.equal(r('camera_turned'), 'nothing_changed');
  assert.equal(r('crate_dropped', 'doors_unlocked', 'camera_turned'), 'the_crate');
  assert.equal(r('horse_untied'), 'nothing_changed', 'untied but the dog never chased the ball');
  assert.equal(r('dog_chased_ball'), 'nothing_changed');
  assert.equal(r('driver_joined', 'lorry_released'), 'prime_minister');
  assert.equal(r('notes_taken', 'driver_joined'), 'prime_minister', 'taking the notes to the driver beats the speech');
  assert.equal(r('headline_shouted', 'notes_taken', 'sergeant_drunk'), 'strike_over');
  assert.equal(r('sergeant_drunk', 'posed_in_frame'), 'dancing_sergeant');
  assert.equal(r('posed', 'has_whistle', 'bought_gin', 'has_key', 'ball_thrown'), 'nothing_changed', 'side flags alone change nothing');
});

test('priority comes from the data, not the array order', () => {
  const shuffled = [...endings.endings].reverse();
  assert.equal(resolveEnding({ gang_has_key: true, crate_dropped: true }, shuffled), 'empire');
});

test('posed_in_frame: posed, camera not turned, within 2.5 m of the mark at t = 60', () => {
  const mark = [-3, 2];
  assert.equal(posedInFrame({ posed: true }, { x: -3, z: 3.5 }, mark), true);
  assert.equal(posedInFrame({ posed: true }, { x: -3, z: 4.6 }, mark), false, 'walked away');
  assert.equal(posedInFrame({ posed: true, camera_turned: true }, { x: -3, z: 2 }, mark), false);
  assert.equal(posedInFrame({}, { x: -3, z: 2 }, mark), false);
});

// ---- combined endings (§14.1) ----
import { extraEndings, echoDressings, ECHOES } from '../src/gameplay/endings.js';

test('extra endings: other true endings, never the main one or the fallback', () => {
  const flags = { gang_has_key: true, crate_dropped: true, notes_taken: true };
  assert.deepEqual(extraEndings(flags, endings, 'empire'), ['the_crate', 'the_speech']);
  assert.deepEqual(extraEndings({}, endings, 'nothing_changed'), []);
});

test('echoes: at most two, one per spot, none over the main dressing', () => {
  const byId = Object.fromEntries(endings.endings.map((e) => [e.id, e]));
  // Strike over (walls) + bolting horse (walls) → only one wall echo.
  assert.deepEqual(echoDressings(byId.the_speech, ['bolting_horse', 'strike_over']), ['horse_wharf_signs']);
  // Main already uses the walls: no wall echo.
  assert.deepEqual(echoDressings(byId.strike_over, ['bolting_horse', 'dancing_sergeant']), ['bunting']);
  assert.equal(echoDressings(byId.empire, ['the_crate', 'prime_minister', 'dancing_sergeant', 'famous_face']).length, 2);
  // The port replaces the baseline: nothing extra.
  assert.deepEqual(echoDressings(byId.docks_never_closed, ['empire']), []);
});

test('every echo is a real dressing group of its ending', () => {
  for (const [id, echo] of Object.entries(ECHOES)) {
    const e = endings.endings.find((x) => x.id === id);
    assert.ok(e.dressing.includes(echo.dressing), `${id} → ${echo.dressing}`);
  }
});
