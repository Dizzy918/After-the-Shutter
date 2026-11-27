// Pure rules for interactions: requirements, prompt text, which target wins.
// Kept free of DOM/Three.js so they are unit-tested.
import { t } from '../core/text.js';

export const REACH = 2.0; // metres (GAME_DESIGN §7.3)
export const FACING_HALF_ANGLE = (75 * Math.PI) / 180; // "roughly face it"
export const CLOSE_ENOUGH_ANY_ANGLE = 0.9; // this close, facing doesn't matter

/**
 * @param {{ requires: string | null }} interaction
 * @param {{ held: string | null, hasCoin: boolean }} inv
 */
export function requirementMet(interaction, inv) {
  const r = interaction.requires;
  if (!r) return true;
  if (r === 'coin') return inv.hasCoin;
  return inv.held === r;
}

/**
 * Greyed text for a missing requirement, from the data when the writer gave one.
 * @param {{ requires: string | null, blocked?: string }} interaction
 * @param {Record<string, { name: string }>} itemsById
 */
export function blockedText(interaction, itemsById) {
  if (interaction.blocked) return interaction.blocked;
  const r = interaction.requires;
  if (r === 'coin') return t('hud.noMoney');
  return t('hud.needs', { item: itemsById[r]?.name ?? r });
}

/**
 * Is a target in range and roughly in front of the player?
 * @param {{x:number, z:number}} player
 * @param {number} facing player yaw (forward = (sin, cos))
 * @param {{x:number, z:number}} target
 * @param {number} [reach]
 * @returns {number} a score (lower is better) or Infinity when out of range
 */
export function targetScore(player, facing, target, reach = REACH) {
  const dx = target.x - player.x;
  const dz = target.z - player.z;
  const dist = Math.hypot(dx, dz);
  if (dist > reach) return Infinity;
  if (dist < CLOSE_ENOUGH_ANY_ANGLE) return dist;
  let diff = Math.atan2(dx, dz) - facing;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > FACING_HALF_ANGLE) return Infinity;
  return dist + Math.abs(diff) * 0.6;
}

/**
 * Pick the one prompt to show. Several interactions can share a target
 * (the sergeant: steal the whistle / offer the gin), so at equal targets:
 * an enabled interaction that uses what you're holding beats one with no
 * requirement, which beats a blocked one. Closer/better-faced targets win first.
 * @template {{ score: number, enabled: boolean, needsSomething: boolean }} C
 * @param {C[]} candidates
 * @returns {C | null}
 */
export function pickCandidate(candidates) {
  let best = null;
  let bestKey = Infinity;
  for (const c of candidates) {
    if (c.score === Infinity) continue;
    const rank = c.enabled ? (c.needsSomething ? 0 : 1) : 2;
    // Rank dominates only between candidates at (nearly) the same spot.
    const key = Math.round(c.score * 2) * 10 + rank;
    if (key < bestKey) {
      bestKey = key;
      best = c;
    }
  }
  return best;
}
