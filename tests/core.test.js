import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRunClock, formatTimer } from '../src/core/clock.js';
import { createSave } from '../src/core/save.js';

test('run clock counts down only while running and stops at zero', () => {
  const c = createRunClock(60);
  c.update(5);
  assert.equal(c.left, 60, 'not running yet');
  c.start();
  c.update(59.5);
  assert.ok(Math.abs(c.left - 0.5) < 1e-9);
  assert.equal(c.done, false);
  c.update(2);
  assert.equal(c.left, 0);
  assert.equal(c.done, true);
  c.reset();
  assert.equal(c.left, 60);
  assert.equal(c.running, false);
});

test('debug add/end', () => {
  const c = createRunClock(60);
  c.add(10);
  assert.equal(c.left, 70);
  c.end();
  assert.equal(c.done, true);
});

test('timer shows 0:60 → 0:00, rounding up', () => {
  assert.equal(formatTimer(60), '0:60');
  assert.equal(formatTimer(59.01), '0:60');
  assert.equal(formatTimer(9.2), '0:10');
  assert.equal(formatTimer(0.001), '0:01');
  assert.equal(formatTimer(0), '0:00');
});

function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('save persists the first-run flag across reloads', () => {
  const storage = fakeStorage();
  const a = createSave(storage);
  assert.equal(a.get('firstRunDone'), false);
  a.set('firstRunDone', true);
  const b = createSave(storage);
  assert.equal(b.get('firstRunDone'), true);
});

test('save survives corrupt data, missing storage and throwing storage', () => {
  const storage = fakeStorage();
  storage.setItem('after-the-shutter:v1', '{not json');
  assert.equal(createSave(storage).get('firstRunDone'), false);
  const none = createSave(null);
  assert.equal(none.set('firstRunDone', true), false);
  assert.equal(none.get('firstRunDone'), true, 'still works in memory');
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); }, removeItem() {} };
  const t = createSave(throwing);
  assert.equal(t.set('firstRunDone', true), false);
});

test('settings merge keeps new defaults', () => {
  const storage = fakeStorage();
  storage.setItem('after-the-shutter:v1', JSON.stringify({ settings: { invertY: true } }));
  const s = createSave(storage);
  assert.equal(s.get('settings').invertY, true);
  assert.equal(typeof s.get('settings').sensitivity, 'number');
});
