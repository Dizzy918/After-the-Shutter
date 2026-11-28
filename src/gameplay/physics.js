// cannon-es for the few physics props only (ball, barrel, small crates, police
// helmets). Static geometry mirrors the custom colliders; the player is a
// kinematic sphere so it can shove props around. Fixed 60 Hz step (rule 7).
import * as CANNON from 'cannon-es';

const STEP = 1 / 60;
const MAX_SUBSTEPS = 4;

/**
 * @param {import('../world/colliders.js').Colliders} colliders the 1926 colliders
 */
export function createPhysics(colliders) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.defaultContactMaterial.friction = 0.4;
  world.defaultContactMaterial.restitution = 0.25;

  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  ground.userData = { ground: true };
  world.addBody(ground);

  // Static mirrors of the movement colliders; toggled when a collider is (doors, lorry).
  /** @type {{ collider: any, body: CANNON.Body, inWorld: boolean }[]} */
  const statics = [];
  for (const b of colliders.boxes) {
    if (!b.blocksMovement) continue;
    const hx = (b.maxX - b.minX) / 2, hy = (b.maxY - b.minY) / 2, hz = (b.maxZ - b.minZ) / 2;
    const body = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)) });
    body.position.set(b.minX + hx, b.minY + hy, b.minZ + hz);
    world.addBody(body);
    statics.push({ collider: b, body, inWorld: true });
  }
  for (const c of colliders.circles) {
    if (!['bollard', 'lamp', 'horse_post', 'crane_lever'].includes(c.tag)) continue;
    const body = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Cylinder(c.r, c.r, c.maxY, 8) });
    body.position.set(c.x, c.maxY / 2, c.z);
    world.addBody(body);
  }

  const player = new CANNON.Body({ type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(0.38) });
  player.collisionResponse = true;
  world.addBody(player);

  /** Bodies with a mesh to keep in sync. */
  /** @type {{ body: CANNON.Body, mesh: import('three').Object3D, initial?: any, temporary: boolean }[]} */
  const entries = [];
  let acc = 0;

  function syncStatics() {
    for (const s of statics) {
      const want = s.collider.enabled;
      if (want && !s.inWorld) world.addBody(s.body);
      if (!want && s.inWorld) world.removeBody(s.body);
      s.inWorld = want;
    }
  }

  /**
   * Add a dynamic body driven by physics and mirrored onto `mesh`.
   * @param {import('three').Object3D} mesh
   * @param {CANNON.Shape} shape
   * @param {{ mass?: number, temporary?: boolean, restitution?: number, linearDamping?: number, angularDamping?: number }} [opts]
   *   temporary: removed on reset (ball, helmets); otherwise restored to its start.
   */
  function add(mesh, shape, opts = {}) {
    const body = new CANNON.Body({ mass: opts.mass ?? 5, shape });
    body.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
    body.quaternion.set(mesh.quaternion.x, mesh.quaternion.y, mesh.quaternion.z, mesh.quaternion.w);
    body.linearDamping = opts.linearDamping ?? 0.05;
    body.angularDamping = opts.angularDamping ?? 0.1;
    body.allowSleep = true;
    body.sleepSpeedLimit = 0.15;
    if (opts.restitution !== undefined) {
      body.material = new CANNON.Material();
      world.addContactMaterial(new CANNON.ContactMaterial(body.material, world.defaultMaterial, { restitution: opts.restitution, friction: 0.5 }));
    }
    world.addBody(body);
    const entry = {
      body,
      mesh,
      temporary: !!opts.temporary,
      initial: opts.temporary ? null : { p: body.position.clone(), q: body.quaternion.clone() },
    };
    entries.push(entry);
    return entry;
  }

  function remove(entry) {
    const i = entries.indexOf(entry);
    if (i < 0) return;
    entries.splice(i, 1);
    world.removeBody(entry.body);
  }

  return {
    CANNON,
    world,
    add,
    remove,
    /** Box shape helper (full sizes in metres). */
    box: (w, h, d) => new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)),
    sphere: (r) => new CANNON.Sphere(r),
    cylinder: (r, h) => new CANNON.Cylinder(r, r, h, 10),
    /** True if a body is the ground or static scenery (for landing checks). */
    isScenery: (body) => body === ground || body.type === CANNON.Body.STATIC,
    /**
     * @param {number} dt frame time
     * @param {{ x: number, z: number }} playerPos
     * @param {{ x: number, z: number }} playerVel
     */
    update(dt, playerPos, playerVel) {
      syncStatics();
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < MAX_SUBSTEPS) {
        player.position.set(playerPos.x, 0.45, playerPos.z);
        player.velocity.set(playerVel.x, 0, playerVel.z);
        world.step(STEP);
        acc -= STEP;
        n++;
      }
      if (n === MAX_SUBSTEPS) acc = 0;
      for (const e of entries) {
        e.mesh.position.set(e.body.position.x, e.body.position.y, e.body.position.z);
        e.mesh.quaternion.set(e.body.quaternion.x, e.body.quaternion.y, e.body.quaternion.z, e.body.quaternion.w);
      }
    },
    reset() {
      for (const e of [...entries]) {
        if (e.temporary) {
          remove(e);
          continue;
        }
        e.body.position.copy(e.initial.p);
        e.body.quaternion.copy(e.initial.q);
        e.body.velocity.setZero();
        e.body.angularVelocity.setZero();
        e.body.wakeUp();
        e.mesh.position.set(e.initial.p.x, e.initial.p.y, e.initial.p.z);
        e.mesh.quaternion.set(e.initial.q.x, e.initial.q.y, e.initial.q.z, e.initial.q.w);
      }
      acc = 0;
    },
  };
}
