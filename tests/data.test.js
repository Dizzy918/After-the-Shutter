// Sanity checks on the game data so a bad edit to data/*.json fails `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));

test('data files parse', () => {
  for (const name of ['characters', 'interactions', 'endings']) {
    assert.doesNotThrow(() => load(name), `${name}.json must be valid JSON`);
  }
});

test('12 endings in priority order, ending with an always-true fallback', () => {
  const { endings } = load('endings');
  assert.equal(endings.length, 12);
  endings.forEach((e, i) => assert.equal(e.priority, i + 1, `${e.id} priority`));
  assert.equal(endings.at(-1).condition, 'true');
  assert.equal(new Set(endings.map((e) => e.id)).size, 12, 'ending ids are unique');
});

test('15 interactions with unique ids', () => {
  const { interactions } = load('interactions');
  assert.equal(interactions.length, 15);
  assert.equal(new Set(interactions.map((i) => i.id)).size, 15);
});
