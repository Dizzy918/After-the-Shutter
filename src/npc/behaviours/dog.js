// Biscuit sleeps on the flour sacks. A ball landing within 15 m wakes him
// (dog_chased_ball): he chases it, sniffs, then runs barking at the horse —
// always ball → horse (GAME_DESIGN §8 chain notes).
import { DOG_BARK_SPOT } from '../../world/layout.js';

const WAKE_RADIUS = 15;
const SPEED = 6.5;

/** @param {any} ctx cast context */
export function createDog(ctx) {
  const npc = ctx.npcs.dog;
  const spawn = ctx.data.characters.characters.find((c) => c.id === 'dog').spawn;
  let mode = 'sleep';
  let dropT = 0;
  let barkT = 0;

  function runToHorse() {
    mode = 'toHorse';
    const path = ctx.cast.pathAround([npc.position.x, npc.position.z], DOG_BARK_SPOT);
    npc.goTo(path, {
      speed: SPEED,
      anim: 'run',
      onArrive: () => {
        mode = 'barking';
        npc.faceTowards(ctx.npcs.horse.position.x, ctx.npcs.horse.position.z);
        npc.play('bark');
        ctx.game.audio?.loop('dog_run_loop', false);
        ctx.game.audio?.sfx('dog_bark', { at: npc.object });
        ctx.horse.dogBarked();
      },
    });
  }

  return {
    get barking() {
      return mode === 'barking';
    },
    /** From worldItems.onLand: where a thrown item first touched down. */
    ballLanded(itemId, at) {
      if (itemId !== 'ball' || mode !== 'sleep' || !npc) return;
      if (Math.hypot(at.x - spawn[0], at.z - spawn[2]) > WAKE_RADIUS) return;
      ctx.game.flags.set('dog_chased_ball');
      mode = 'chase';
      dropT = 0.35; // hop down off the sacks
      npc.play('bark', 0.5, 'idle');
      ctx.game.audio?.sfx('dog_bark', { at: npc.object });
      ctx.game.audio?.loop('dog_run_loop', true, 0.7, npc.object);
      const path = ctx.cast.pathAround([npc.position.x, npc.position.z], [at.x, at.z]);
      npc.goTo(path, {
        speed: SPEED,
        anim: 'run',
        onArrive: () => {
          npc.play('lookAround', 0.7, 'idle');
          ctx.cast.later(0.7, runToHorse);
        },
      });
    },
    update(dt) {
      if (!npc) return;
      if (dropT > 0) {
        dropT = Math.max(0, dropT - dt);
        npc.position.y = spawn[1] * (dropT / 0.35);
      }
      if (mode === 'barking') {
        barkT -= dt;
        if (barkT <= 0) {
          barkT = 1.6;
          npc.play('bark');
          ctx.game.audio?.sfx('dog_bark', { minGap: 0.8, at: npc.object });
          ctx.horse.dogBarked();
        }
      }
    },
    reset() {
      mode = 'sleep';
      dropT = 0;
      barkT = 0;
      npc?.play('sleep');
    },
  };
}
