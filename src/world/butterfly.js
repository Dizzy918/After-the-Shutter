// Feedback when you change something in 1926 (round-2 item 24): a small golden
// butterfly flutters up from where it happened — the butterfly effect — over a
// faint golden ripple on the cobbles, with a soft two-note chime (synthesised,
// no file). Purely cosmetic: endings still come only from flags.
import * as THREE from 'three';

const LIFE = 3.2; // seconds a butterfly flies
const RIPPLE = 1.3; // seconds a ripple spreads

/**
 * Where a butterfly is `t` seconds after it took off from `from`: up and away
 * in a lazy, wobbling spiral. Pure.
 */
export function butterflyPath(from, t, seed = 0) {
  const k = t / LIFE;
  const a = seed * 6.28 + t * 2.1;
  const r = 0.4 + k * 1.6;
  return {
    x: from.x + Math.cos(a) * r + Math.sin(t * 5.3 + seed) * 0.08,
    y: from.y + 0.4 + k * 3.2 + Math.sin(t * 7.1 + seed * 3) * 0.12,
    z: from.z + Math.sin(a) * r * 0.8,
    heading: a + Math.PI / 2,
  };
}

function wingGeometry() {
  // A rounded wing: fore and hind lobes as a small fan of triangles.
  const pts = [];
  const lobe = (cx, cz, rx, rz, n = 7) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      pts.push(0, 0, 0, cx + Math.cos(a0) * rx, 0, cz + Math.sin(a0) * rz, cx + Math.cos(a1) * rx, 0, cz + Math.sin(a1) * rz);
    }
  };
  lobe(0.07, 0.04, 0.07, 0.055);
  lobe(0.05, -0.045, 0.05, 0.04);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * @param {THREE.Object3D} parent the 1926 scene root
 * @param {{ sfx?: Function, chime?: Function } | null} audio
 */
export function createButterflies(parent, audio) {
  const wingGeo = wingGeometry();
  const wingMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc860).multiplyScalar(2.2), side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const ringGeo = new THREE.RingGeometry(0.9, 1.0, 48).rotateX(-Math.PI / 2);
  const glowTex = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,220,150,1)');
    r.addColorStop(0.3, 'rgba(255,190,100,0.45)');
    r.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  /** @type {any[]} */
  let live = [];

  function trigger(at) {
    const g = new THREE.Group();
    const left = new THREE.Mesh(wingGeo, wingMat.clone());
    const right = new THREE.Mesh(wingGeo, left.material);
    right.scale.x = -1;
    g.add(left, right);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    glow.scale.setScalar(0.32);
    g.add(glow);
    g.scale.setScalar(2.6);
    parent.add(g);
    const ring = new THREE.Mesh(ringGeo, ringMat.clone());
    ring.position.set(at.x, 0.03, at.z);
    parent.add(ring);
    live.push({ g, left, right, glow, ring, t: 0, from: { x: at.x, y: at.y ?? 1.0, z: at.z }, seed: Math.random() });
    audio?.chime?.();
  }

  return {
    trigger,
    update(dt) {
      for (const b of live) {
        b.t += dt;
        const p = butterflyPath(b.from, b.t, b.seed);
        b.g.position.set(p.x, p.y, p.z);
        b.g.rotation.y = p.heading;
        const flap = Math.sin(b.t * 26) * 0.9;
        b.left.rotation.z = flap;
        b.right.rotation.z = -flap;
        const fade = Math.min(1, b.t / 0.25) * Math.min(1, (LIFE - b.t) / 0.8);
        b.left.material.opacity = Math.max(0, fade);
        b.glow.material.opacity = Math.max(0, fade) * 0.8;
        const k = Math.min(1, b.t / RIPPLE);
        b.ring.scale.setScalar(0.3 + k * 2.4);
        b.ring.material.opacity = (1 - k) * 0.55;
        b.ring.visible = k < 1;
      }
      for (const b of live.filter((x) => x.t >= LIFE)) {
        parent.remove(b.g, b.ring);
        b.left.material.dispose();
        b.glow.material.dispose();
        b.ring.material.dispose();
      }
      live = live.filter((x) => x.t < LIFE);
    },
    clear() {
      for (const b of live) parent.remove(b.g, b.ring);
      live = [];
    },
  };
}
