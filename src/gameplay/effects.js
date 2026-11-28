// What each interaction does in 1926 beyond setting its flag (GAME_DESIGN §8).
// interactions.js sets the flag first, then calls the effect: visual
// consequences are a bonus, endings come from flags only (rule 6).
//
// Keys are interaction ids from data/interactions.json plus item-use ids.

/** @type {Record<string, (game: any, interaction: any) => void>} */
export const effects = {
  pose_for_photo: (g) => g.cast.pose(),
  turn_camera: (g) => g.cast.props.turnCamera(),
  take_notes: (g) => g.cast.takeNotes(),
  steal_whistle: () => {}, // theft: the arrest rule runs in interactions.js
  give_gin_sergeant: (g) => g.cast.police.sergeantDrinks(),
  release_handbrake: (g) => g.cast.lorry.roll('handbrake'),
  persuade_driver: (g) => g.cast.driverJoins(),
  pick_pocket_owner: () => {}, // theft
  unlock_doors: (g) => g.cast.doorsOpened(),
  pull_lever: (g) => g.cast.leverPulled(),
  buy_gin: (g) => g.cast.landladySells(),
  give_key_gang: (g) => g.cast.gangTakesKey(),
  bribe_paperboy: (g) => g.cast.paperboy.bribed(),
  throw_ball: () => {}, // the dog reacts to where the ball lands (worldItems.onLand)
  untie_horse: (g) => g.cast.horse.untie(),
  blow_whistle: (g) => g.cast.police.whistle({ x: g.player.position.x, z: g.player.position.z }),
};
