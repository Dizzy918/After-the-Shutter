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

export const PRESENT_SKY_COLOR = 0xa6c0d4; // a soft, slightly hazy London blue

/**
 * Present: clear blue sky, strong warm sun with soft shadows, light far fog.
 * @param {THREE.Scene} scene
 */
export function createPresentLighting(scene) {
  const group = new THREE.Group();
  group.name = 'present-lighting';

  scene.background = new THREE.Color(PRESENT_SKY_COLOR);
  scene.fog = new THREE.Fog(0xc2ccd4, 70, 260);

  group.add(new THREE.HemisphereLight(0xd4e0ea, 0x8a8278, 1.4));

  // The sun from the south (+Z), high and warm: the only shadow caster.
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
  sun.position.set(18, 38, 26);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera;
  s.left = -34; s.right = 34; s.top = 34; s.bottom = -34;
  s.near = 5; s.far = 100;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3; // soft penumbra (PCF)
  group.add(sun, sun.target);

  scene.add(group);
  return { group, sun };
}
