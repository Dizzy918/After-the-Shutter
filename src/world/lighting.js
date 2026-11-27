// Light rigs and fog. Past: cold dusk, dense blue-grey fog, warm gas lamps.
// (The present rig arrives in Phase 2.)
import * as THREE from 'three';
import * as L from './layout.js';

export const PAST_FOG_COLOR = 0x46505a;

/**
 * @param {THREE.Scene} scene
 * @returns {{ group: THREE.Group, lamps: THREE.PointLight[], moon: THREE.DirectionalLight }}
 */
export function createPastLighting(scene) {
  const group = new THREE.Group();
  group.name = 'past-lighting';

  scene.background = new THREE.Color(PAST_FOG_COLOR);
  scene.fog = new THREE.FogExp2(PAST_FOG_COLOR, 0.034);

  group.add(new THREE.HemisphereLight(0x7d8ea3, 0x2a241f, 1.4));

  // Dim cold sky light from the north-west, the only shadow caster.
  const moon = new THREE.DirectionalLight(0xa8bdd6, 0.9);
  moon.position.set(-18, 30, -14);
  moon.target.position.set(0, 0, 2);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  const s = moon.shadow.camera;
  s.left = -30; s.right = 30; s.top = 30; s.bottom = -30;
  s.near = 5; s.far = 80;
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.03;
  group.add(moon, moon.target);

  // Gas lamps: warm point lights, no shadows.
  const lamps = L.GAS_LAMPS.map(([x, z]) => {
    const light = new THREE.PointLight(0xffa040, 16, 14, 2);
    light.position.set(x, L.LAMP_HEIGHT, z);
    group.add(light);
    return light;
  });

  scene.add(group);
  return { group, lamps, moon };
}
