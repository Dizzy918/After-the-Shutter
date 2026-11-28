// Soft cones of gaslight hanging in the 1926 fog under every lamp. One merged
// mesh, one draw call, no shadows: an additive shell that is brightest near
// the lantern and at its centre line, fading towards the ground and its edges.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GAS_LAMPS, LAMP_HEIGHT } from './layout.js';

const VERT = /* glsl */ `
  attribute float aDown;
  varying float vDown;
  varying float vFacing;
  varying float vDepth;
  void main() {
    vDown = aDown;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    // 1 where the shell faces the camera (looking through the middle of the cone), 0 at its silhouette.
    vFacing = abs(dot(n, normalize(-mvPosition.xyz)));
    vDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  varying float vDown;
  varying float vFacing;
  varying float vDepth;
  void main() {
    // Brightest by the lantern, gone well before the ground; soft at the silhouette.
    float a = pow(clamp(1.0 - vDown * 1.15, 0.0, 1.0), 2.2) * pow(vFacing, 2.5) * uStrength;
    // Additive light must not pick up the fog colour: fade it out with distance
    // instead, and when the camera is almost inside a cone.
    a *= exp(-vDepth * 0.045) * smoothstep(1.5, 5.0, vDepth);
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

/**
 * @param {{ strength?: number, radius?: number }} [opts]
 * @returns {THREE.Mesh}
 */
export function buildLampHaze(opts = {}) {
  const radius = opts.radius ?? 2.1;
  const top = LAMP_HEIGHT - 0.1;
  const parts = GAS_LAMPS.map(([x, z]) => {
    const g = new THREE.CylinderGeometry(0.18, radius, top, 20, 6, true);
    // 0 at the lantern, 1 at the ground.
    const p = g.attributes.position;
    const down = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) down[i] = 1 - (p.getY(i) + top / 2) / top;
    g.setAttribute('aDown', new THREE.BufferAttribute(down, 1));
    g.translate(x, top / 2, z);
    return g;
  });
  const geo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uColor: { value: new THREE.Color(0xffa850) }, uStrength: { value: opts.strength ?? 0.22 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'lamp-haze';
  mesh.renderOrder = 2;
  return mesh;
}
