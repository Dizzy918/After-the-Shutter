// The traveller's brass goggles, pushed up on the forehead: two brass-rimmed
// round lenses of smoked glass, a bridge and a leather strap round the head.
// Shared by the player, the goggle-wearing tourists and the bronze statues.
// Placed in the human model's space (before attaching to the Head bone).
import * as THREE from 'three';
import { riggedModel } from '../core/models.js';
import { attachToHead } from './placeholders.js';

const brass = new THREE.MeshStandardMaterial({ color: 0xb08a48, metalness: 0.85, roughness: 0.32 });
const smoked = new THREE.MeshStandardMaterial({ color: 0x2a2014, metalness: 0.5, roughness: 0.06 });
const leather = new THREE.MeshStandardMaterial({ color: 0x3a2616, roughness: 0.75 });
const rimGeo = new THREE.CylinderGeometry(0.04, 0.044, 0.04, 18).rotateX(Math.PI / 2);
const lensGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.042, 18).rotateX(Math.PI / 2);
const bridgeGeo = new THREE.BoxGeometry(0.026, 0.012, 0.014);
const bandGeo = new THREE.TorusGeometry(0.098, 0.009, 6, 28).rotateX(Math.PI / 2);

/**
 * @param {{ metal?: THREE.Material, strap?: THREE.Material, shadows?: boolean }} [o]
 *   metal/strap: e.g. bronze for a statue (the lenses stay dark glass)
 * @returns {THREE.Group}
 */
export function buildGoggles(o = {}) {
  const gog = new THREE.Group();
  gog.name = 'goggles';
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(rimGeo, o.metal ?? brass);
    rim.position.set(side * 0.05, 0, 0.012);
    const lens = new THREE.Mesh(lensGeo, smoked);
    lens.position.set(side * 0.05, 0, 0.014);
    gog.add(rim, lens);
  }
  gog.add(new THREE.Mesh(bridgeGeo, o.metal ?? brass));
  const band = new THREE.Mesh(bandGeo, o.strap ?? leather);
  band.scale.set(1, 1, 1.12);
  band.position.set(0, -0.005, -0.09);
  gog.add(band);
  gog.rotation.x = -0.35; // tipped up onto the forehead
  gog.position.set(0, 1.675, 0.125);
  const shadows = o.shadows ?? true;
  gog.traverse((m) => { if (m.isMesh) m.castShadow = shadows; });
  return gog;
}

/** Head-bone-local placement measured on the 'human' model (the traveller's). */
let headLocal = null;
function referencePlacement() {
  if (headLocal) return headLocal;
  const ref = riggedModel('human');
  if (!ref) return null;
  const holder = new THREE.Group();
  holder.add(ref.object);
  const gog = buildGoggles();
  attachToHead(holder, ref, gog);
  headLocal = { p: gog.position.clone(), q: gog.quaternion.clone(), s: gog.scale.clone() };
  return headLocal;
}

/**
 * Put goggles on any of the human rigs, sitting on its own head: the same
 * head-bone-local placement as on the traveller, so shorter models and
 * different heads don't end up with a floating halo.
 * @param {{ object: THREE.Object3D }} rig
 * @param {Parameters<typeof buildGoggles>[0]} [o]
 * @returns {THREE.Group | null}
 */
export function wearGoggles(rig, o) {
  const head = rig.object.getObjectByName('Head');
  const place = referencePlacement();
  if (!head || !place) return null;
  const gog = buildGoggles(o);
  head.add(gog);
  gog.position.copy(place.p);
  gog.quaternion.copy(place.q);
  gog.scale.copy(place.s);
  return gog;
}
