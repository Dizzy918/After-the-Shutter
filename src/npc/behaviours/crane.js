// The lever (#10): the hanging crate falls and smashes at (−4.5, 4), right in
// front of the photographer's lens. Splinters, a debris pile, a gasp.
import * as THREE from 'three';
import { CRANE, CRATE_LANDING } from '../../world/layout.js';

const CRATE_HALF = 0.6;

/** @param {any} ctx cast context */
export function createCraneDrop(ctx) {
  const load = ctx.world.dynamic.craneLoad;
  const crate = load.children.find((m) => m.name.endsWith(':crate'));
  crate.matrixAutoUpdate = true; // StaticBuilder freezes meshes; this one falls
  const debris = buildDebris(ctx.world.materials.crate);
  ctx.world.scene.add(debris);
  let state = null;

  return {
    drop() {
      // Beat: look up at the falling crate, slow-motion as it hits.
      ctx.game.cameraRig?.lookAt({ x: CRATE_LANDING[0], y: 3.5, z: CRATE_LANDING[1] }, 2.6);
      ctx.cast.later(0.75, () => (ctx.game.slowMo = 0.9));
      if (state) return;
      state = { v: 0, landed: false };
    },
    update(dt) {
      if (!state || state.landed) return;
      state.v += 9.8 * dt;
      crate.position.y -= state.v * dt;
      if (CRANE.crateY + crate.position.y - CRATE_HALF <= 0) {
        state.landed = true;
        ctx.game.audio?.sfx('crate_smash', { at: { x: CRATE_LANDING[0], y: 0.5, z: CRATE_LANDING[1] }, ref: 12 });
        ctx.game.cameraRig?.shake(0.35, 0.6, { x: CRATE_LANDING[0], z: CRATE_LANDING[1] });
        crate.visible = false;
        debris.visible = true;
        const at = { x: CRATE_LANDING[0], y: 0.4, z: CRATE_LANDING[1] };
        ctx.particles.burst(at, { count: 70, colour: 0x8a6a44, speed: 4.5, up: 4.5, life: 1.4, size: 0.12, spread: 0.8 });
        ctx.particles.burst(at, { count: 25, colour: 0x9a948a, speed: 1.4, up: 1.6, life: 1.2, size: 0.25, gravity: 1.5 });
        ctx.crowd.startle(CRATE_LANDING[0], CRATE_LANDING[1]);
        ctx.cast.shake?.(0.35);
      }
    },
    reset() {
      state = null;
      crate.position.y = 0;
      crate.visible = true;
      debris.visible = false;
    },
  };
}

/** A small pile of broken planks (shown after the smash). */
function buildDebris(material) {
  const g = new THREE.Group();
  g.name = 'crate_debris';
  g.visible = false;
  let seed = 3;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 9; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.9 + rnd() * 0.4, 0.05, 0.14), material);
    const a = rnd() * Math.PI * 2;
    const r = rnd() * 1.1;
    plank.position.set(CRATE_LANDING[0] + Math.cos(a) * r, 0.03 + i * 0.012, CRATE_LANDING[1] + Math.sin(a) * r);
    plank.rotation.set((rnd() - 0.5) * 0.3, rnd() * Math.PI, (rnd() - 0.5) * 0.3);
    plank.castShadow = plank.receiveShadow = true;
    g.add(plank);
  }
  return g;
}
