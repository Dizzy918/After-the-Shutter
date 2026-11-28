// Prepare a downloaded character/animal GLB for the game.
//   node tools/assets/process_model.mjs <config.json> <name>
// The config maps each output model to its source file, a uniform scale and the
// animation clips to keep ({ "gameName": "Source clip name" }). Every other clip is
// dropped. The scale is applied on a new root node so skinning stays intact.
// Writes an uncompressed GLB next to `out` with a `.raw.glb` suffix; compress it
// afterwards with gltf-transform optimize (see README in this folder).
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';

const [configPath, name] = process.argv.slice(2);
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'))[name];
if (!config) throw new Error(`No entry "${name}" in ${configPath}`);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(config.src);
const root = doc.getRoot();

// Keep and rename clips. A source may contain the same clip twice (with and
// without an "Armature|" prefix): keep the copy with the most channels.
const wanted = Object.entries(config.clips);
const kept = new Set();
for (const [gameName, srcName] of wanted) {
  const matches = root.listAnimations().filter((a) => {
    const n = a.getName();
    return n === srcName || n.endsWith('|' + srcName);
  });
  if (!matches.length) { console.warn(`  missing clip ${srcName} -> ${gameName}`); continue; }
  matches.sort((a, b) => b.listChannels().length - a.listChannels().length);
  const best = matches[0];
  if (kept.has(best)) {
    // Same source clip used for two names: clone by sharing samplers.
    const copy = doc.createAnimation(gameName);
    for (const s of best.listSamplers()) copy.addSampler(s);
    for (const c of best.listChannels()) {
      copy.addChannel(doc.createAnimationChannel().setTargetNode(c.getTargetNode()).setTargetPath(c.getTargetPath()).setSampler(c.getSampler()));
    }
    kept.add(copy);
  } else {
    best.setName(gameName);
    kept.add(best);
  }
}
for (const a of root.listAnimations()) if (!kept.has(a)) a.dispose();

// Wrap the scene in a scaled root node.
const scene = root.getDefaultScene() || root.listScenes()[0];
const wrapper = doc.createNode(name).setScale([config.scale, config.scale, config.scale]);
for (const child of scene.listChildren()) { scene.removeChild(child); wrapper.addChild(child); }
scene.addChild(wrapper);

await doc.transform(dedup(), prune());

for (const a of root.listAnimations()) {
  let max = 0;
  for (const s of a.listSamplers()) { const t = s.getInput(); if (t) max = Math.max(max, t.getMax([])[0]); }
  console.log(`  clip ${a.getName().padEnd(10)} ${max.toFixed(2)} s`);
}
const out = config.out.replace(/\.glb$/, '.raw.glb');
fs.mkdirSync(path.dirname(out), { recursive: true });
await io.write(out, doc);
console.log(`  wrote ${out}`);
