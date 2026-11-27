import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFlags, flagNamesFromData } from '../src/gameplay/flags.js';
import { requirementMet, blockedText, targetScore, pickCandidate } from '../src/gameplay/interactionRules.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const interactions = load('interactions');
const endings = load('endings');
const names = flagNamesFromData(interactions, endings);

test('flag names come from the data, including code-set ones used by endings', () => {
  for (const n of ['posed', 'camera_turned', 'notes_taken', 'has_whistle', 'whistle_blown', 'gang_has_key',
    'arrested', 'dog_chased_ball', 'posed_in_frame', 'doors_unlocked', 'horse_untied']) {
    assert.ok(names.includes(n), `missing ${n}`);
  }
  assert.ok(!names.includes('true'));
});

test('every ending condition only uses known flags', () => {
  for (const e of endings.endings) {
    for (const id of e.condition.match(/[A-Za-z_]+/g) ?? []) {
      if (id === 'true') continue;
      assert.ok(names.includes(id), `${e.id} uses unknown flag ${id}`);
    }
  }
});

test('flags start false, set/toggle work, reset clears, listeners fire on change only', () => {
  const f = createFlags(names);
  assert.ok(Object.values(f.all()).every((v) => v === false));
  const seen = [];
  f.on((n, v) => seen.push(`${n}=${v}`));
  f.set('posed');
  f.set('posed'); // no change, no event
  f.toggle('camera_turned');
  assert.equal(f.get('posed'), true);
  assert.equal(f.get('camera_turned'), true);
  assert.deepEqual(seen, ['posed=true', 'camera_turned=true']);
  f.reset();
  assert.equal(f.get('posed'), false);
  assert.equal(f.all().camera_turned, false);
});

test('all() is a copy', () => {
  const f = createFlags(names);
  const snap = f.all();
  snap.posed = true;
  assert.equal(f.get('posed'), false);
});

const byId = Object.fromEntries(interactions.interactions.map((i) => [i.id, i]));
const itemsById = Object.fromEntries(interactions.items.map((i) => [i.id, i]));

test('requirements: nothing, coin, or a held item', () => {
  assert.equal(requirementMet(byId.pull_lever, { held: null, hasCoin: false }), true);
  assert.equal(requirementMet(byId.buy_gin, { held: null, hasCoin: true }), true);
  assert.equal(requirementMet(byId.buy_gin, { held: null, hasCoin: false }), false);
  assert.equal(requirementMet(byId.give_gin_sergeant, { held: 'gin', hasCoin: false }), true);
  assert.equal(requirementMet(byId.give_gin_sergeant, { held: 'notes', hasCoin: true }), false);
});

test('blocked prompt text comes from the data', () => {
  assert.equal(blockedText(byId.buy_gin, itemsById), byId.buy_gin.blocked);
  assert.equal(blockedText(byId.unlock_doors, itemsById), byId.unlock_doors.blocked);
  assert.equal(blockedText({ requires: 'key' }, itemsById), 'Needs: Warehouse key');
});

test('targets must be in reach and roughly in front', () => {
  const p = { x: 0, z: 0 };
  assert.ok(targetScore(p, 0, { x: 0, z: 1.5 }) < Infinity, 'straight ahead (+Z)');
  assert.equal(targetScore(p, 0, { x: 0, z: 2.5 }), Infinity, 'too far');
  assert.equal(targetScore(p, 0, { x: 0, z: -1.5 }), Infinity, 'behind');
  assert.ok(targetScore(p, 0, { x: 0, z: -0.5 }) < Infinity, 'very close works at any angle');
});

test('shared target: what you hold decides the prompt (sergeant, driver)', () => {
  const at = (i, inv) => ({ i, score: 1, enabled: requirementMet(i, inv), needsSomething: !!i.requires });
  const empty = { held: null, hasCoin: true };
  const withGin = { held: 'gin', hasCoin: false };
  assert.equal(pickCandidate([at(byId.steal_whistle, empty), at(byId.give_gin_sergeant, empty)]).i.id, 'steal_whistle');
  assert.equal(pickCandidate([at(byId.steal_whistle, withGin), at(byId.give_gin_sergeant, withGin)]).i.id, 'give_gin_sergeant');
  const withNotes = { held: 'notes', hasCoin: false };
  assert.equal(pickCandidate([at(byId.release_handbrake, withNotes), at(byId.persuade_driver, withNotes)]).i.id, 'persuade_driver');
  assert.equal(pickCandidate([at(byId.release_handbrake, empty), at(byId.persuade_driver, empty)]).i.id, 'release_handbrake');
});

test('a blocked prompt still shows when it is the only thing in reach', () => {
  const c = { i: byId.unlock_doors, score: 1, enabled: false, needsSomething: true };
  assert.equal(pickCandidate([c]), c);
  assert.equal(pickCandidate([{ ...c, score: Infinity }]), null);
});
