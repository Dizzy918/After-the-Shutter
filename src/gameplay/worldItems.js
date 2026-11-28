// Items lying in the 1926 world (pickups), dropped items, the simple throw arc,
// and the held item shown in the traveller's hand.
// (Phase 4 swaps the ball's arc for cannon-es physics.)
import * as THREE from 'three';
import { makeItemMesh, setItemHighlight } from './itemModels.js';

const THROW = { distance: 8, height: 2.2, duration: 0.8, step: 0.25 };
const HAND = new THREE.Vector3(0.36, 0.95, 0.12);

/**
 * @param {any} game needs worlds.past.scene, worlds.past.colliders, player, inventory, data
 */
export function createWorldItems(game) {
  const scene = game.worlds.past.scene;
  const colliders = game.worlds.past.colliders;
  const defs = game.data.interactions.items;
  /** @type {{ itemId: string, mesh: THREE.Group, flight: any }[]} */
  const list = [];
  let highlighted = null;
  /** Called when a thrown item lands: (itemId, position). Phase 4 hooks the dog here. */
  const landListeners = new Set();

  function spawn(itemId, x, z) {
    const mesh = makeItemMesh(itemId);
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    const entry = { itemId, mesh, flight: null };
    list.push(entry);
    return entry;
  }

  function remove(entry) {
    if (highlighted === entry) highlight(null);
    if (entry.phys) {
      game.physics.remove(entry.phys);
      entry.phys = null;
    }
    scene.remove(entry.mesh);
    const i = list.indexOf(entry);
    if (i >= 0) list.splice(i, 1);
  }

  /** Drop at the player's feet, a little in front so it is easy to pick up again. */
  function dropAtPlayer(itemId) {
    const p = game.player.position;
    const f = game.player.facing;
    const spot = { x: p.x + Math.sin(f) * 0.6, z: p.z + Math.cos(f) * 0.6 };
    colliders.resolveCircle(spot, 0.1);
    return spawn(itemId, spot.x, spot.z);
  }

  /** Throw the ball with cannon-es physics; the first touch-down counts as the landing. */
  function throwWithPhysics(itemId) {
    const physics = game.physics;
    const p = game.player.position;
    const f = game.player.facing;
    const mesh = makeItemMesh(itemId);
    for (const c of mesh.children) c.position.y -= 0.12; // centre on the body
    mesh.position.set(p.x + Math.sin(f) * 0.55, 1.3, p.z + Math.cos(f) * 0.55);
    scene.add(mesh);
    const entry = { itemId, mesh, flight: true, landed: false, phys: null };
    entry.phys = physics.add(mesh, physics.sphere(0.12), { mass: 0.4, temporary: true, restitution: 0.55, linearDamping: 0.15, angularDamping: 0.3 });
    entry.phys.body.velocity.set(Math.sin(f) * 7.5, 3.6, Math.cos(f) * 7.5);
    entry.phys.body.addEventListener('collide', (ev) => {
      if (entry.landed || !physics.isScenery(ev.body)) return;
      entry.landed = true;
      const bp = entry.phys.body.position;
      for (const fn of landListeners) fn(itemId, new THREE.Vector3(bp.x, 0, bp.z));
    });
    list.push(entry);
    return entry;
  }

  /** Throw forward in an arc; lands short of anything solid. */
  function throwFromPlayer(itemId) {
    if (game.physics && itemId === 'ball') return throwWithPhysics(itemId);
    const p = game.player.position;
    const f = game.player.facing;
    const dir = { x: Math.sin(f), z: Math.cos(f) };
    let land = { x: p.x, z: p.z };
    for (let d = THROW.step; d <= THROW.distance; d += THROW.step) {
      const probe = { x: p.x + dir.x * d, z: p.z + dir.z * d };
      const pushed = colliders.resolveCircle({ ...probe }, 0.12, (c) => c.tag?.startsWith('npc:') || c.tag === 'bollard');
      if (Math.abs(pushed.x - probe.x) > 1e-6 || Math.abs(pushed.z - probe.z) > 1e-6) break;
      land = probe;
    }
    const entry = spawn(itemId, p.x, p.z);
    entry.flight = { t: 0, from: new THREE.Vector3(p.x, 1.2, p.z), to: new THREE.Vector3(land.x, 0, land.z) };
    return entry;
  }

  function highlight(entry) {
    if (highlighted === entry) return;
    if (highlighted) setItemHighlight(highlighted.mesh, false);
    highlighted = entry;
    if (entry) setItemHighlight(entry.mesh, true);
  }

  // The held item, shown at the traveller's right hand.
  let handMesh = null;
  let handVisible = true;
  game.inventory.onChange(() => {
    if (handMesh) game.player.object.remove(handMesh);
    handMesh = null;
    const id = game.inventory.held;
    if (!id) return;
    handMesh = makeItemMesh(id);
    handMesh.position.copy(HAND);
    handMesh.scale.setScalar(1.1);
    handMesh.visible = handVisible;
    game.player.object.add(handMesh);
  });

  function reset() {
    for (const e of [...list]) remove(e);
    for (const d of defs) if (d.spawn) spawn(d.id, d.spawn[0], d.spawn[2]);
  }

  function update(dt) {
    for (const e of list) {
      if (e.phys) {
        const v = e.phys.body.velocity;
        e.flight = !(e.landed && Math.hypot(v.x, v.y, v.z) < 0.6);
        continue;
      }
      if (!e.flight) continue;
      const fl = e.flight;
      fl.t += dt / THROW.duration;
      const t = Math.min(1, fl.t);
      e.mesh.position.lerpVectors(fl.from, fl.to, t);
      e.mesh.position.y = fl.from.y * (1 - t) + Math.sin(t * Math.PI) * THROW.height;
      e.mesh.rotation.x += dt * 12;
      if (t >= 1) {
        e.flight = null;
        e.mesh.position.y = 0;
        for (const fn of landListeners) fn(e.itemId, e.mesh.position.clone());
      }
    }
  }

  return {
    list,
    /** Show/hide the held item in the traveller's hand (hidden in the present). */
    showHand(visible) {
      handVisible = visible;
      if (handMesh) handMesh.visible = visible;
    },
    spawn,
    remove,
    dropAtPlayer,
    throwFromPlayer,
    highlight,
    reset,
    update,
    onLand(fn) {
      landListeners.add(fn);
      return () => landListeners.delete(fn);
    },
  };
}
