// The state machine (CLAUDE.md rule 1). It owns every state from GAME_DESIGN §3
// and is the only thing that switches scenes. Each state: enter(params), update(dt), exit().
//
// TITLE → (first run) PRESENT_BASELINE → TRAVEL_OUT → PAST (60 s) → SHUTTER
//       → TRAVEL_BACK → PRESENT_CHANGED → booth → TRAVEL_OUT → …
// PAUSED sits on top of a playable state without exiting it.
import { createRunClock } from './clock.js';
import { t } from './text.js';

/** Travel flash timing (seconds): fade to white, hold, fade back. */
const TRAVEL = { fadeIn: 0.35, hold: 0.2, fadeOut: 0.9 };
const SHUTTER = { flashIn: 0.06, hold: 0.55 };
const BOOTH_REACH = 2.4;
const BOOTH_HINT_AFTER = 20;
/** Arrest: the shout, then the fade to black (~1.5 s in all). */
const ARREST = { shout: 0.5, fade: 1.0 };

/**
 * @param {any} game shared context: worlds, player, cameraRig, input, save, ui (flash, hud, prompt, toasts, title, pause), data
 */
export function createStateMachine(game) {
  const clock = createRunClock();
  game.clock = clock;
  /** @type {Record<string, any>} */
  let current = null;
  let pausedFrom = null;
  let pausedAt = 0;

  // ---- helpers ------------------------------------------------------------

  function useWorld(name) {
    const world = game.worlds[name];
    game.world = world;
    game.scene = world.scene;
    game.colliders = world.colliders;
    if (game.world !== world) game.speech?.clear();
    world.scene.add(game.player.object);
    game.worldItems.showHand(name === 'past'); // the held item stays in 1926
  }

  function placePlayerAt(x, z, facing) {
    game.player.teleport(x, z, facing[0], facing[1]);
    game.cameraRig.setYawFromDirection(facing[0], facing[1]);
    game.cameraRig.setPitch(0.28);
    game.cameraRig.follow(0, game.player.position, true);
  }

  function placePlayerAtBoothExit() {
    const e = game.worlds.present.booth.exit;
    placePlayerAt(e.x, e.z, e.facing);
  }

  function playStep(dt) {
    game.cameraRig.look();
    game.player.update(dt, game.cameraRig.yaw);
    game.cameraRig.follow(dt, game.player.position);
    game.world.update(dt);
  }

  /** Show the booth prompt when close; returns true when E is pressed. */
  function boothInteract(label) {
    const booth = game.worlds.present.booth.position;
    const p = game.player.position;
    if (Math.hypot(p.x - booth.x, p.z - booth.z) <= BOOTH_REACH) {
      game.ui.prompt.show('E', label);
      return game.input.wasPressed('KeyE');
    }
    game.ui.prompt.hide();
    return false;
  }

  function updateInventoryHud() {
    const inv = game.inventory;
    game.ui.hud.setInventory({
      itemId: inv.held,
      name: inv.held ? game.interactions.itemName(inv.held) : '',
      useHint: game.interactions.useHint(),
      coins: inv.coins,
    });
  }

  function travelAlpha(t) {
    if (t < TRAVEL.fadeIn) return t / TRAVEL.fadeIn;
    if (t < TRAVEL.fadeIn + TRAVEL.hold) return 1;
    return 1 - (t - TRAVEL.fadeIn - TRAVEL.hold) / TRAVEL.fadeOut;
  }
  const TRAVEL_TOTAL = TRAVEL.fadeIn + TRAVEL.hold + TRAVEL.fadeOut;

  function foundCount() {
    const found = game.save.get('endings');
    return game.data.endings.endings.filter((e) => found[e.id]).length;
  }

  // ---- states -------------------------------------------------------------

  const states = {
    TITLE: {
      t: 0,
      enter() {
        this.t = 0;
        useWorld('past');
        game.worlds.past.reset();
        game.player.object.visible = false;
        game.ui.title.show({
          canContinue: game.save.get('firstRunDone'),
          found: foundCount(),
          total: game.data.endings.endings.length,
        });
      },
      update(dt) {
        // Slow drift over the river, looking at the foggy wharf.
        this.t += dt;
        const x = 2 + Math.sin(this.t * 0.07) * 9;
        game.camera.position.set(x, 5.5, -27);
        game.camera.lookAt(x * 0.4, 1.5, 0);
      },
      exit() {
        game.ui.title.hide();
        game.player.object.visible = true;
      },
    },

    PRESENT_BASELINE: {
      playable: true,
      enter() {
        useWorld('present');
        game.worlds.present.showEnding(null);
        placePlayerAtBoothExit();
      },
      update(dt) {
        playStep(dt);
        if (boothInteract(t('travel.travel'))) go('TRAVEL_OUT');
      },
      exit() {
        game.ui.prompt.hide();
      },
    },

    TRAVEL_OUT: {
      t: 0,
      swapped: false,
      enter() {
        this.t = 0;
        this.swapped = false;
        game.ui.prompt.hide();
      },
      update(dt) {
        this.t += dt;
        game.ui.flash.set(travelAlpha(this.t));
        if (!this.swapped && this.t >= TRAVEL.fadeIn) {
          this.swapped = true;
          // The past resets completely at the start of every run.
          game.worlds.past.reset();
          useWorld('past');
          game.player.reset();
          const f = game.player.spawnFacing;
          game.cameraRig.setYawFromDirection(f[0], f[1]);
          game.cameraRig.setPitch(0.28);
          game.cameraRig.follow(0, game.player.position, true);
        }
        if (this.swapped) game.world.update(dt);
        if (this.t >= TRAVEL_TOTAL) go('PAST');
      },
      exit() {
        game.ui.flash.set(0);
      },
    },

    PAST: {
      playable: true,
      /** Set when an officer saw a theft: freeze, shout, fade to black. */
      arrest: null,
      enter() {
        this.arrest = null;
        clock.reset();
        clock.start();
        if (!game.save.get('firstRunDone')) game.save.set('firstRunDone', true);
      },
      update(dt) {
        if (this.arrest) {
          this.arrest.t += dt;
          game.world.update(dt);
          game.cameraRig.follow(dt, game.player.position);
          game.ui.flash.set((this.arrest.t - ARREST.shout) / ARREST.fade, '#000');
          if (this.arrest.t >= ARREST.shout + ARREST.fade) go('TRAVEL_BACK', { endingId: 'arrested', fromBlack: true });
          return;
        }
        clock.update(dt);
        game.timeLeft = clock.left;
        game.ui.hud.setTimer(clock.left);
        playStep(dt);
        game.interactions.update(dt);
        updateInventoryHud();
        if (clock.done) go('SHUTTER');
      },
      exit() {
        clock.stop();
        game.timeLeft = null;
        game.ui.hud.setTimer(null);
        game.ui.hud.setInventory(null);
        game.interactions.hide();
      },
    },

    SHUTTER: {
      t: 0,
      enter() {
        this.t = 0;
        // Phase 5: capture the photograph here, before the flash covers the screen.
        game.onShutter?.();
      },
      update(dt) {
        this.t += dt;
        game.ui.flash.set(this.t / SHUTTER.flashIn);
        if (this.t >= SHUTTER.flashIn + SHUTTER.hold) go('TRAVEL_BACK', { endingId: null });
      },
      exit() {},
    },

    TRAVEL_BACK: {
      t: 0,
      swapped: false,
      params: {},
      enter(params = {}) {
        this.t = TRAVEL.fadeIn; // arrives already covered by the shutter flash (or the arrest fade)
        this.swapped = false;
        this.params = params;
        this.colour = params.fromBlack ? '#000' : '#fffdf6';
      },
      update(dt) {
        this.t += dt;
        game.ui.flash.set(travelAlpha(this.t), this.colour);
        if (!this.swapped && this.t >= TRAVEL.fadeIn + TRAVEL.hold / 2) {
          this.swapped = true;
          useWorld('present');
          const ending = game.data.endings.endings.find((e) => e.id === this.params.endingId) ?? null;
          game.worlds.present.showEnding(ending);
          placePlayerAtBoothExit();
        }
        if (this.swapped) game.world.update(dt);
        if (this.t >= TRAVEL_TOTAL) go('PRESENT_CHANGED', this.params);
      },
      exit() {
        game.ui.flash.set(0);
      },
    },

    PRESENT_CHANGED: {
      playable: true,
      t: 0,
      hinted: false,
      enter() {
        this.t = 0;
        this.hinted = false;
      },
      update(dt) {
        this.t += dt;
        playStep(dt);
        if (!this.hinted && this.t >= BOOTH_HINT_AFTER) {
          this.hinted = true;
          game.ui.toasts.show(t('hints.boothWaiting'));
        }
        if (boothInteract(t('travel.again'))) go('TRAVEL_OUT');
      },
      exit() {
        game.ui.prompt.hide();
      },
    },

    PAUSED: {
      enter() {
        game.ui.pause.show();
      },
      update() {},
      exit() {
        game.ui.pause.hide();
      },
    },
  };
  for (const [name, s] of Object.entries(states)) s.name = name;

  // ---- transitions --------------------------------------------------------

  /** Switch state (the only way scenes change). */
  function go(name, params) {
    const next = states[name];
    if (!next) throw new Error(`Unknown state ${name}`);
    if (current === states.PAUSED) {
      states.PAUSED.exit();
      current = pausedFrom;
      pausedFrom = null;
    }
    current?.exit();
    current = next;
    current.enter(params);
  }

  /** An officer saw a theft: the run ends with ending 1 (GAME_DESIGN §7.4). */
  function arrest(officer) {
    if (current !== states.PAST || states.PAST.arrest) return;
    states.PAST.arrest = { t: 0, officer };
    game.flags.set('arrested');
    clock.stop();
    game.player.lock(10);
    game.interactions.hide();
    const p = game.player.position;
    officer.stop();
    officer.faceTowards(p.x, p.z);
    officer.play('gestureBig');
    game.speech.say(officer.object, game.data.interactions.arrest.bark, { loud: true, seconds: 3 });
  }

  function pause() {
    if (!current?.playable) return;
    pausedFrom = current;
    pausedAt = performance.now();
    current = states.PAUSED;
    current.enter();
  }

  function resume() {
    if (current !== states.PAUSED) return;
    states.PAUSED.exit();
    current = pausedFrom;
    pausedFrom = null;
  }

  // Pause when the mouse is released (Esc) or with Esc when it wasn't captured.
  document.addEventListener('pointerlockchange', () => {
    if (!game.input.locked) pause();
  });
  game.input.onKey((code) => {
    if (code !== 'Escape') return;
    if (current === states.PAUSED) {
      // Ignore the same Esc that just released the mouse and paused us.
      if (performance.now() - pausedAt > 300) resume();
    } else {
      pause();
    }
  });

  // Debug keys for the run timer (active only with ?debug).
  game.debugActions = game.debugActions ?? {};
  game.debugActions.KeyT = { label: 'T +10 s', run: () => current === states.PAST && clock.add(10) };
  game.debugActions.KeyY = { label: 'Y end run', run: () => current === states.PAST && clock.end() };

  return {
    go,
    arrest,
    pause,
    resume,
    update(dt) {
      current?.update(dt);
    },
    get name() {
      return current?.name ?? '—';
    },
    get playable() {
      return !!current?.playable;
    },
    states,
  };
}
