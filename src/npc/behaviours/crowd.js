// The striking dockers (one InstancedMesh). Not interactable; they react:
// cheer, startle/murmur, drift away (STRIKE OVER), scatter (the horse), and
// push the lorry into the river after the whistle.
import * as THREE from 'three';
import { LORRY } from '../../world/layout.js';
import { t } from '../../core/text.js';
import { createHeadLook } from '../headLook.js';
import { createGestures } from '../gestures.js';

const EXITS = [[0, 18.6], [-2.5, 18.6], [2.5, 18.6], [-13, 16.5], [-12.5, 17.5]];

/** @param {any} ctx cast context */
export function createCrowd(ctx) {
  const { mesh, members } = ctx.world.npcs.crowd;

  /**
   * Animated dockers (rigged models): cross-fade to the clip for what they're
   * doing, each slightly out of step with the others.
   */
  function play(mb, name, rate = 1) {
    const rig = mb.object.userData.rig;
    if (mb.clip === name) {
      if (mb.action) mb.action.timeScale = mb.tempo * rate;
      return;
    }
    const clip = rig.clips.find((c) => c.name === name) ?? rig.clips.find((c) => c.name === 'idle');
    if (!clip) return;
    mb.actions ??= new Map();
    let a = mb.actions.get(clip.name);
    if (!a) {
      a = rig.mixer.clipAction(clip);
      mb.actions.set(clip.name, a);
    }
    a.reset();
    a.time = Math.random() * clip.duration;
    a.timeScale = mb.tempo * rate;
    a.play();
    if (mb.action && mb.action !== a) a.crossFadeFrom(mb.action, 0.3, false);
    mb.action = a;
    mb.clip = name;
  }
  for (const mb of members) mb.tempo = 0.85 + Math.random() * 0.3;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  // A speaker anchor for crowd chatter (the crowd has no per-member objects).
  const anchor = new THREE.Object3D();
  /** Where the crowd's noise comes from: the middle of whoever is still there. */
  function crowdCentre() {
    const here = members.filter((mb) => !mb.gone);
    if (!here.length) return null;
    return { x: here.reduce((a, m) => a + m.x, 0) / here.length, y: 1.5, z: here.reduce((a, m) => a + m.z, 0) / here.length };
  }
  ctx.world.scene.add(anchor);
  let chatter = 4 + Math.random() * 4;
  let cheerT = 0;

  function resetMember(mb) {
    mb.x = mb.home.x;
    mb.z = mb.home.z;
    mb.yawNow = mb.yaw;
    mb.mode = 'idle';
    mb.target = null;
    mb.speed = 1;
    mb.delay = 0;
    mb.gone = false;
    mb.lean = 0;
    mb.collider.enabled = true;
  }
  members.forEach(resetMember);

  function walkTo(mb, x, z, speed, mode, delay = 0) {
    mb.target = { x, z };
    mb.speed = speed;
    mb.mode = mode;
    mb.delay = delay;
  }

  const api = {
    /** Everyone bounces and cheers for a while. */
    cheer(seconds = 3) {
      cheerT = Math.max(cheerT, seconds);
      ctx.game.audio?.sfx('crowd_cheer', { minGap: 2, at: crowdCentre(), ref: 9 });
    },
    /** A short flinch away from a crash. */
    startle(x, z) {
      ctx.game.audio?.sfx('crowd_gasp', { minGap: 1, at: crowdCentre(), ref: 9 });
      for (const mb of members) {
        if (mb.gone || mb.mode !== 'idle') continue;
        const d = Math.hypot(mb.x - x, mb.z - z);
        if (d < 9) {
          const k = (9 - d) / 9;
          walkTo(mb, mb.x + ((mb.x - x) / d) * 1.2 * k, mb.z + ((mb.z - z) / d) * 1.2 * k, 3, 'idle');
        }
      }
    },
    /** "STRIKE OVER!": murmur, then drift away towards the exits, staggered. */
    driftAway() {
      members.forEach((mb, i) => {
        if (mb.gone || mb.mode === 'push') return;
        const [ex, ez] = EXITS[i % EXITS.length];
        walkTo(mb, ex + (Math.random() - 0.5) * 1.5, ez, 0.9 + Math.random() * 0.4, 'drift', 1 + Math.random() * 4);
      });
    },
    /** Run from a point (the bolting horse). */
    scatterFrom(x, z, radius) {
      ctx.game.audio?.sfx('crowd_scatter', { minGap: 3, at: crowdCentre(), ref: 9 });
      for (const mb of members) {
        if (mb.gone || mb.mode === 'scatter') continue;
        const d = Math.hypot(mb.x - x, mb.z - z);
        if (d > radius || d < 1e-3) continue;
        walkTo(mb, mb.x + ((mb.x - x) / d) * 3.5, mb.z + ((mb.z - z) / d) * 3.5, 5, 'scatter');
      }
    },
    /** Four strikers walk to the lorry's cab end and push it into the river. */
    pushLorry(onPushed) {
      const spots = [[LORRY.x - 0.8, LORRY.z + 3.5], [LORRY.x, LORRY.z + 3.6], [LORRY.x + 0.8, LORRY.z + 3.5], [LORRY.x + 0.4, LORRY.z + 4.2]];
      const free = members.filter((mb) => !mb.gone).sort((a, b) => (a.x - LORRY.x) ** 2 + (a.z - LORRY.z) ** 2 - ((b.x - LORRY.x) ** 2 + (b.z - LORRY.z) ** 2));
      const pushers = free.slice(0, spots.length);
      let arrived = 0;
      pushers.forEach((mb, i) => {
        walkTo(mb, spots[i][0], spots[i][1], 3.2, 'push');
        mb.onArrive = () => {
          mb.lean = 1;
          if (++arrived === pushers.length) ctx.cast.later(0.8, () => {
            onPushed();
            for (const p of pushers) {
              p.lean = 0;
              walkTo(p, p.x, p.z - 1.2, 1.5, 'idle');
            }
          });
        };
      });
      if (!pushers.length) onPushed();
    },
    update(dt) {
      cheerT = Math.max(0, cheerT - dt);
      const tNow = ctx.cast.time;
      members.forEach((mb, i) => {
        if (mb.gone) return;
        let bob = Math.sin(tNow * 1.6 + mb.phase) * 0.01;
        let pitch = mb.lean * 0.35;
        if (mb.delay > 0) mb.delay -= dt;
        else if (mb.target) {
          const dx = mb.target.x - mb.x;
          const dz = mb.target.z - mb.z;
          const d = Math.hypot(dx, dz);
          const step = mb.speed * dt;
          mb.yawNow = Math.atan2(dx, dz);
          if (d <= step) {
            mb.x = mb.target.x;
            mb.z = mb.target.z;
            mb.target = null;
            const cb = mb.onArrive;
            mb.onArrive = null;
            cb?.();
            if (mb.mode === 'drift') {
              mb.gone = true;
              mb.collider.enabled = false;
            } else if (mb.mode === 'scatter') {
              mb.mode = 'idle';
            }
          } else {
            mb.x += (dx / d) * step;
            mb.z += (dz / d) * step;
            bob = Math.abs(Math.sin(tNow * (mb.speed > 2 ? 12 : 8) + mb.phase)) * (mb.speed > 2 ? 0.1 : 0.05);
          }
        } else if (mb.mode === 'idle') {
          mb.yawNow += (mb.yaw - mb.yawNow) * (1 - Math.exp(-2 * dt));
        }
        if (cheerT > 0 && !mb.target && mb.mode !== 'push') bob = Math.abs(Math.sin(tNow * 9 + mb.phase)) * 0.2;
        mb.collider.x = mb.x;
        mb.collider.z = mb.z;
        if (mb.object) {
          // Real dockers: the clip does the motion; just place and turn them.
          const moving = mb.target && mb.delay <= 0;
          const cheering = cheerT > 0 && !mb.target && mb.mode !== 'push';
          if (moving) play(mb, mb.speed > 2.5 ? 'run' : 'walk', mb.speed > 2.5 ? mb.speed / 4.5 : mb.speed / 1.3);
          else if (mb.lean > 0) play(mb, 'interact', 0.6);
          else if (cheering) play(mb, 'cheer');
          else play(mb, 'idle');
          mb.object.position.set(mb.x, 0, mb.z);
          mb.object.rotation.set(0, mb.yawNow, 0);
          mb.object.visible = true;
          mb.object.userData.rig.mixer.update(dt);
          // Arms: now and then a fist up for the chant, a word to a neighbour, a shrug;
          // some stand with hands on hips or behind the back.
          mb.gest ??= createGestures(mb.object.userData.rig.object);
          if (!moving && !cheering && !(mb.lean > 0)) {
            mb.gT = (mb.gT ?? Math.random() * 6) - dt;
            if (mb.gT <= 0) {
              mb.gT = 4 + Math.random() * 9;
              const r = Math.random();
              const left = Math.random() < 0.35;
              if (r < 0.22) mb.gest.start('fist', 1.4 + Math.random(), { left });
              else if (r < 0.5) mb.gest.start('talk', 1.8 + Math.random() * 1.5, { left });
              else if (r < 0.58) mb.gest.start('shrug', 1.1);
            }
            if (mb.rest && !mb.gest.busyExcept(mb.rest)) mb.gest.start(mb.rest, 0.3);
          } else mb.gest.stop();
          mb.gest.update(dt, mb.object);
          // Dockers close to the stranger turn their heads to look.
          mb.head ??= createHeadLook(mb.object.userData.rig.object);
          const pp = ctx.game.player.position;
          const near = Math.hypot(pp.x - mb.x, pp.z - mb.z) < 3.5;
          mb.head.update(dt, near ? { x: pp.x, y: 1.6, z: pp.z } : null, mb.object);
          return;
        }
        e.set(pitch, mb.yawNow, 0, 'YXZ');
        q.setFromEuler(e);
        pos.set(mb.x, bob, mb.z);
        scl.set(1, mb.scale, 1);
        m4.compose(pos, q, scl);
        mesh.setMatrixAt(i, m4);
      });
      // Hide members who left: zero-scale matrix (or hide the docker).
      members.forEach((mb, i) => {
        if (!mb.gone) return;
        if (mb.object) {
          mb.object.visible = false;
          return;
        }
        m4.makeScale(0, 0, 0);
        mesh.setMatrixAt(i, m4);
      });
      if (mesh.count) mesh.instanceMatrix.needsUpdate = true;

      chatter -= dt;
      if (chatter <= 0) {
        chatter = 6 + Math.random() * 6;
        const here = members.filter((mb) => !mb.gone);
        const lines = t.list('ambient.crowd');
        if (here.length && lines.length) {
          const mb = here[Math.floor(Math.random() * here.length)];
          anchor.position.set(mb.x, 0, mb.z);
          // The speaker and a couple of neighbours punch the air.
          for (const o of here) if (Math.hypot(o.x - mb.x, o.z - mb.z) < (o === mb ? 0.1 : 2.6) && (o === mb || Math.random() < 0.6)) o.gest?.start('fist', 1.8 + Math.random() * 0.8, { left: Math.random() < 0.3 });
          ctx.speech.say(anchor, lines[Math.floor(Math.random() * lines.length)], { height: 2.3 });
        }
      }
    },
    /** Some of the strikers raise a fist (Kearney's speech). */
    rally(count = 4) {
      const here = members.filter((mb) => !mb.gone && mb.gest);
      for (let i = 0; i < count && here.length; i++) here.splice(Math.floor(Math.random() * here.length), 1)[0].gest.start('fist', 1.6 + Math.random(), { left: Math.random() < 0.3 });
    },
    reset() {
      members.forEach(resetMember);
      for (const mb of members) {
        const r = Math.random();
        mb.rest = r < 0.22 ? 'hips' : r < 0.32 ? 'behindBack' : null;
        mb.gest?.stop();
        mb.gT = Math.random() * 6;
      }
      cheerT = 0;
      chatter = 4 + Math.random() * 4;
    },
  };
  api.update(0);
  return api;
}
