import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { licenceLines } from '../src/core/licences.js';

test('credits list every CC-BY asset with its author', () => {
  const md = readFileSync('docs/ASSETS.md', 'utf8');
  const lines = licenceLines(md);
  const section = md.split(/^## 6\./m)[1].split(/^## /m)[0];
  const ccby = section.split('\n').filter((l) => /CC-BY/.test(l));
  assert.equal(lines.filter((l) => /CC-BY/.test(l)).length, ccby.length);
  assert.ok(!lines.some((l) => /example/i.test(l)));
});

test('licence parser copes with an empty or missing section', () => {
  assert.deepEqual(licenceLines(''), []);
  assert.deepEqual(licenceLines('# nothing here'), []);
});
