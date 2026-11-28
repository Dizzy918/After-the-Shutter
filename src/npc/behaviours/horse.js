// Duchess, tied to her post. The dog barking makes her rear. Untied (#15) at
// any moment while or after the dog barks, she bolts through the police line,
// scattering constables and strikers.
import { HORSE_BOLT } from '../../world/layout.js';

const GALLOP = 8.5;
const KNOCK_RADIUS = 1.9;
const SCATTER_RADIUS = 3;

/** @param {any} ctx cast context */
export function createHorse(ctx) {
  const npc = ctx.npcs.horse;
  let untied = false;
  let barkedAt = false;
  let bolting = false;
  let rearCooldown = 0;

  function bolt() {
    if (bolting || !npc) return;
    bolting = true;
    // Beat: the horse rears and breaks free.
    ctx.game.cameraRig?.lookAt({ x: npc.position.x, y: 1.6, z: npc.position.z }, 2.2);
    ctx.game.slowMo = 0.7;
    if (npc.collider) npc.collider.enabled = false;
    npc.play('rear', 0.9, 'idle');
    ctx.game.audio?.sfx('horse_whinny', { at: npc.object, ref: 7 });
    ctx.cast.later(0.6, () => {
      ctx.game.audio?.loop('horse_gallop_loop', true, 1, npc.object);
      npc.goTo(HORSE_BOLT.slice(1), {
        speed: GALLOP,
        anim: 'gallop',
        onArrive: () => {
          npc.play('idle');
          ctx.game.audio?.loop('horse_gallop_loop', false);
        },
      });
    });
  }

  return {
    get bolting() {
      return bolting;
    },
    dogBarked() {
      barkedAt = true;
      if (untied) bolt();
      else if (rearCooldown <= 0 && npc) {
        rearCooldown = 2.4;
        npc.play('rear', 1.2);
        ctx.game.audio?.sfx('horse_whinny', { minGap: 2, volume: 0.8, at: npc.object, ref: 7 });
      }
    },
    untie() {
      untied = true;
      if (barkedAt) bolt();
    },
    update(dt) {
      rearCooldown -= dt;
      if (!bolting || !npc?.moving) return;
      const hp = npc.position;
      for (const o of ctx.police.officers()) {
        const n = o.npc;
        const dx = n.position.x - hp.x;
        const dz = n.position.z - hp.z;
        const d = Math.hypot(dx, dz);
        if (d < KNOCK_RADIUS) ctx.police.knock(n, d > 1e-3 ? dx / d : 1, d > 1e-3 ? dz / d : 0);
      }
      ctx.crowd.scatterFrom(hp.x, hp.z, SCATTER_RADIUS);
    },
    reset() {
      untied = false;
      barkedAt = false;
      bolting = false;
      rearCooldown = 0;
    },
  };
}
