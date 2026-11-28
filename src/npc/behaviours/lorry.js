// The lorry rolls backwards off the quay into the Thames (~3 s, big splash).
// Triggered by the handbrake (#6) or by strikers pushing it after the whistle.
import { LORRY, QUAY } from '../../world/layout.js';

const ROLL_END = 1.4; // s: rolling on the cobbles
const TIP_END = 2.4; // s: over the edge
const SINK_HIDE = 6;

/** @param {any} ctx cast context */
export function createLorry(ctx) {
  const lorry = ctx.world.dynamic.lorry;
  let state = null;

  return {
    get rolling() {
      return !!state;
    },
    /** @param {'handbrake'|'push'} cause */
    roll(cause) {
      // Beat: watch the lorry go over the edge; slow-motion for the splash.
      ctx.game.cameraRig?.lookAt({ x: LORRY.x, y: 1, z: QUAY.z - 1 }, 3.6);
      ctx.cast.later(2.2, () => (ctx.game.slowMo = 1));
      if (state) return;
      state = { t: 0, splashed: false, cause };
      ctx.world.colliders.setEnabled('lorry', false);
      ctx.cast.driverJumpsClear();
    },
    update(dt) {
      if (!state) return;
      state.t += dt;
      const t = state.t;
      const z0 = lorry.position.z;
      if (t < ROLL_END) {
        lorry.position.z = LORRY.z - 1.53 * t * t;
      } else if (t < TIP_END) {
        const s = t - ROLL_END;
        lorry.position.z = LORRY.z - 3 - 2.5 * s;
        lorry.position.y = -2.4 * s * s;
        lorry.rotation.x = -0.9 * s;
      } else {
        lorry.position.y = Math.max(-5, lorry.position.y - 0.45 * dt);
        lorry.rotation.x += (-0.35 - lorry.rotation.x) * (1 - Math.exp(-2 * dt));
        if (t > SINK_HIDE) lorry.visible = false;
      }
      // Wheels roll with the lorry (it moves backwards, towards -z).
      const R = lorry.userData.wheelRadius;
      if (R) for (const w of lorry.userData.wheels) w.rotation.x += (lorry.position.z - z0) / R;
      if (!state.splashed && t >= TIP_END - 0.25) {
        state.splashed = true;
        ctx.game.audio?.sfx('splash_big', { at: { x: LORRY.x, y: QUAY.waterY, z: QUAY.z - 1.6 }, ref: 12 });
        ctx.game.cameraRig?.shake(0.25, 0.7, { x: LORRY.x, z: QUAY.z });
        const at = { x: LORRY.x, y: QUAY.waterY + 0.2, z: QUAY.z - 1.6 };
        ctx.particles.burst(at, { count: 90, colour: 0xdbe6ec, speed: 3.2, up: 7.5, life: 1.5, size: 0.16, spread: 2 });
        ctx.particles.burst(at, { count: 30, colour: 0x8fa6ad, speed: 1.5, up: 3, life: 1.1, size: 0.22, spread: 2.5 });
        ctx.crowd.cheer(4);
      }
    },
    reset() {
      state = null;
      for (const w of lorry.userData.wheels ?? []) w.rotation.x = 0;
    },
  };
}
