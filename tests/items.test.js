import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInventory } from '../src/gameplay/items.js';

test('one item slot: taking a new item swaps and returns the old one to drop', () => {
  const inv = createInventory();
  assert.equal(inv.take('ball'), null);
  assert.equal(inv.held, 'ball');
  assert.equal(inv.take('notes'), 'ball', 'the ball must be dropped');
  assert.equal(inv.held, 'notes');
});

test('drop empties the slot and returns the item', () => {
  const inv = createInventory();
  assert.equal(inv.drop(), null);
  inv.take('key');
  assert.equal(inv.drop(), 'key');
  assert.equal(inv.held, null);
});

test('consume only uses up the matching item', () => {
  const inv = createInventory();
  inv.take('gin');
  assert.equal(inv.consume('notes'), false);
  assert.equal(inv.held, 'gin');
  assert.equal(inv.consume('gin'), true);
  assert.equal(inv.held, null);
});

test('the coin is separate from the slot and can be spent exactly once', () => {
  const inv = createInventory();
  inv.take('ball');
  assert.equal(inv.hasCoin, true);
  assert.equal(inv.spendCoin(), true);
  assert.equal(inv.hasCoin, false);
  assert.equal(inv.spendCoin(), false, 'second spend must fail');
  assert.equal(inv.coins, 0);
  assert.equal(inv.held, 'ball', 'spending the coin does not touch the slot');
});

test('reset gives back exactly one coin and empty hands', () => {
  const inv = createInventory();
  inv.take('whistle');
  inv.spendCoin();
  inv.reset();
  assert.equal(inv.held, null);
  assert.equal(inv.coins, 1);
});

test('change listeners fire on every change', () => {
  const inv = createInventory();
  let n = 0;
  inv.onChange(() => n++);
  inv.take('ball');
  inv.drop();
  inv.spendCoin();
  assert.equal(n, 3);
});
