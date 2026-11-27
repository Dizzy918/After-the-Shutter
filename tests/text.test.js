import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { t, setTextSource, parseTextFile, fill } from '../src/core/text.js';
import { TEXT_DEFAULTS } from '../src/core/textDefaults.js';

test('falls back to defaults when there is no text file', () => {
  setTextSource(null);
  assert.equal(t('title.start'), TEXT_DEFAULTS.title.start);
  assert.equal(t('title.endings', { found: 3, total: 12 }), 'Endings found: 3 / 12');
  assert.ok(t.list('ambient.alfie').length > 0);
  assert.equal(t('no.such.key'), '');
});

test("the writer's values win, missing keys fall back", () => {
  setTextSource({ title: { start: 'Begin', endings: '{found} of {total} found' }, ambient: { alfie: ['Extra!'] } });
  assert.equal(t('title.start'), 'Begin');
  assert.equal(t('title.endings', { found: 1, total: 12 }), '1 of 12 found');
  assert.equal(t('title.continue'), TEXT_DEFAULTS.title.continue);
  assert.deepEqual(t.list('ambient.alfie'), ['Extra!']);
  setTextSource(null);
});

test('malformed or odd files never throw', () => {
  assert.equal(parseTextFile('{oops'), null);
  assert.equal(parseTextFile(''), null);
  assert.equal(parseTextFile(undefined), null);
  setTextSource([1, 2, 3]);
  assert.equal(t('pause.resume'), TEXT_DEFAULTS.pause.resume);
  setTextSource({ title: 'not an object' });
  assert.equal(t('title.start'), TEXT_DEFAULTS.title.start);
  setTextSource(null);
});

test('unknown placeholders are left untouched', () => {
  assert.equal(fill('{found}/{total} {x}', { found: 2, total: 12 }), '2/12 {x}');
});

test('data/text.json, when present, is valid JSON', () => {
  const url = new URL('../data/text.json', import.meta.url);
  if (!existsSync(url)) return;
  assert.doesNotThrow(() => JSON.parse(readFileSync(url, 'utf8')));
});
