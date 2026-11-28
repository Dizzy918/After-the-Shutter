// Environment maps (what shiny surfaces reflect), built at runtime from a tiny
// scene — no HDR file needed. 1926: dark foggy night with warm gas-lamp
// glows low on the horizon (wet cobbles pick them up). Today: blue sky, bright
// horizon, warm ground bounce (glass towers and water reflect it).
import * as THREE from 'three';

function gradientSphere(top, horizon, bottom) {
  const geo = new THREE.SphereGeometry(50, 32, 16);
  const col = new Float32Array(geo.attributes.position.count * 3);
  const c = new THREE.Color();
  const t = new THREE.Color(top);
  const h = new THREE.Color(horizon);
  const b = new THREE.Color(bottom);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const y = geo.attributes.position.getY(i) / 50;
    if (y >= 0) c.copy(h).lerp(t, Math.pow(y, 0.6));
    else c.copy(h).lerp(b, Math.pow(-y, 0.4));
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
}

/** @param {THREE.WebGLRenderer} renderer @param {'past' | 'present'} which */
export function buildEnvironment(renderer, which) {
  const scene = new THREE.Scene();
  if (which === 'past') {
    scene.add(gradientSphere(0x1a2028, 0x46505a, 0x0c0e10));
    // A ring of warm lamp glows and lit windows around the horizon.
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa040).multiplyScalar(6) });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(i % 2 ? 1.6 : 1.1, 8, 6), glow);
      m.position.set(Math.cos(a) * 40, 4 + (i % 4) * 3, Math.sin(a) * 40);
      scene.add(m);
    }
  } else {
    scene.add(gradientSphere(0x6f98bc, 0xd6e0e6, 0x6e675c));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0d8).multiplyScalar(30) }));
    sun.position.set(18, 38, 26).setLength(45);
    scene.add(sun);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  return rt.texture;
}
