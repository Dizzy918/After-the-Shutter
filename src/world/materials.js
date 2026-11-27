// Flat grey-box materials for 1926. Textures replace these colours in the art pass (Phase 6).
import * as THREE from 'three';

const std = (color, roughness = 0.85, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function createPastMaterials() {
  return {
    cobbles: std(0x3b3e43, 0.55),
    granite: std(0x5d6064, 0.8),
    brickSoot: std(0x5b4b3d),
    brickRed: std(0x6a3127),
    brickTerrace: std(0x4b3f37),
    roof: std(0x272b31, 0.7),
    timber: std(0x3b2a1d),
    timberLight: std(0x6b5236),
    crate: std(0x7a6040),
    iron: std(0x23272c, 0.5, 0.6),
    paintGreen: std(0x2f4a3a, 0.6),
    paintRed: std(0x8a2a22, 0.6),
    paintSign: std(0x8a8270, 0.9),
    brass: std(0x9a7a3a, 0.35, 0.8),
    sacks: std(0x9a8f78, 1),
    chalk: std(0xd8d4c8, 1),
    water: std(0x1b2729, 0.18, 0.2),
    windowLit: new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissive: 0xffa040, emissiveIntensity: 1.6, roughness: 0.4 }),
    windowDark: std(0x161b22, 0.25, 0.3),
  };
}

/** Bright, clean, saturated present-day palette (sky blue, white, sandstone, leaf green, glass teal). */
export function createPresentMaterials() {
  return {
    paving: std(0xcdbf9f, 0.8),
    deck: std(0xa3794c, 0.75),
    stone: std(0xb9b4a8, 0.8),
    water: std(0x2c6a80, 0.12, 0.25),
    steel: std(0x9aa4ac, 0.35, 0.8),
    railGlass: std(0xcfeaf2, 0.05, 0.1, { transparent: true, opacity: 0.32, depthWrite: false }),
    craneRed: std(0xb43a2c, 0.5, 0.3),
    gold: std(0xd4af37, 0.3, 0.9),
    brickClean: std(0xcaa572, 0.85),
    brickPub: std(0x9c4a38, 0.8),
    navy: std(0x1f2d4a, 0.55),
    cream: std(0xefe6d2, 0.85),
    mint: std(0xa8d5c2, 0.85),
    pink: std(0xe8b4b0, 0.85),
    butter: std(0xf0d890, 0.85),
    slate: std(0x3a4048, 0.6),
    glass: std(0x5f9fb8, 0.12, 0.6),
    towerGlass: std(0x78b4d4, 0.1, 0.75),
    awningRed: std(0xd2493c, 0.8),
    awningTeal: std(0x2a9d8f, 0.8),
    white: std(0xf4f4f0, 0.5),
    leaf: std(0x5d9e48, 0.9),
    trunk: std(0x6b4a30, 0.9),
    timber: std(0xa77d50, 0.7),
    planter: std(0xbdb5a4, 0.85),
    umbrella: std(0xf3efe2, 0.8),
  };
}
