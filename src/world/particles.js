// Cheap CPU particles (one InstancedMesh): splash, splinters, dust.
import * as THREE from 'three';

const MAX = 400;

/** @param {THREE.Scene} scene */
export function createParticles(scene) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.name = 'particles';
  scene.add(mesh);
  /** @type {any[]} */
  let live = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const c = new THREE.Color();

  return {
    /**
     * @param {{ x:number, y:number, z:number }} at
     * @param {{ count?: number, colour?: number, speed?: number, up?: number, life?: number, size?: number, gravity?: number, spread?: number }} [o]
     */
    burst(at, o = {}) {
      const n = o.count ?? 30;
      for (let i = 0; i < n && live.length < MAX; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (o.speed ?? 3) * (0.4 + Math.random() * 0.8);
        live.push({
          x: at.x + (Math.random() - 0.5) * (o.spread ?? 0.4),
          y: at.y,
          z: at.z + (Math.random() - 0.5) * (o.spread ?? 0.4),
          vx: Math.cos(a) * sp,
          vy: (o.up ?? 4) * (0.5 + Math.random() * 0.8),
          vz: Math.sin(a) * sp,
          rx: Math.random() * 6, ry: Math.random() * 6, spin: (Math.random() - 0.5) * 12,
          life: (o.life ?? 1.2) * (0.6 + Math.random() * 0.6),
          age: 0,
          size: (o.size ?? 0.08) * (0.6 + Math.random() * 0.8),
          gravity: o.gravity ?? 9.8,
          colour: o.colour ?? 0xffffff,
        });
      }
    },
    update(dt) {
      live = live.filter((pt) => (pt.age += dt) < pt.life);
      live.forEach((pt, i) => {
        pt.vy -= pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y = Math.max(0.02, pt.y + pt.vy * dt);
        pt.z += pt.vz * dt;
        if (pt.y <= 0.02) {
          pt.vx *= 0.8;
          pt.vz *= 0.8;
        }
        pt.rx += pt.spin * dt;
        const k = 1 - pt.age / pt.life;
        e.set(pt.rx, pt.ry, 0);
        q.setFromEuler(e);
        s.setScalar(pt.size * (0.3 + 0.7 * k));
        p.set(pt.x, pt.y, pt.z);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.set(pt.colour));
      });
      mesh.count = live.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    clear() {
      live = [];
      mesh.count = 0;
    },
  };
}
