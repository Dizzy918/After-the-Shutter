// Painted skyline strips (ASSETS.md I11/I12) as far billboards across the
// river, behind the code-built silhouettes. Null when the image isn't there.
import * as THREE from 'three';

/**
 * @param {{ has: (p: string) => boolean, url: (p: string) => string } | null} assets
 * @param {string} file e.g. 'assets/images/skyline_1926.png'
 * @param {{ z: number, width: number, aspect: number, y?: number, tint?: number, opacity?: number, fog?: boolean }} o
 */
export function skylineStrip(assets, file, o) {
  if (typeof document === 'undefined' || !assets?.has(file)) return null;
  const map = new THREE.TextureLoader().load(assets.url(file));
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map,
    color: o.tint ?? 0xffffff,
    transparent: true,
    opacity: o.opacity ?? 1,
    fog: o.fog ?? false,
    depthWrite: false,
  });
  const h = o.width / o.aspect;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.width, h), mat);
  mesh.position.set(0, (o.y ?? 0) + h / 2, o.z);
  mesh.renderOrder = -1;
  mesh.name = 'skyline-strip';
  return mesh;
}
