// Prepare a static prop GLB: rotate to face +Z, scale to a real-world size,
// put the origin at the base centre, drop animations.
//   node tools/assets/process_prop.mjs props.json <name>
// Config entry: { "src": "...", "out": "...", "fit": ["x"|"y"|"z"|"long", metres] (long = longest horizontal side), "rotY": degrees,
//                 "add": [{ "src": "...", "fit": [...], "onTop": true }],  (optional extra parts stacked on top)
//                 "materials": { "byMaterial": { old: [new, "#hex"] }, "byNode": { node: [name, "#hex"] } } }  (optional recolour, sRGB hex)
// Writes `<out>` with `.raw.glb` suffix; compress afterwards (see README).
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, getBounds, mergeDocuments, unpartition } from '@gltf-transform/functions';

const [configPath, name] = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'))[name];
if (!cfg) throw new Error(`No entry "${name}" in ${configPath}`);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const AX = { x: 0, y: 1, z: 2 };

/** Wrap a scene's children in rotate+scale (inner) and translate (outer) nodes. */
function normalise(doc, scene, fit, rotY = 0, label = name) {
  const inner = doc.createNode(label + '_fit');
  for (const c of scene.listChildren()) { scene.removeChild(c); inner.addChild(c); }
  const outer = doc.createNode(label).addChild(inner);
  scene.addChild(outer);
  const r = (rotY * Math.PI) / 180;
  inner.setRotation([0, Math.sin(r / 2), 0, Math.cos(r / 2)]);
  let b = getBounds(scene);
  const ext = [0, 1, 2].map((i) => b.max[i] - b.min[i]);
  const along = fit[0] === 'long' ? Math.max(ext[0], ext[2]) : ext[AX[fit[0]]];
  const s = fit[1] / along;
  inner.setScale([s, s, s]);
  b = getBounds(scene);
  outer.setTranslation([-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2]);
  return getBounds(scene);
}

const doc = await io.read(cfg.src);
for (const a of doc.getRoot().listAnimations()) a.dispose();

// Optional recolouring: "materials": { "byMaterial": { old: [newName, "#hex"] }, "byNode": { nodeName: [name, "#hex"] } }
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgba = (hex) => [...[1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16))), 1];
const M = cfg.materials || {};
for (const [old, [name, hex]] of Object.entries(M.byMaterial || {})) {
  const mat = doc.getRoot().listMaterials().find((m) => m.getName() === old);
  if (!mat) throw new Error(`material ${old} not found`);
  mat.setName(name).setBaseColorFactor(rgba(hex)).setBaseColorTexture(null).setMetallicFactor(0).setRoughnessFactor(0.8);
}
const made = new Map();
for (const [nodeName, [name, hex]] of Object.entries(M.byNode || {})) {
  const node = doc.getRoot().listNodes().find((n) => n.getName() === nodeName);
  if (!node?.getMesh()) throw new Error(`node ${nodeName} not found`);
  if (!made.has(name)) made.set(name, doc.createMaterial(name).setBaseColorFactor(rgba(hex)).setMetallicFactor(0).setRoughnessFactor(0.8));
  for (const prim of node.getMesh().listPrimitives()) prim.setMaterial(made.get(name));
}
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
let b = normalise(doc, scene, cfg.fit, cfg.rotY);

for (const part of cfg.add || []) {
  const other = await io.read(part.src);
  await other.transform(unpartition());
  await doc.transform(unpartition());
  const map = mergeDocuments(doc, other);
  const otherScene = map.get(other.getRoot().listScenes()[0]);
  const pb = normalise(doc, otherScene, part.fit, part.rotY || 0, path.basename(part.src, '.glb'));
  const holder = otherScene.listChildren()[0];
  const t = holder.getTranslation();
  holder.setTranslation([t[0], t[1] + (part.onTop ? b.max[1] - (part.sink || 0) : 0), t[2]]);
  otherScene.removeChild(holder);
  scene.addChild(holder);
  otherScene.dispose();
  b = getBounds(scene);
}
for (const s of doc.getRoot().listScenes()) if (s !== scene) s.dispose();
doc.getRoot().setDefaultScene(scene);

await doc.transform(dedup(), prune(), unpartition());
const size = b.max.map((v, i) => (v - b.min[i]).toFixed(2));
const out = cfg.out.replace(/\.glb$/, '.raw.glb');
fs.mkdirSync(path.dirname(out), { recursive: true });
await io.write(out, doc);
console.log(`  ${name}: size x ${size[0]} y ${size[1]} z ${size[2]} m -> ${out}`);
