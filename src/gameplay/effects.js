// What each interaction does in 1926 beyond setting its flag (GAME_DESIGN §8).
// Phase 3: stubs — the flag is already set by interactions.js before these run.
// Phase 4 fills these in (chain reactions, NPC behaviours, sounds).
//
// Each entry: (game, interaction) => void. Keys are interaction ids from
// data/interactions.json, plus item-use ids (e.g. 'blow_whistle').

/** @type {Record<string, (game: any, interaction: any) => void>} */
export const effects = {};
