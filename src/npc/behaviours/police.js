// The police: six constables in the line, Sergeant Hobbs, and PC Barlow on his
// beat. They witness thefts (arrest.js asks canSee()), break and run to the
// whistle, get knocked aside by the bolting horse (helmets fly), and the
// sergeant drinks the gin and dances.
import * as THREE from 'three';
import { t } from '../../core/text.js';

const RUN_SPEED = 4.2;
const PUSH_DELAY = 4; // s after the whistle before strikers push the lorry

/** @param {any} ctx cast context */
export function createPolice(ctx) {
  const { npcs, data } = ctx;
  const line = Object.keys(npcs).filter((id) => id.startsWith('constable_')).sort().map((id) => npcs[id]);
  const sergeant = npcs.sergeant;
  const barlow = npcs.constable_patrol;
  const all = [...line, sergeant, barlow].filter(Boolean);
  const barlowData = data.characters.characters.find((c) => c.id === 'constable_patrol');

  // Helmets: remember where they sit so reset can put them back.
  const helmets = all.map((n) => {
    const h = n.object.userData.helmet;
    return h ? { npc: n, mesh: h, parent: h.parent, p: h.position.clone(), q: h.quaternion.clone(), s: h.scale.clone(), phys: null } : null;
  }).filter(Boolean);

  /** @type {Map<any, { knocked: boolean, running: boolean }>} */
  let state = new Map();
  let drunk = false;
  let whistled = false;
  let chatter = 8;

  function startPatrol() {
    if (!barlow || !barlowData?.route) return;
    const route = barlowData.route.map(([x, , z]) => [x, z]);
    barlow.goTo([...route.slice(1), route[0]], { loop: true, speed: barlowData.speed ?? 1.3, pauseAtWaypoints: 0.8 });
  }

  function knockHelmet(n, awayX, awayZ) {
    const h = helmets.find((x) => x.npc === n);
    if (!h || h.phys) return;
    const world = new THREE.Vector3();
    h.mesh.getWorldPosition(world);
    ctx.world.scene.attach(h.mesh);
    h.mesh.position.copy(world);
    h.phys = ctx.physics.add(h.mesh, ctx.physics.cylinder(0.2, 0.32), { mass: 0.6, temporary: true, restitution: 0.3 });
    h.phys.body.velocity.set(awayX * 3, 4.5, awayZ * 3);
    h.phys.body.angularVelocity.set(Math.random() * 8 - 4, Math.random() * 6, Math.random() * 8 - 4);
  }

  return {
    /** Everyone who can witness a theft, with whether they can see right now. */
    officers() {
      return all.map((n) => ({
        npc: n,
        canSee: () => !state.get(n)?.knocked && !(n === sergeant && drunk),
      }));
    },
    get sergeantDrunk() {
      return drunk;
    },
    /** #5: a long swig, another, sway and hum, then a little jig. */
    sergeantDrinks() {
      if (drunk || !sergeant) return;
      drunk = true;
      sergeant.play('drink', 2.2, 'sway');
      ctx.cast.later(5.5, () => sergeant.play('jig'));
    },
    /** Whistle use: the line breaks and runs towards the sound; strikers then push the lorry. */
    whistle(at) {
      if (whistled) return;
      whistled = true;
      const runners = [...line, ...(drunk ? [] : [sergeant]), barlow].filter(Boolean);
      runners.forEach((n, i) => {
        if (state.get(n)?.knocked) return;
        const a = (i / runners.length) * Math.PI * 2;
        const r = 2.6 + (i % 2) * 0.8;
        state.set(n, { ...(state.get(n) ?? { knocked: false }), running: true });
        const dest = ctx.cast.pathAround([n.position.x, n.position.z], [at.x + Math.cos(a) * r, at.z + Math.sin(a) * r]);
        n.goTo(dest, { speed: RUN_SPEED, anim: 'run', onArrive: () => { n.faceTowards(at.x, at.z); n.play('lookAround'); } });
      });
      ctx.cast.later(PUSH_DELAY, () => {
        if (!ctx.lorry.rolling) ctx.crowd.pushLorry(() => ctx.lorry.roll('push'));
      });
    },
    /** The horse barges through: knocked aside, helmet flies. */
    knock(n, awayX, awayZ) {
      const s = state.get(n);
      if (s?.knocked) return;
      state.set(n, { knocked: true, running: false });
      n.stop();
      n.goTo([[n.position.x + awayX * 1.4, n.position.z + awayZ * 1.4]], { speed: 6, anim: 'run', onArrive: () => n.play('knocked') });
      n.play('knocked');
      knockHelmet(n, awayX, awayZ);
    },
    update(dt) {
      chatter -= dt;
      if (chatter <= 0) {
        chatter = 9 + Math.random() * 8;
        const lines = t.list('ambient.police');
        const speaker = line[Math.floor(Math.random() * line.length)];
        if (lines.length && speaker && !state.get(speaker)?.knocked) {
          ctx.speech.say(speaker.object, lines[Math.floor(Math.random() * lines.length)]);
          speaker.gesture?.('talk', 2.2);
        }
      }
    },
    reset() {
      state = new Map();
      drunk = false;
      whistled = false;
      chatter = 8;
      for (const h of helmets) {
        h.phys = null; // physics.reset() already removed temporary bodies
        h.parent.add(h.mesh);
        h.mesh.position.copy(h.p);
        h.mesh.quaternion.copy(h.q);
        h.mesh.scale.copy(h.s); // it flew off in world space (helmets now sit on the head bone)
      }
      startPatrol();
    },
    start: startPatrol,
  };
}
