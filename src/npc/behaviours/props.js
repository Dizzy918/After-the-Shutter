// Scene props that interactions move: the warehouse doors (#9), the press
// camera on its tripod (#2) and Kearney's notes lying on the crate (#3).
import { CAMERA_TRIPOD, WAREHOUSE, NOTES_CRATE } from '../../world/layout.js';
import { makeItemMesh } from '../../gameplay/itemModels.js';

const DOOR_TIME = 1.4;
const TURN_TIME = 1.2;
const smooth = (t) => t * t * (3 - 2 * t);

/** @param {any} ctx cast context */
export function createSceneProps(ctx) {
  const { doors, tripod } = ctx.world.dynamic;
  const startYaw = tripod.group.rotation.y;
  // Turned: facing the warehouse loading doors (west).
  const doorMid = (WAREHOUSE.door.minZ + WAREHOUSE.door.maxZ) / 2;
  const turnedYaw = Math.atan2(WAREHOUSE.maxX - CAMERA_TRIPOD.x, doorMid - CAMERA_TRIPOD.z);

  const notes = makeItemMesh('notes');
  notes.position.set(NOTES_CRATE.x + 0.05, NOTES_CRATE.size, NOTES_CRATE.z);
  ctx.world.scene.add(notes);

  let doorT = -1;
  let turnT = -1;

  return {
    /** Yaw the photographer's camera faces right now (Phase 5 photo). */
    get cameraYaw() {
      return tripod.group.rotation.y;
    },
    openDoors() {
      if (doorT < 0) doorT = 0;
      ctx.world.colliders.setEnabled('warehouse_doors', false);
    },
    turnCamera() {
      if (turnT < 0) turnT = 0;
    },
    takeNotes() {
      notes.visible = false;
    },
    update(dt) {
      if (doorT >= 0 && doorT < 1) {
        doorT = Math.min(1, doorT + dt / DOOR_TIME);
        const a = smooth(doorT) * 1.45;
        doors.left.rotation.y = a; // hinged at the north edge, swings out east
        doors.right.rotation.y = -a;
      }
      if (turnT >= 0 && turnT < 1) {
        turnT = Math.min(1, turnT + dt / TURN_TIME);
        let diff = turnedYaw - startYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        tripod.group.rotation.y = startYaw + diff * smooth(turnT);
      }
    },
    reset() {
      doorT = -1;
      turnT = -1;
      notes.visible = true;
    },
  };
}
