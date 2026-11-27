// The time machine: a brass-and-copper booth (a phone box crossed with a diving
// bell) in the present-day alley. Built from primitives; it gently hums.
import * as THREE from 'three';
import { BOOTH } from './layout.js';

/** Door faces the alley mouth (north-east). */
const FACING = new THREE.Vector2(1, -1).normalize();
const R = 0.85;
const H = 2.3;

export function buildBooth() {
  const brass = new THREE.MeshStandardMaterial({ color: 0xb8913f, metalness: 0.85, roughness: 0.32 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb8653a, metalness: 0.8, roughness: 0.38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2420, metalness: 0.5, roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x9fe8e0, emissive: 0x2fd6c4, emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.1,
    transparent: true, opacity: 0.85,
  });
  const dial = new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissive: 0xffb050, emissiveIntensity: 1.4 });

  const group = new THREE.Group();
  group.name = 'booth';
  group.position.set(BOOTH[0], 0, BOOTH[1]);
  group.rotation.y = Math.atan2(FACING.x, FACING.y); // local +Z = door side
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  add(new THREE.CylinderGeometry(R + 0.25, R + 0.35, 0.22, 24), dark, 0, 0.11, 0);
  add(new THREE.CylinderGeometry(R, R, H, 24), brass, 0, 0.22 + H / 2, 0);
  for (const y of [0.5, 1.45, 2.35]) add(new THREE.TorusGeometry(R + 0.02, 0.05, 8, 32), copper, 0, y, 0, Math.PI / 2);
  // Diving-bell dome and a glowing finial.
  add(new THREE.SphereGeometry(R + 0.04, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), copper, 0, 0.22 + H, 0);
  add(new THREE.CylinderGeometry(0.05, 0.08, 0.4, 8), brass, 0, H + 1.25, 0);
  const finial = add(new THREE.SphereGeometry(0.11, 12, 8), glass, 0, H + 1.5, 0);
  // Round porthole door.
  add(new THREE.TorusGeometry(0.46, 0.07, 10, 28), brass, 0, 1.4, R + 0.02);
  const porthole = add(new THREE.CircleGeometry(0.42, 28), glass, 0, 1.4, R + 0.01);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(new THREE.SphereGeometry(0.035, 6, 4), copper, Math.cos(a) * 0.46, 1.4 + Math.sin(a) * 0.46, R + 0.08);
  }
  add(new THREE.BoxGeometry(0.08, 0.3, 0.08), copper, 0.62, 1.1, R - 0.25); // handle
  // Dials around the body.
  const dials = [];
  for (const [ang, y] of [[1.1, 1.9], [-1.1, 1.9], [1.9, 1.0], [-1.9, 1.0]]) {
    const x = Math.sin(ang) * (R + 0.02);
    const z = Math.cos(ang) * (R + 0.02);
    const face = add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), dial, x, y, z, Math.PI / 2, ang);
    face.rotation.order = 'YXZ';
    face.rotation.set(Math.PI / 2, ang, 0);
    dials.push(face);
  }
  // Pipes up the back.
  for (const ang of [Math.PI - 0.5, Math.PI, Math.PI + 0.5]) {
    add(new THREE.CylinderGeometry(0.04, 0.04, H + 0.3, 8), copper, Math.sin(ang) * (R + 0.07), 0.3 + H / 2, Math.cos(ang) * (R + 0.07));
  }

  const glow = new THREE.PointLight(0x4ff0dc, 4, 6, 2);
  glow.position.set(0, 1.4, R + 0.6);
  group.add(glow);

  let t = 0;
  return {
    group,
    position: group.position,
    /** Where the traveller steps out: in front of the door, just outside travel range. */
    exit: { x: BOOTH[0] + FACING.x * 2.7, z: BOOTH[1] + FACING.y * 2.7, facing: [FACING.x, FACING.y] },
    radius: R + 0.35,
    update(dt) {
      t += dt;
      const pulse = 0.75 + Math.sin(t * 2.4) * 0.25;
      glass.emissiveIntensity = 0.6 + pulse * 0.6;
      glow.intensity = 2.5 + pulse * 2;
      finial.scale.setScalar(0.9 + pulse * 0.2);
      dial.emissiveIntensity = 1.1 + Math.sin(t * 13) * 0.15 + Math.sin(t * 7.3) * 0.15;
      porthole.rotation.z = t * 0.3;
    },
  };
}
