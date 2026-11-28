// Fixed signage from the assets teammate's art (ASSETS.md I7–I10), added only
// when the image exists: the 1926 pub's hanging sign and Marlowe's painted
// wall sign; today's gastropub fascia and the Marlowe Wharf flats sign.
import * as THREE from 'three';
import { signTexture } from './dressingKit.js';
import { PUB, WAREHOUSE } from './layout.js';

/**
 * @param {{ has: Function, url: Function } | null} assets
 * @param {string} file
 * @param {number} w
 * @param {number} h
 * @param {{ crop?: number[], cover?: number, transparent?: boolean, glow?: number }} [o]
 */
function plane(assets, file, w, h, o = {}) {
  if (!assets?.has(file)) return null;
  const map = signTexture(assets, file, '', { crop: o.crop, cover: o.cover });
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.8,
    transparent: !!o.transparent,
    alphaTest: o.transparent ? 0.4 : 0,
    side: o.transparent ? THREE.DoubleSide : THREE.FrontSide,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: o.glow ?? 0.15,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.name = file;
  return m;
}

/** @param {THREE.Object3D} root @param {any} assets */
export function addPastSigns(root, assets) {
  // The Drowned Anchor: hangs from a bracket off the pub's west wall, readable up and down the street.
  // Two single-sided planes back to back, so neither side reads mirrored.
  for (const yaw of [0, Math.PI]) {
    const pub = plane(assets, 'assets/images/sign_drowned_anchor.png', 1.5, 1.54, { transparent: true, glow: 0.35 });
    if (!pub) break;
    pub.material.side = THREE.FrontSide;
    pub.position.set(PUB.minX - 0.95, 4.3, PUB.door[1] + 2.2 + (yaw ? -0.01 : 0.01));
    pub.rotation.y = yaw;
    root.add(pub);
  }
  // "Marlowe & Sons" painted high on the warehouse's east wall, above the top row of windows.
  const marlowe = plane(assets, 'assets/images/sign_marlowe_1926.png', 5.1, 2.2, { glow: 0.12 });
  if (marlowe) {
    marlowe.position.set(WAREHOUSE.maxX + 0.12, WAREHOUSE.h - 1.3, (WAREHOUSE.door.minZ + WAREHOUSE.door.maxZ) / 2);
    marlowe.rotation.y = Math.PI / 2;
    root.add(marlowe);
  }
}

/** @param {THREE.Object3D} root @param {any} assets */
export function addPresentSigns(root, assets) {
  // The Anchor gastropub: the image is a whole shopfront; crop to its fascia.
  const pub = plane(assets, 'assets/images/sign_the_anchor_modern.png', 6, 0.7, { crop: [0.09, 0.18, 0.91, 0.4], cover: 6 / 0.7, glow: 0.3 });
  if (pub) {
    // Over the fascia's gold placeholder plate (present.js), in front of the navy band.
    pub.position.set(PUB.minX - 0.12, 3.3, PUB.door[1]);
    pub.rotation.y = -Math.PI / 2;
    root.add(pub);
  }
  // Marlowe Wharf flats: crop to the slate name sign; on the ground floor beside the entrance.
  const flats = plane(assets, 'assets/images/sign_marlowe_wharf.png', 3.5, 0.6, { crop: [0.22, 0.7, 0.79, 0.93], cover: 3.5 / 0.6, glow: 0.2 });
  if (flats) {
    flats.position.set(WAREHOUSE.maxX + 0.06, 2.2, WAREHOUSE.door.maxZ + 3.5);
    flats.rotation.y = Math.PI / 2;
    root.add(flats);
  }
}
