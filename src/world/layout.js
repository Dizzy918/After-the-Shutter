// Every world coordinate from GAME_DESIGN §5.2 as named constants.
// Units are metres, Y up, north (the river) is -Z, east is +X.
// Character positions/routes live in data/characters.json; interaction
// target positions in data/interactions.json. This file holds the geometry.
// The past (1926) and the present are both built from these numbers.

export const MAP = { minX: -20, maxX: 20, minZ: -18, maxZ: 20 };

export const QUAY = {
  z: -18,
  waterY: -2,
  bollardZ: -17.45,
  bollardSpacing: 2.5,
  /** No bollards in this x range, so the lorry can roll into the river. */
  bollardGap: [5, 11],
};

export const BARGE = { minX: -2, maxX: 12, minZ: -24, maxZ: -20 };

export const CRANE = {
  base: { minX: -15, maxX: -11, minZ: -16, maxZ: -12, h: 1.5 },
  mast: [-13, -14],
  cabY: 10,
  jibY: 12.8,
  /** The crate hangs ~8 m above this spot, right in front of the photographer's lens. */
  hookOver: [-4.5, 4],
  crateY: 8,
  lever: [-10.6, -13],
};

export const WAREHOUSE = {
  minX: -20, maxX: -11, minZ: -10, maxZ: 10, h: 12,
  /** Loading doors on the east wall (x = -11). Behind them, a shallow bay with the gin crates. */
  door: { minZ: -1, maxZ: 3, h: 4, bayBackX: -13.5 },
};

export const PUB = { minX: 11, maxX: 20, minZ: 6, maxZ: 20, h: 8, door: [11, 11] };

/** Other buildings that close the map. windows: faces that get window grids ('n','s','e','w'). */
export const BUILDINGS = [
  { id: 'terrace_sw', minX: -22, maxX: -4, minZ: 20, maxZ: 25, h: 9, mat: 'brickTerrace', windows: ['n'] },
  { id: 'terrace_s', minX: 4, maxX: 11, minZ: 18, maxZ: 25, h: 9, mat: 'brickTerrace', windows: ['n', 'w'] },
  { id: 'terrace_se', minX: 11, maxX: 22, minZ: 20, maxZ: 25, h: 9, mat: 'brickTerrace', windows: [] },
  { id: 'alley_shed', minX: -22, maxX: -14, minZ: 10, maxZ: 14, h: 6, mat: 'brickSoot', windows: ['s'] },
  { id: 'alley_end', minX: -23, maxX: -20, minZ: 14, maxZ: 20, h: 7, mat: 'brickTerrace', windows: [] },
  { id: 'east_shed', minX: 20, maxX: 25, minZ: -17.6, maxZ: 6, h: 9, mat: 'brickSoot', windows: ['w'] },
  { id: 'street_w', minX: -9, maxX: -4, minZ: 25, maxZ: 40, h: 10, mat: 'brickTerrace', windows: ['e'] },
  { id: 'street_e', minX: 4, maxX: 9, minZ: 25, maxZ: 40, h: 10, mat: 'brickTerrace', windows: ['w'] },
];

/** Low brick wall closing the west edge between the quay and the warehouse. */
export const WEST_WALL = { minX: -21, maxX: -20, minZ: -18, maxZ: -10, h: 2.5 };

export const STREET_GAP = { minX: -4, maxX: 4 };
export const BARRICADE = { minX: -4, maxX: 4, z: 20.1 };
export const ALLEY = { minX: -20, maxX: -14, minZ: 14, maxZ: 20 };

export const PHOTOGRAPHER_CART = { x: -6, z: 6, deckY: 0.9, len: 2.6, width: 1.5 };
/** Press camera on its tripod (on the cart). Lens height ~2.2 m, facing the stand-off. */
export const CAMERA_TRIPOD = { x: -5.56, z: 5.46, baseY: 0.9, lensY: 2.2, lookAt: [7, -10] };
export const POSE_MARK = [-3, 2];
export const CRATE_LANDING = [-4.5, 4];

export const SPEAKER_CRATES = { x: -2, z: -5, h: 1.5 };
export const NOTES_CRATE = { x: -3.2, z: -4.2, size: 0.8 };

/** 1920s flatbed lorry, cab at the south end, tail towards the river. */
export const LORRY = { x: 8, z: -14, width: 2.2, length: 6, cabDoor: [9.5, -12] };

export const DOG_SACKS = { x: -7, z: -15, w: 1.8, d: 1.2, h: 0.6 };

export const HORSE = { x: -8.5, z: 12, post: [-9.4, 10.7], cart: [-8.5, 14.6] };
/**
 * Duchess bolts (−8.5, 12) → (0, −2) → (7, −9), straight through the police line
 * (GAME_DESIGN §8 #15). Extra points: west of the photographer's cart, and a
 * run-out east of the lorry where she stops.
 */
export const HORSE_BOLT = [[-8.5, 12], [-8.3, 4], [0, -2], [7, -9], [12.5, -12.5]];
/** Where the dog stands to bark at the horse (in front of her head). */
export const DOG_BARK_SPOT = [-8.2, 9.6];
/** Open spots NPCs can route through when a straight line is blocked. */
export const NAV_HUBS = [[-8, -8], [-8, 8], [0, 0], [8, 0], [0, 12], [-12, 15], [4, -13], [-5, -12]];

export const BARREL = [-9, -3];
export const SMALL_CRATE_STACK = [13, 4];

/** Decorative cargo stacks (outside the sneak strip behind the police). */
export const CARGO_STACKS = [
  { x: -18, z: -15.5, w: 2.4, d: 1.8, h: 2.2 },
  { x: 17.5, z: -12, w: 2, d: 3, h: 1.8 },
  { x: 16.5, z: 9, w: 1.6, d: 1.6, h: 1.4 },
  { x: -19, z: 16.5, w: 1.2, d: 2, h: 1.2 },
];

/** Gas lamps (each gets a warm point light; keep ≤ 8). */
export const GAS_LAMPS = [
  [-9.8, -16.8], [1.5, -16.8], [15, -16.8],
  [-10.4, -6], [-10.4, 8.5], [10.4, 4.5],
  [6, 17.4], [-13.6, 19.3],
];
export const LAMP_HEIGHT = 3.3;

/** Characters that stand on something: extra height added to their data spawn. */
export const STAND_HEIGHTS = { photographer: PHOTOGRAPHER_CART.deckY };

export const PLAYER = { radius: 0.35, height: 1.75, walkSpeed: 4, sprintSpeed: 6.5 };

/** Present-day: the time machine booth in the alley. */
export const BOOTH = [-17.5, 18.5];
