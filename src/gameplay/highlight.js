// Outline what you're about to use (round-2 item 26): the current interaction
// target or pickup gets a soft, warm, slowly pulsing outline (OutlinePass in
// world/fx.js). Targets that are part of the merged static wharf (the crane
// lever, the horse post, the notes crate, the chalk X) get invisible proxy
// shapes in their place, so they can be outlined too.
import * as THREE from 'three';
import * as L from '../world/layout.js';

/** Proxy shapes for static targets: [w, h, d, x, y, z, rotY]. */
export const PROXIES = {
  horse_post: [0.24, 1.3, 0.24, L.HORSE.post[0], 0.65, L.HORSE.post[1], 0],
  speech_notes: [L.NOTES_CRATE.size, L.NOTES_CRATE.size, L.NOTES_CRATE.size, L.NOTES_CRATE.x, L.NOTES_CRATE.size / 2, L.NOTES_CRATE.z, 0.3],
  pose_mark: [1.1, 0.02, 1.1, L.POSE_MARK[0], 0.01, L.POSE_MARK[1], Math.PI / 4],
};

/**
 * @param {any} game needs worlds.past (scene, dynamic), cast, post
 */
export function createHighlight(game) {
  // Never drawn in the normal render (no colour, no depth); the outline pass masks them itself.
  const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const proxies = {};
  for (const [id, [w, h, d, x, y, z, ry]] of Object.entries(PROXIES)) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hidden);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.name = `highlight_${id}`;
    game.worlds.past.scene.add(m);
    proxies[id] = m;
  }
  // The crane lever: post, angled handle and knob, like the real one (world/crane.js).
  {
    const [lx, lz] = L.CRANE.lever;
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 0.2), hidden);
    post.position.set(lx, 0.5, lz);
    const from = new THREE.Vector3(lx, 0.9, lz);
    const to = new THREE.Vector3(lx + 0.25, 1.45, lz - 0.2);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, from.distanceTo(to)), hidden);
    handle.position.copy(from).add(to).multiplyScalar(0.5);
    handle.lookAt(to);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), hidden);
    knob.position.set(lx + 0.25, 1.48, lz - 0.2);
    g.add(post, handle, knob);
    g.name = 'highlight_crane_lever';
    game.worlds.past.scene.add(g);
    proxies.crane_lever = g;
  }
  let current = null;

  /** The object(s) to outline for an interaction (by its data `target`). */
  function objectsFor(i) {
    const d = game.worlds.past.dynamic;
    const npc = game.cast?.npcs[i.target];
    if (npc) return [npc.object];
    if (proxies[i.target]) return [proxies[i.target]];
    if (i.target === 'photographer_camera') return [d.tripod.group];
    if (i.target === 'warehouse_doors') return [d.doors.group];
    if (i.target === 'lorry_cab') return [d.lorry];
    return [];
  }

  return {
    /** @param {{ kind: string, i?: any, e?: any } | null} c the current candidate, or null */
    set(c) {
      const key = c ? (c.kind === 'pickup' ? c.e : c.i.id) : null;
      if (key === current) return;
      current = key;
      const objs = !c ? [] : c.kind === 'pickup' ? [c.e.mesh] : objectsFor(c.i);
      game.post?.setOutline?.(objs);
    },
  };
}
