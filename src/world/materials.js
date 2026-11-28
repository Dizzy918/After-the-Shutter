// Materials for both worlds. Flat colours are the placeholders; materials with
// a `tex(...)` entry get the assets teammate's seamless texture (world-space UVs,
// one repeat per `tile` metres, see builder.js) once the file exists.
import * as THREE from 'three';
import { vertexColourMaterial } from '../core/models.js';

/**
 * Attach texture info: file in assets/textures, metres per repeat, tint (multiplies the texture).
 * surface: bump = relief depth from the texture itself; wet = roughness from the texture
 * (bright stone stays rough, dark gaps and puddles shine).
 */
const tex = (mat, file, tile, tint = 0xffffff, scroll = 0, surface = {}) => {
  mat.userData = { texture: `assets/textures/${file}`, tile, tint, scroll, ...surface };
  return mat;
};

const std = (color, roughness = 0.85, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function createPastMaterials() {
  return {
    // Wet after rain: low roughness in the gaps, lamp highlights and reflections.
    cobbles: tex(std(0x3b3e43, 0.95), 'cobbles_wet_1926.jpg', 3, 0xffffff, 0, { bump: 3, wet: true }),
    granite: tex(std(0x5d6064, 0.9), 'granite_quay.jpg', 3, 0xffffff, 0, { bump: 2, wet: true }),
    brickSoot: tex(std(0x5b4b3d), 'brick_soot_1926.jpg', 3, 0xffffff, 0, { bump: 2.5 }),
    brickRed: tex(std(0x6a3127), 'brick_red_1926.jpg', 3, 0xffffff, 0, { bump: 2.5 }),
    brickTerrace: tex(std(0x4b3f37), 'brick_soot_1926.jpg', 3, 0xc8b8a8, 0, { bump: 2.5 }),
    roof: std(0x272b31, 0.7),
    timber: tex(std(0x3b2a1d), 'timber_dock.jpg', 2.5, 0xffffff, 0, { bump: 1.5 }),
    timberLight: tex(std(0x6b5236), 'timber_dock.jpg', 2.5, 0xe0c8a8),
    crate: tex(std(0x7a6040), 'crate_wood.jpg', 1, 0xd8c8b0),
    iron: std(0x23272c, 0.5, 0.6),
    paintGreen: std(0x2f4a3a, 0.6),
    paintRed: std(0x8a2a22, 0.6),
    paintSign: std(0x8a8270, 0.9),
    brass: std(0x9a7a3a, 0.35, 0.8),
    sacks: std(0x9a8f78, 1),
    chalk: std(0x8f8b82, 1), // dull chalk, so the pose mark reads as a scrawl, not a UI marker
    water: tex(std(0x1b2729, 0.18, 0.2), 'water_thames.jpg', 8, 0x9aa8a8, 0.012),
    // Gaslit windows: warm and glowing but not blown out to white; a dimmer
    // variant (a lamp at the back of the room) for variety. Frames are dark wood.
    windowLit: new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissive: 0xff9338, emissiveIntensity: 0.95, roughness: 0.4 }),
    windowLitDim: new THREE.MeshStandardMaterial({ color: 0x1e1308, emissive: 0xd8742a, emissiveIntensity: 0.55, roughness: 0.4 }),
    windowDark: std(0x161b22, 0.25, 0.3),
    windowFrame: std(0x231a13, 0.8),
    models: vertexColourMaterial,
  };
}

/** Bright, clean, saturated present-day palette (sky blue, white, sandstone, leaf green, glass teal). */
export function createPresentMaterials() {
  return {
    paving: tex(std(0xcdbf9f, 0.8), 'paving_modern.jpg', 2, 0xf4ece0, 0, { bump: 1 }), // ~0.5 m slabs
    deck: tex(std(0xa3794c, 0.75), 'timber_dock.jpg', 2.5, 0xffe0c0),
    stone: std(0xb9b4a8, 0.8),
    water: tex(std(0x2c6a80, 0.12, 0.25), 'water_thames.jpg', 10, 0x8ad0e0, 0.015),
    steel: std(0x9aa4ac, 0.35, 0.8),
    railGlass: std(0xcfeaf2, 0.05, 0.1, { transparent: true, opacity: 0.32, depthWrite: false }),
    craneRed: std(0xb43a2c, 0.5, 0.3),
    gold: std(0xd4af37, 0.3, 0.9),
    brickClean: tex(std(0xcaa572, 0.85), 'brick_clean_modern.jpg', 3),
    brickPub: tex(std(0x9c4a38, 0.8), 'brick_red_1926.jpg', 3, 0xffd8c8),
    navy: std(0x1f2d4a, 0.55),
    cream: std(0xefe6d2, 0.85),
    mint: std(0xa8d5c2, 0.85),
    pink: std(0xe8b4b0, 0.85),
    butter: std(0xf0d890, 0.85),
    slate: std(0x3a4048, 0.6),
    glass: std(0x5f9fb8, 0.12, 0.6),
    towerGlass: tex(std(0x78b4d4, 0.1, 0.75), 'glass_facade.jpg', 3),
    awningRed: std(0xd2493c, 0.8),
    awningTeal: std(0x2a9d8f, 0.8),
    white: std(0xf4f4f0, 0.5),
    leaf: std(0x5d9e48, 0.9),
    trunk: std(0x6b4a30, 0.9),
    timber: std(0xa77d50, 0.7),
    planter: std(0xbdb5a4, 0.85),
    umbrella: std(0xf3efe2, 0.8),
    models: vertexColourMaterial,
  };
}

/**
 * Load the textures for every material that has one and whose file exists.
 * No-op under Node (tests). Returns the scrolling materials (water) for update().
 * @param {Record<string, THREE.Material>} mats
 * @param {{ has: (p: string) => boolean, url: (p: string) => string }} assets
 */
export function applyTextures(mats, assets) {
  const scrolling = [];
  if (typeof document === 'undefined' || !assets) return scrolling;
  const loader = new THREE.TextureLoader();
  for (const mat of Object.values(mats)) {
    const info = mat.userData;
    if (!info?.texture || !assets.has(info.texture)) continue;
    const map = loader.load(assets.url(info.texture));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    mat.map = map;
    mat.color.set(info.tint);
    if (info.bump) {
      mat.bumpMap = map;
      mat.bumpScale = info.bump;
    }
    if (info.wet) mat.roughnessMap = map;
    mat.needsUpdate = true;
    if (info.scroll) scrolling.push(mat);
  }
  return scrolling;
}

/** Slowly drift scrolling textures (the river). */
export function scrollTextures(list, dt) {
  for (const m of list) {
    m.map.offset.x += m.userData.scroll * dt;
    m.map.offset.y += m.userData.scroll * 0.4 * dt;
  }
}
