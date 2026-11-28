// Every sound cue points at a real interaction (ids are never renamed, but cues could drift).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VOICE_FOR, SFX_FOR } from '../src/core/audio.js';

const data = JSON.parse(readFileSync('data/interactions.json', 'utf8'));
const ids = new Set([...data.interactions.map((i) => i.id), ...data.itemUses.map((u) => u.id)]);

test('voice and sound cues use real interaction ids', () => {
  for (const id of [...Object.keys(VOICE_FOR), ...Object.keys(SFX_FOR)]) assert.ok(ids.has(id), id);
});

test('voice files follow the ASSETS.md naming (vo_<character>_<line>)', () => {
  for (const f of Object.values(VOICE_FOR)) assert.match(f, /^vo_[a-z]+_[a-z0-9_]+$/);
});
