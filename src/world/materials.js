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
