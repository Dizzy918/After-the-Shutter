// The arrest rule (GAME_DESIGN §7.4): when a theft happens, any officer within
// viewDistance, with the player inside ±viewHalfAngle of their facing and a
// clear line of sight, sees it. Debug key V shows the view cones.
import * as THREE from 'three';

const EYE = 1.6;
const CHEST = 1.2;

/**
 * Distance + angle test only (line of sight is checked separately). Pure.
 * @param {{ x: number, z: number, yaw: number }} officer yaw: forward = (sin, cos)
 * @param {{ x: number, z: number }} target
 * @param {{ viewDistance: number, viewHalfAngleDeg: number }} cfg
 */
export function inViewCone(officer, target, cfg) {
  const dx = target.x - officer.x;
  const dz = target.z - officer.z;
  const dist = Math.hypot(dx, dz);
  if (dist >= cfg.viewDistance) return false;
  if (dist < 1e-6) return true;
  let diff = Math.atan2(dx, dz) - officer.yaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= (cfg.viewHalfAngleDeg * Math.PI) / 180;
}

/**
 * @param {any} game needs data.interactions.arrest, cast.police, worlds.past (colliders, scene), player, input
 */
export function createArrest(game) {
  const cfg = game.data.interactions.arrest;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  let cones = null;

  /** @returns {any | null} the officer Npc who saw the player, if any */
  function witness() {
    const p = game.player.position;
    for (const o of game.cast.police.officers()) {
      if (!o.canSee()) continue;
      const n = o.npc;
      if (!inViewCone({ x: n.position.x, z: n.position.z, yaw: n.yaw }, p, cfg)) continue;
      if (cfg.needsLineOfSight !== false) {
        a.set(n.position.x, EYE, n.position.z);
        b.set(p.x, CHEST, p.z);
        if (!game.worlds.past.colliders.lineOfSight(a, b)) continue;
      }
      return n;
    }
    return null;
  }

  /** Show/hide the officers' view cones (debug key V, or the accessibility setting). */
  function setCones(on) {
    if (!on === !cones) return !!cones;
    if (cones) {
      for (const c of cones) c.mesh.parent?.remove(c.mesh);
      cones = null;
      return false;
    }
    const half = (cfg.viewHalfAngleDeg * Math.PI) / 180;
    const geo = new THREE.CircleGeometry(cfg.viewDistance, 24, -Math.PI / 2 - half, half * 2);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, fog: false });
    cones = game.cast.police.officers().map((o) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = 0.06;
      m.renderOrder = 5;
      m.userData.isLabel = true; // never in the 1926 photograph
      o.npc.object.add(m);
      return { mesh: m, officer: o };
    });
    return true;
  }
  const toggleCones = () => setCones(!cones);

  game.debugActions = game.debugActions ?? {};
  game.debugActions.KeyV = {
    label: 'V view cones',
    run: () => game.debug?.say?.(toggleCones() ? 'view cones shown' : 'view cones hidden'),
  };

  return {
    witness,
    inViewCone,
    setCones,
    /** Per frame: a cone shows only while its officer can actually see (not drunk, dancing, knocked down…). */
    update() {
      if (!cones) return;
      for (const c of cones) c.mesh.visible = c.officer.canSee();
    },
  };
}
