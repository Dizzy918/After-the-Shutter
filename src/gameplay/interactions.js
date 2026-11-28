// Data-driven interactions (data/interactions.json): finds the best target in
// front of the player, shows "E — …" (or greyed "Needs: …"), runs it once per
// run (flag first, then the effect), plus item pickup (E), use (F) and drop (Q).
import { requirementMet, blockedText, targetScore, pickCandidate } from './interactionRules.js';
import { effects } from './effects.js';
import { t } from '../core/text.js';

const ACTION_TIME = 0.8; // seconds the player is frozen while acting (§7.3: ~1 s)
const GOSSIP_REACH = 2.6;
const GOSSIP_GAP = 3; // seconds between gossip lines
const PICKUP_TIME = 0.3;

/** How the traveller acts out each interaction (player.act). */
export const ACT_FOR = {
  pose_for_photo: 'proud',
  turn_camera: 'reach',
  take_notes: 'reach',
  steal_whistle: 'pickpocket',
  give_gin_sergeant: 'give',
  release_handbrake: 'reach',
  persuade_driver: 'give',
  pick_pocket_owner: 'pickpocket',
  unlock_doors: 'reach',
  pull_lever: 'pull',
  buy_gin: 'give',
  give_key_gang: 'give',
  bribe_paperboy: 'give',
  untie_horse: 'reach',
};

/**
 * @param {any} game needs data, player, inventory, flags, worldItems, worlds.past.npcs, ui.prompt, ui.toasts, input
 */
export function createInteractions(game) {
  const data = game.data.interactions;
  const itemsById = Object.fromEntries(data.items.map((i) => [i.id, i]));
  const world = data.interactions.filter((i) => i.target !== 'use_item');
  /** Item uses: the throw_ball interaction plus data.itemUses (whistle). */
  const usesByItem = {};
  for (const i of data.interactions) if (i.target === 'use_item') usesByItem[i.item] = i;
  for (const u of data.itemUses ?? []) usesByItem[u.item] = u;

  const done = new Set();
  let current = null;
  let gossipT = 0;
  let gossipIndex = 0;

  /** Mrs Doyle is close and in front of the player (GAME_DESIGN §14.2). */
  function nearLandlady() {
    const npc = game.worlds.past.npcs.byId.landlady;
    if (!npc) return false;
    const p = game.player.position;
    const dx = npc.position.x - p.x;
    const dz = npc.position.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > GOSSIP_REACH) return false;
    const f = game.player.facing;
    return (dx * Math.sin(f) + dz * Math.cos(f)) / Math.max(d, 1e-3) > 0.3;
  }

  /** A hint for an ending not found yet (the writer's endings.json hints), cycling. */
  function gossipLine() {
    const found = game.save?.get('endings') ?? {};
    const all = [...game.data.endings.endings].sort((a, b) => a.priority - b.priority).filter((e) => e.hint && e.condition !== 'true');
    const open = all.filter((e) => !found[e.id]);
    const pool = open.length ? open : all;
    if (!pool.length) return null;
    return pool[gossipIndex++ % pool.length].hint;
  }

  /** Where an interaction's target is right now ({x, z}), or null. */
  function targetPos(i) {
    if (i.position) return { x: i.position[0], z: i.position[2] };
    const npc = game.worlds.past.npcs.byId[i.target];
    return npc ? npc.position : null;
  }

  function candidates() {
    const p = game.player.position;
    const f = game.player.facing;
    const inv = game.inventory;
    const list = [];
    for (const i of world) {
      if (done.has(i.id)) continue;
      const pos = targetPos(i);
      if (!pos) continue;
      list.push({ kind: 'interaction', i, score: targetScore(p, f, pos), enabled: requirementMet(i, inv), needsSomething: !!i.requires });
    }
    for (const e of game.worldItems.list) {
      if (e.flight) continue;
      list.push({ kind: 'pickup', e, score: targetScore(p, f, e.mesh.position), enabled: true, needsSomething: false });
    }
    return list;
  }

  function showPrompt(c, gossip) {
    const prompt = game.ui.prompt;
    const extra = gossip ? { key: 'G', label: t('hud.gossip') } : undefined;
    if (!c) return gossip ? prompt.show('G', t('hud.gossip')) : prompt.hide();
    if (c.kind === 'pickup') return prompt.show('E', t('hud.pickUp', { item: (itemsById[c.e.itemId]?.name ?? c.e.itemId).toLowerCase() }), { extra });
    if (c.enabled) return prompt.show('E', c.i.prompt, { extra });
    return prompt.show('', blockedText(c.i, itemsById), { disabled: true, extra });
  }

  /** Bark above the speaker's head (cast knows who says what), else a toast. */
  function say(id, text) {
    if (!text) return;
    if (game.cast) game.cast.bark(id, text);
    else game.ui.toasts.show(text, 3.5);
  }

  /** Run an interaction: requirements are already met. */
  function run(i) {
    const inv = game.inventory;
    game.player.lock(ACTION_TIME);
    const at = targetPos(i);
    if (at) game.player.turnTowards?.(at.x, at.z);
    game.player.act?.(ACT_FOR[i.id] ?? 'reach', i.id === 'pose_for_photo' ? 2.5 : ACTION_TIME);
    if (i.consumesCoin) inv.spendCoin();
    if (i.consumes) inv.consume(i.consumes);
    if (i.gives) {
      const dropped = inv.take(i.gives);
      if (dropped) game.worldItems.dropAtPlayer(dropped);
    }
    done.add(i.id);
    if (i.setsFlag) game.flags.set(i.setsFlag);
    say(i.id, i.bark);
    if (i.theft) game.onTheft?.(i); // arrest rule (gameplay/arrest.js)
    effects[i.id]?.(game, i);
    game.audio?.interaction(i.id, { target: targetPos(i) ?? undefined, speaker: game.cast?.speakerOf?.(i.id) ?? undefined });
  }

  function pickUp(entry) {
    game.player.lock(PICKUP_TIME + 0.2);
    game.player.turnTowards?.(entry.mesh.position.x, entry.mesh.position.z);
    game.player.act?.('pickup', PICKUP_TIME + 0.15);
    game.worldItems.remove(entry);
    const dropped = game.inventory.take(entry.itemId);
    if (dropped) game.worldItems.dropAtPlayer(dropped);
    game.audio?.sfx('pickup');
  }

  /** F: use the held item (throw the ball, blow the whistle). */
  function useHeld() {
    const held = game.inventory.held;
    const use = held && usesByItem[held];
    if (!use) return;
    if (held === 'ball') {
      game.inventory.drop();
      game.worldItems.throwFromPlayer('ball');
    }
    game.player.lock(0.4);
    game.player.act?.(held === 'ball' ? 'throw' : held === 'whistle' ? 'whistle' : 'give', 0.9);
    if (use.setsFlag) game.flags.set(use.setsFlag);
    say(use.id, use.bark);
    effects[use.id]?.(game, use);
    game.audio?.interaction(use.id);
  }

  /** Q: drop the held item at the player's feet. */
  function dropHeld() {
    const id = game.inventory.drop();
    if (id) game.worldItems.dropAtPlayer(id);
    if (id) game.player.act?.('putDown', 0.45);
    if (id) game.audio?.sfx('drop');
  }

  return {
    /** Call every frame in PAST after the player moved. */
    update(dt) {
      game.worldItems.update(dt);
      if (game.player.locked) {
        game.player.lookAt?.(null);
        game.highlight?.set(null);
        current = null;
        game.worldItems.highlight(null);
        game.ui.prompt.hide();
        return;
      }
      gossipT -= dt;
      const gossip = nearLandlady();
      current = pickCandidate(candidates());
      showPrompt(current, gossip);
      // The traveller looks at what they could use.
      const look = current?.kind === 'pickup' ? current.e.mesh.position : current ? targetPos(current.i) : null;
      game.player.lookAt?.(look ? { x: look.x, y: current.kind === 'pickup' ? 0.3 : 1.3, z: look.z } : null);
      game.worldItems.highlight(current?.kind === 'pickup' ? current.e : null);
      game.highlight?.set(current?.enabled ? current : null);
      const input = game.input;
      if (input.wasPressed('KeyE') && current?.enabled) {
        if (current.kind === 'pickup') pickUp(current.e);
        else run(current.i);
      } else if (input.wasPressed('KeyF')) {
        useHeld();
      } else if (input.wasPressed('KeyQ')) {
        dropHeld();
      } else if (gossip && input.wasPressed('KeyG') && gossipT <= 0) {
        const line = gossipLine();
        if (line) {
          gossipT = GOSSIP_GAP;
          game.cast?.npcs.landlady?.play('gesture', 1.5);
          say('gossip', line);
        }
      }
    },
    /** "F — Throw" etc. for the HUD, or null if the held item has no use. */
    useHint() {
      const held = game.inventory.held;
      return (held && usesByItem[held]?.prompt) || null;
    },
    /** Name of an item from the data (for the HUD). */
    itemName: (id) => itemsById[id]?.name ?? id,
    hide() {
      current = null;
      game.highlight?.set(null);
      game.worldItems.highlight(null);
      game.ui.prompt.hide();
    },
    reset() {
      done.clear();
      gossipT = 0;
      this.hide();
    },
    /** For tests/debug: which interactions have run this run. */
    get done() {
      return [...done];
    },
    /** Debug/tests: the target position of an interaction id. */
    targetOf(id) {
      const i = data.interactions.find((x) => x.id === id);
      return i ? targetPos(i) : null;
    },
  };
}
