// Alfie runs his loop shouting the headline. He stops when you come close
// (so you can bribe him). Bribed (#13): he tears through the crowd shouting
// "STRIKE OVER!" and the crowd murmurs and drifts away.
import { t } from '../../core/text.js';

const STOP_DISTANCE = 2.3;
const THROUGH_CROWD = [[1, -1], [5, -4.5], [9.5, -2], [5, 0.5], [0.5, -3.5], [4, -6]];

/** @param {any} ctx cast context */
export function createPaperboy(ctx) {
  const npc = ctx.npcs.paperboy;
  const data = ctx.data.characters.characters.find((c) => c.id === 'paperboy');
  const route = (data?.route ?? []).map(([x, , z]) => [x, z]);
  const bark = ctx.data.interactions.interactions.find((i) => i.id === 'bribe_paperboy')?.bark;
  let bribed = false;
  let shout = 2;

  function startLoop() {
    if (!npc || route.length < 2) return;
    npc.goTo([...route.slice(1), route[0]], { loop: true, speed: data.speed ?? 3, anim: 'run' });
  }

  return {
    bribed() {
      if (bribed || !npc) return;
      bribed = true;
      npc.goTo(THROUGH_CROWD, { loop: true, speed: 3.6, anim: 'run' });
      ctx.crowd.startle(npc.position.x, npc.position.z);
      ctx.cast.later(2.5, () => ctx.crowd.driftAway());
      shout = 2.2;
    },
    update(dt) {
      if (!npc) return;
      // Wait for the traveller when they come close (before the bribe).
      const p = ctx.game.player.position;
      if (!bribed && Math.hypot(p.x - npc.position.x, p.z - npc.position.z) < STOP_DISTANCE) {
        npc.pause = Math.max(npc.pause, 0.25);
        npc.faceTowards(p.x, p.z);
      }
      shout -= dt;
      if (shout <= 0) {
        shout = bribed ? 2.6 : 6 + Math.random() * 3;
        const lines = bribed ? [bark] : t.list('ambient.alfie');
        const line = lines.filter(Boolean)[Math.floor(Math.random() * lines.length)];
        if (line) {
          ctx.speech.say(npc.object, line, { loud: bribed });
          npc.gesture('wave', 2.4);
        }
        if (line && !bribed) ctx.game.audio?.sfx('vo_alfie_headline', { minGap: 14, volume: 0.8, at: npc.object, ref: 6 });
      }
    },
    reset() {
      bribed = false;
      shout = 2;
      startLoop();
    },
  };
}
