// Street trees for today's wharf (free realism pass), replacing the faceted
// low-poly planter trees: a weathering-steel planter with soil, a tapered
// trunk that forks into a few branches, and a crown of alpha-tested leaf
// cards. The cards' normals point out from the crown's centre (the usual
// foliage trick) so the crown shades as one soft volume, and per-card colour
// varies the greens. All trees' leaves are one mesh: one draw call, with the
// leaf cut-outs in the shadow. A gentle sway in the vertex shader.
import * as THREE from 'three';

/** Deterministic random per tree. */
function rng(seed) {
  let s = Math.abs(Math.floor(seed * 9301 + 49297)) % 233280 || 1;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

/** Points spread through an ellipsoid crown (radius r, height h), denser near the outside. Pure. */
export function crownPoints(n, r, h, seed = 1) {
  const rnd = rng(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = rnd() * Math.PI * 2;
    const v = Math.acos(2 * rnd() - 1);
    const k = 0.55 + 0.45 * Math.cbrt(rnd());
    // Lumpy outline: a few lobes so the crown isn't a perfect egg.
    const lobe = 1 + 0.14 * Math.sin(u * 3 + seed) * Math.sin(v * 2);
    out.push([Math.sin(v) * Math.cos(u) * r * k * lobe, Math.cos(v) * h * 0.5 * k * lobe, Math.sin(v) * Math.sin(u) * r * k * lobe]);
  }
  return out;
}

let leafTex = null;
function leafTexture() {
  if (leafTex || typeof document === 'undefined') return leafTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const rnd = rng(3);
  // A spray of small leaves around a twig.
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 100;
    const x = 128 + Math.cos(a) * d;
    const y = 128 + Math.sin(a) * d;
    const l = 14 + rnd() * 12;
    const shade = 150 + rnd() * 90;
    g.save();
    g.translate(x, y);
    g.rotate(a + (rnd() - 0.5) * 1.2);
    g.fillStyle = `rgb(${shade * 0.72 | 0},${shade | 0},${shade * 0.55 | 0})`;
    g.beginPath();
    g.ellipse(0, 0, l, l * 0.45, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(40,60,20,0.35)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-l, 0);
    g.lineTo(l, 0);
    g.stroke();
    g.restore();
  }
  leafTex = new THREE.CanvasTexture(c);
  leafTex.colorSpace = THREE.SRGBColorSpace;
  leafTex.anisotropy = 4;
  return leafTex;
}

/**
 * Planters, trunks and branches go into the static builder; the leaves come back as one mesh.
 * @param {import('./builder.js').StaticBuilder} b
 * @param {number[][]} spots [x, z][]
 * @returns {{ leaves: THREE.Mesh | null, update: (dt: number) => void }}
 */
export function buildTrees(b, spots) {
  const cards = [];
  spots.forEach(([x, z], ti) => {
    const rnd = rng(ti + 1);
    // Planter: weathering steel box with a soil top.
    b.boxAt('corten', x, 0.3, z, 1.6, 0.6, 1.6);
    b.boxAt('soil', x, 0.6, z, 1.48, 0.02, 1.48);
    // Trunk, leaning a touch, then three or four branches into the crown.
    const lean = [(rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.25];
    const fork = [x + lean[0], 2.3, z + lean[1]];
    b.beam('trunk', [x, 0.6, z], fork, 0.11);
    const crownY = 3.4 + rnd() * 0.4;
    const crown = [x + lean[0], crownY, z + lean[1]];
    const branches = 3 + Math.floor(rnd() * 2);
    for (let k = 0; k < branches; k++) {
      const a = (k / branches) * Math.PI * 2 + rnd();
      const tip = [crown[0] + Math.cos(a) * 0.9, crownY + 0.3 + rnd() * 0.6, crown[2] + Math.sin(a) * 0.9];
      b.beam('trunk', fork, tip, 0.05);
    }
    for (const p of crownPoints(150, 1.45 + rnd() * 0.25, 2.3, ti + 1)) cards.push({ c: crown, p, ti });
  });
  if (!cards.length || typeof document === 'undefined') return { leaves: null, update() {} };

  // One quad per card, oriented randomly, normals out from the crown centre.
  const n = cards.length;
  const pos = new Float32Array(n * 4 * 3);
  const nor = new Float32Array(n * 4 * 3);
  const uv = new Float32Array(n * 4 * 2);
  const col = new Float32Array(n * 4 * 3);
  const sway = new Float32Array(n * 4);
  const idx = [];
  const rnd = rng(99);
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const corner = new THREE.Vector3();
  const out = new THREE.Vector3();
  cards.forEach(({ c, p, ti }, i) => {
    const size = 0.55 + rnd() * 0.3;
    q.setFromEuler(e.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI));
    out.set(p[0], p[1] + 0.35, p[2]).normalize(); // a little upward bias: tops catch the sky
    const tint = 0.75 + rnd() * 0.3;
    const yellow = rnd() * 0.12;
    [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([sx, sy, u, v], k) => {
      corner.set(sx * size * 0.5, sy * size * 0.5, 0).applyQuaternion(q);
      const o = (i * 4 + k) * 3;
      pos[o] = c[0] + p[0] + corner.x;
      pos[o + 1] = c[1] + p[1] + corner.y;
      pos[o + 2] = c[2] + p[2] + corner.z;
      nor[o] = out.x;
      nor[o + 1] = out.y;
      nor[o + 2] = out.z;
      col[o] = tint * (0.85 + yellow);
      col[o + 1] = tint;
      col[o + 2] = tint * 0.8;
      uv[(i * 4 + k) * 2] = u;
      uv[(i * 4 + k) * 2 + 1] = v;
      sway[i * 4 + k] = ti * 1.7 + (p[1] + 1.2) * 0.4; // phase; higher leaves move more
    });
    const v0 = i * 4;
    idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();

  const uTime = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({
    color: 0x5f7a44,
    map: leafTexture(),
    vertexColors: true,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float sw = sin(uTime * 1.3 + aSway * 2.0) * 0.035 + sin(uTime * 2.9 + aSway * 5.0) * 0.015;
        transformed.x += sw * aSway;
        transformed.z += sw * 0.6 * aSway;`);
    // Both sides of a card take the crown's outward normal (no dark backs).
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'));
  };
  const leaves = new THREE.Mesh(geo, mat);
  leaves.name = 'tree-leaves';
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  return {
    leaves,
    update(dt) {
      uTime.value += dt;
    },
  };
}
