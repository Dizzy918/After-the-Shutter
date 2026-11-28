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
    cobbles: tex(std(0x3b3e43, 0.95), 'cobbles_wet_1926.jpg', 3, 0xffffff, 0, { normal: 'cobbles_wet_1926_normal.jpg', normalScale: 0.95, wet: true }),
    granite: tex(std(0x5d6064, 0.9), 'granite_quay.jpg', 3, 0xffffff, 0, { normal: 'granite_quay_normal.jpg', normalScale: 1.1, wet: true }),
    brickSoot: tex(std(0x5b4b3d), 'brick_soot_1926.jpg', 3, 0xffffff, 0, { normal: 'brick_soot_1926_normal.jpg', normalScale: 1.2 }),
    brickRed: tex(std(0x6a3127), 'brick_red_1926.jpg', 3, 0xffffff, 0, { normal: 'brick_red_1926_normal.jpg', normalScale: 1.2 }),
    brickTerrace: tex(std(0x4b3f37), 'brick_soot_1926.jpg', 3, 0xc8b8a8, 0, { normal: 'brick_soot_1926_normal.jpg', normalScale: 1.2 }),
    roof: std(0x272b31, 0.7),
    // Welsh slate (CC0 ambientCG RoofingTiles003); slateZ = the same for ridges along Z.
    slate: tex(std(0x3a3f45, 0.8), 'roof_slate_1926.jpg', 2.4, 0x7c8288, 0, { normal: 'roof_slate_1926_normal.jpg', rough: 'roof_slate_1926_rough.jpg', wet: false }),
    slateZ: tex(std(0x3a3f45, 0.8), 'roof_slate_1926.jpg', 2.4, 0x7c8288, 0, { normal: 'roof_slate_1926_normal.jpg', rough: 'roof_slate_1926_rough.jpg', rotate: true }),
    ridge: std(0x24272b, 0.6),
    stone: tex(std(0x77736a, 0.9), 'granite_quay.jpg', 2, 0xa8a296, 0, { normal: 'granite_quay_normal.jpg', normalScale: 0.9 }),
    plinth: std(0x2a2724, 0.9),
    pot: std(0x6e4030, 0.85),
    doorBlack: std(0x141618, 0.45),
    doorBlue: std(0x1c2836, 0.45),
    timber: tex(std(0x3b2a1d), 'timber_dock.jpg', 2.5, 0xffffff, 0, { normal: 'timber_dock_normal.jpg', normalScale: 1 }),
    timberLight: tex(std(0x6b5236), 'timber_dock.jpg', 2.5, 0xe0c8a8),
    crate: tex(std(0x7a6040), 'crate_wood.jpg', 1, 0xd8c8b0, 0, { normal: 'crate_wood_normal.jpg', normalScale: 0.8 }),
    iron: std(0x23272c, 0.5, 0.6),
    paintGreen: std(0x2f4a3a, 0.6),
    paintRed: std(0x8a2a22, 0.6),
    tyre: std(0x141416, 0.88),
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

/**
 * Today's riverside, as it really looks: grey granite slab paving, London stock
 * and clean red brick, pale concrete render, glass curtain walls reflecting the
 * sky, muted paint. Textures with a normal (and sometimes roughness) map are
 * CC0 from ambientCG (docs/ASSETS.md §6). Tiles are real sizes in metres.
 */
let paintTex = null;
/**
 * Weathered paint on old steel (tiling, world-UV 2 m): mottled fading, darker
 * drips running down, rust freckles and a seam with rivets every 0.5 m.
 */
function paintedSteel(mat) {
  if (typeof document === 'undefined') return mat;
  if (!paintTex) {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#e8e4e0';
    g.fillRect(0, 0, S, S);
    // Draw with wrap-around so the tile has no seams.
    const wrap = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
    for (let i = 0; i < 60; i++) {
      const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 90, a = 0.05 + rnd() * 0.08;
      const light = rnd() < 0.5;
      wrap((dx, dy) => {
        const grd = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        grd.addColorStop(0, light ? `rgba(255,250,240,${a})` : `rgba(60,40,35,${a})`);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd;
        g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 40; i++) {
      const x = rnd() * S, y = rnd() * S, len = 40 + rnd() * 160, w = 1 + rnd() * 3;
      wrap((dx, dy) => {
        const grd = g.createLinearGradient(0, y + dy, 0, y + dy + len);
        grd.addColorStop(0, 'rgba(70,40,30,0.28)');
        grd.addColorStop(1, 'rgba(70,40,30,0)');
        g.fillStyle = grd;
        g.fillRect(x + dx, y + dy, w, len);
      });
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd() * S, y = rnd() * S, r = 1 + rnd() * 4;
      g.fillStyle = `rgba(${120 + rnd() * 40 | 0},${60 + rnd() * 20 | 0},30,${0.35 + rnd() * 0.4})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    // A horizontal plate seam with rivets.
    g.fillStyle = 'rgba(40,25,20,0.35)';
    g.fillRect(0, S / 2 - 2, S, 3);
    for (let x = S / 16; x < S; x += S / 4) {
      for (const y of [S / 2 - 12, S / 2 + 10]) {
        const grd = g.createRadialGradient(x - 1, y - 1, 0, x, y, 6);
        grd.addColorStop(0, 'rgba(255,240,230,0.5)');
        grd.addColorStop(0.6, 'rgba(120,70,60,0.4)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd;
        g.fillRect(x - 6, y - 6, 12, 12);
      }
    }
    paintTex = new THREE.CanvasTexture(c);
    paintTex.colorSpace = THREE.SRGBColorSpace;
    paintTex.wrapS = paintTex.wrapT = THREE.RepeatWrapping;
    paintTex.anisotropy = 4;
  }
  mat.map = paintTex;
  mat.userData.tile = 2;
  return mat;
}

let glassTex = null;
/** Reflection gradient for window panes (lighter sky at the top, darker street below, one soft streak). */
function glassTexture() {
  if (glassTex || typeof document === 'undefined') return glassTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 128);
  v.addColorStop(0, '#8d9ba6');
  v.addColorStop(0.55, '#5a6872');
  v.addColorStop(1, '#3a454d');
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 128);
  const d = g.createLinearGradient(0, 0, 64, 128);
  d.addColorStop(0.35, 'rgba(255,255,255,0)');
  d.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  d.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 128);
  glassTex = new THREE.CanvasTexture(c);
  glassTex.colorSpace = THREE.SRGBColorSpace;
  return glassTex;
}

export function createPresentMaterials() {
  const pbr = (name, extra = {}) => ({ normal: `${name}_normal.jpg`, ...extra });
  return {
    paving: tex(std(0xb4b0a8, 0.9), 'paving_slabs_modern.jpg', 3.5, 0xccc8c0, 0, pbr('paving_slabs_modern', { rough: 'paving_slabs_modern_rough.jpg', normalScale: 0.8 })),
    deck: tex(std(0x7d6650, 0.8), 'timber_dock.jpg', 2.5, 0xb8a48c),
    stone: tex(std(0xa8a49c, 0.85), 'render_concrete.jpg', 2.2, 0xb8b4aa, 0, pbr('render_concrete')),
    water: tex(std(0x2c4f5c, 0.12, 0.25), 'water_thames.jpg', 10, 0x7a9ea8, 0.015),
    steel: std(0x6e757b, 0.4, 0.8),
    railGlass: std(0xcfe2e6, 0.05, 0.1, { transparent: true, opacity: 0.28, depthWrite: false }),
    craneRed: paintedSteel(std(0x8a2e24, 0.6, 0.3)), // heritage crane in old oxide red, weathered
    gold: std(0xb8963a, 0.3, 0.9),
    brickClean: tex(std(0x7a4a3a, 0.85), 'brick_warehouse_modern.jpg', 1.3, 0xd8ccc4, 0, pbr('brick_warehouse_modern', { rough: 'brick_warehouse_modern_rough.jpg' })),
    stock: tex(std(0xc0a070, 0.85), 'brick_stock_modern.jpg', 2.4, 0xaca79e, 0, pbr('brick_stock_modern', { rough: 'brick_stock_modern_rough.jpg' })),
    stockGrey: tex(std(0x8c8478, 0.85), 'brick_stock_modern.jpg', 2.4, 0x8a867e, 0, pbr('brick_stock_modern', { rough: 'brick_stock_modern_rough.jpg' })),
    brickPub: tex(std(0x7c3e30, 0.8), 'brick_red_modern.jpg', 1.5, 0xe0d4cc, 0, pbr('brick_red_modern', { rough: 'brick_red_modern_rough.jpg' })),
    render: tex(std(0xddd8cc, 0.9), 'render_concrete.jpg', 2.2, 0xf0ebe0, 0, pbr('render_concrete', { rough: 'render_concrete_rough.jpg' })),
    renderGrey: tex(std(0x9c9a94, 0.9), 'render_concrete.jpg', 2.2, 0xa8a69e, 0, pbr('render_concrete', { rough: 'render_concrete_rough.jpg' })),
    navy: std(0x1f2731, 0.55),
    slate: std(0x34383d, 0.6),
    // Window glass: a sky-to-street reflection gradient under the real environment reflection.
    glass: std(0xffffff, 0.07, 0.75, { map: glassTexture() }),
    windowFrame: std(0x3a3d40, 0.5, 0.6), // powder-coated aluminium (windowGrid adds frames when present)
    towerGlass: tex(std(0x7c8c98, 0.1, 0.85), 'glass_curtain.jpg', 26, 0xe8eef2, 0, pbr('glass_curtain', { rough: 'glass_curtain_rough.jpg', normalScale: 0.4 })),
    facadeBrick: tex(std(0x8a6a58, 0.8), 'facade_office_brick.jpg', 13, 0xd8d0c8, 0, pbr('facade_office_brick', { normalScale: 0.6 })),
    facadeConcrete: tex(std(0x8a8a88, 0.8), 'facade_office_concrete.jpg', 13, 0xd8d4cc, 0, pbr('facade_office_concrete', { normalScale: 0.6 })),
    awningRed: std(0x6e2a26, 0.85),
    awningTeal: std(0x2c3f3c, 0.85),
    white: std(0xe4e2dc, 0.5),
    leaf: std(0x3f5a30, 0.9),
    trunk: std(0x4e3b2c, 0.9),
    timber: std(0x7a6048, 0.75),
    planter: std(0x8e8a82, 0.85),
    corten: std(0x5e3420, 0.8),
    soil: std(0x2e2219, 1),
    umbrella: std(0xe6e0d0, 0.8),
    // Street details (world/presentDetails.js).
    cycleLane: std(0x6a2e28, 0.9),
    lineWhite: std(0xb8b6b0, 0.85),
    binBlack: std(0x16181a, 0.45, 0.4),
    iron: std(0x2a2c2e, 0.6, 0.6),
    rubber: std(0x121212, 0.9),
    bikeRed: std(0x8a2a26, 0.4, 0.5),
    bikeBlue: std(0x24486e, 0.4, 0.5),
    boatHull: std(0x23402e, 0.6),
    boatCabin: std(0xd8ccb0, 0.7),
    planterTerracotta: std(0x9a5a3e, 0.85),
    // Old names some dressing builders still use: calm versions of the old pastels.
    cream: tex(std(0xddd8cc, 0.9), 'render_concrete.jpg', 2.2, 0xf0ebe0, 0, pbr('render_concrete')),
    mint: std(0x8f9c94, 0.85),
    pink: std(0xb89a90, 0.85),
    butter: std(0xc8b48c, 0.85),
    models: vertexColourMaterial,
  };
}

/**
 * Specular anti-aliasing for wet, normal-mapped ground: where the normal varies
 * a lot inside one pixel (distant cobbles, mortar edges), widen the highlight
 * instead of letting single pixels flare. Without it the near-mirror gaps
 * sparkle like fireflies and bloom turns them into gold orbs.
 * @param {THREE.MeshStandardMaterial} mat
 */
function specularAA(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      {
        vec3 dn = fwidth(normal);
        float k = min(0.2, dot(dn, dn) * 3.0);
        roughnessFactor = sqrt(clamp(roughnessFactor * roughnessFactor + k, 0.0, 1.0));
        roughnessFactor = max(roughnessFactor, 0.2);
      }`,
    );
  };
  mat.customProgramCacheKey = () => 'specAA';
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
    if (info.wet) {
      mat.roughnessMap = map;
      specularAA(mat);
    }
    // Extra PBR maps (normal, roughness) next to the colour texture.
    const extra = (file, colour = false) => {
      const t = loader.load(assets.url(`assets/textures/${file}`));
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 4;
      if (info.rotate) t.rotation = Math.PI / 2;
      return t;
    };
    if (info.rotate) map.rotation = Math.PI / 2;
    if (info.normal && assets.has(`assets/textures/${info.normal}`)) {
      mat.normalMap = extra(info.normal);
      mat.normalScale.setScalar(info.normalScale ?? 1);
    }
    if (info.rough && assets.has(`assets/textures/${info.rough}`)) {
      mat.roughnessMap = extra(info.rough);
      mat.roughness = 1;
    }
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
