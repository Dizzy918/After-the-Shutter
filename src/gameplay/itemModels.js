// Small item models: the glTF from public/assets/models when it loaded, otherwise
// built from primitives. Every model is centred on the ground contact point.
import * as THREE from 'three';
import { hasModel, modelGeometry } from '../core/models.js';

/** Item id → model file (MANIFEST.md); all are base-origin, metres. */
const ITEM_MODEL = { ball: 'ball', notes: 'notes', whistle: 'whistle', key: 'key', gin: 'gin_bottle' };
/** Vertex-coloured materials for the glTF items: matte, and a light sheen for brass/iron. */
const MODEL_MAT = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.35 }),
};
const METAL_ITEMS = new Set(['whistle', 'key']);

const M = {
  leather: new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.7 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xe8dfc8, roughness: 0.95 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.9 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc8a04a, metalness: 0.85, roughness: 0.3 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x4a4e54, metalness: 0.7, roughness: 0.45 }),
  bottle: new THREE.MeshStandardMaterial({ color: 0x8fb8a0, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.8 }),
  label: new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.9 }),
  cork: new THREE.MeshStandardMaterial({ color: 0x9a7a50, roughness: 0.9 }),
};

/** @param {string} itemId @returns {THREE.Group} */
export function makeItemMesh(itemId) {
  const g = new THREE.Group();
  g.name = `item:${itemId}`;
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const file = ITEM_MODEL[itemId];
  const geo = file && hasModel(file) ? modelGeometry(file) : null;
  if (geo) {
    const m = add(geo, METAL_ITEMS.has(itemId) ? MODEL_MAT.metal : MODEL_MAT.matte);
    if (itemId === 'notes') m.rotation.y = 0.3;
    return g;
  }
  switch (itemId) {
    case 'ball':
      add(new THREE.IcosahedronGeometry(0.12, 1), M.leather, 0, 0.12, 0);
      break;
    case 'notes':
      add(new THREE.BoxGeometry(0.22, 0.025, 0.3), M.paper, 0, 0.015, 0, 0, 0.3);
      add(new THREE.BoxGeometry(0.15, 0.004, 0.02), M.ink, 0, 0.03, -0.05, 0, 0.3);
      add(new THREE.BoxGeometry(0.15, 0.004, 0.02), M.ink, 0.01, 0.03, 0.03, 0, 0.3);
      break;
    case 'whistle':
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), M.brass, 0, 0.03, 0, 0, 0, Math.PI / 2);
      add(new THREE.SphereGeometry(0.04, 10, 8), M.brass, 0.05, 0.04, 0);
      add(new THREE.TorusGeometry(0.08, 0.006, 4, 16), M.brass, -0.08, 0.008, 0, Math.PI / 2);
      break;
    case 'key':
      add(new THREE.TorusGeometry(0.04, 0.012, 6, 14), M.iron, -0.07, 0.012, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(0.14, 0.02, 0.02), M.iron, 0.03, 0.012, 0);
      add(new THREE.BoxGeometry(0.02, 0.02, 0.05), M.iron, 0.09, 0.012, 0.03);
      break;
    case 'gin':
      add(new THREE.CylinderGeometry(0.06, 0.065, 0.22, 12), M.bottle, 0, 0.11, 0);
      add(new THREE.CylinderGeometry(0.022, 0.05, 0.08, 10), M.bottle, 0, 0.26, 0);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), M.cork, 0, 0.31, 0);
      add(new THREE.CylinderGeometry(0.062, 0.062, 0.09, 12, 1, true), M.label, 0, 0.1, 0);
      break;
    default:
      add(new THREE.BoxGeometry(0.15, 0.15, 0.15), M.paper, 0, 0.075, 0);
  }
  return g;
}

/** Brighten an item model to show it is the current pickup target. */
export function setItemHighlight(mesh, on) {
  mesh.traverse((o) => {
    if (!o.isMesh) return;
    if (on && !o.userData.baseMaterial) {
      o.userData.baseMaterial = o.material;
      o.material = o.material.clone();
      o.material.emissive = new THREE.Color(0xffd27a);
      o.material.emissiveIntensity = 0.45;
    } else if (!on && o.userData.baseMaterial) {
      o.material.dispose();
      o.material = o.userData.baseMaterial;
      delete o.userData.baseMaterial;
    }
  });
}
