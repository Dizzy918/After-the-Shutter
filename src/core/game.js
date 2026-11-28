// The state machine (CLAUDE.md rule 1). It owns every state from GAME_DESIGN §3
// and is the only thing that switches scenes. Each state: enter(params), update(dt), exit().
//
// TITLE → (first run) PRESENT_BASELINE → TRAVEL_OUT → PAST (60 s) → SHUTTER
//       → TRAVEL_BACK → PRESENT_CHANGED → booth → TRAVEL_OUT → …
// PAUSED sits on top of a playable state without exiting it.
import { createRunClock } from './clock.js';
import { resolveEnding, posedInFrame, extraEndings, echoDressings } from '../gameplay/endings.js';
import { POSE_MARK } from '../world/layout.js';
import { t } from './text.js';
import { travelFx, TRAVEL_OUT as TRAVEL_OUT_FX, TRAVEL_BACK as TRAVEL_BACK_FX } from '../world/travelFx.js';
const TRAVEL_FX = { out: TRAVEL_OUT_FX, back: TRAVEL_BACK_FX };

/** Travel flash timing (seconds): fade to white, hold, fade back. */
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
    const changed = game.world !== world;
    game.world = world;
    game.scene = world.scene;
    game.colliders = world.colliders;
    game.post?.setWorld(name);
    game.audio?.ambience(name === 'past' ? 'amb_1926_loop' : 'amb_present_loop');
    game.audio?.music(name === 'past' ? 'music_1926_loop' : 'music_present_loop');
    if (changed) game.audio?.stopLoops();
    game.audio?.setScene?.(game.worlds[name]?.scene ?? null, name);
    if (changed) game.speech?.clear();
    world.scene.add(game.player.object);
    game.worldItems.showHand(name === 'past'); // the held item stays in 1926
  }

  function placePlayerAt(x, z, facing) {
    game.player.teleport(x, z, facing[0], facing[1]);
    game.cameraRig.setYawFromDirection(facing[0], facing[1]);
    game.cameraRig.setPitch(0.28);
    game.cameraRig.follow(0, game.player.position, true);
  }

  /** Where the camera looks when stepping out of the booth: the middle of the plaza, not the alley wall. */
  const PLAZA_VIEW = [1, 3];

  function placePlayerAtBoothExit() {
    const e = game.worlds.present.booth.exit;
    const dx = PLAZA_VIEW[0] - e.x;
    const dz = PLAZA_VIEW[1] - e.z;
    const len = Math.hypot(dx, dz) || 1;
    placePlayerAt(e.x, e.z, [dx / len, dz / len]);
  }

  function playStep(dt) {
    game.cameraRig.look();
    game.player.update(dt, game.cameraRig.yaw);
    game.cameraRig.follow(dt, game.player.position);
    game.world.update(dt);
  }

  /**
   * Present-day interactions: the booth ("Travel") and the ending's plaque ("Read").
   * @returns {boolean} true when the player chose to travel
   */
  function presentInteract(label) {
    const p = game.player.position;
    const card = game.ui.plaqueCard;
    const plaque = game.worlds.present.plaque;
    const near = (pos, reach) => Math.hypot(p.x - pos.x, p.z - pos.z) <= reach;
    if (card.open) {
      game.ui.prompt.hide();
      if (game.input.wasPressed('KeyE') || !plaque || !near(plaque.position, plaque.reach + 0.6)) card.hide();
      return false;
    }
    if (near(game.worlds.present.booth.position, BOOTH_REACH)) {
      game.ui.prompt.show('E', label);
      return game.input.wasPressed('KeyE');
    }
    if (plaque && near(plaque.position, plaque.reach)) {
      game.ui.prompt.show('E', t('hud.read'));
      if (game.input.wasPressed('KeyE')) card.show(currentEnding()?.plaque ?? {});
      return false;
    }
    game.ui.prompt.hide();
    return false;
  }

  let shownEnding = null;
  const currentEnding = () => shownEnding;
  const endingById = (id) => game.data.endings.endings.find((e) => e.id === id) ?? null;

  /** Mark an ending as found (and keep its newest photo). @returns {boolean} true if new */
  function recordEnding(id, photo) {
    const found = { ...game.save.get('endings') };
    const isNew = !found[id];
    found[id] = { foundAt: new Date().toISOString() };
    game.save.set('endings', found);
    if (photo) game.save.set('photos', { ...game.save.get('photos'), [id]: photo });
    return isNew;
  }

  /** Put the present into an ending's state (dressing, plaque) and remember it. */
  function showEnding(params) {
    shownEnding = endingById(params.endingId);
    // Jumping straight to an ending (debug, ?ending=) shows it alone.
    const echoes = params.direct ? [] : echoDressings(shownEnding, extraEndings(game.flags.all(), game.data.endings, params.endingId));
    game.worlds.present.showEnding(shownEnding, { photo: params.photo ?? null, echoes });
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
        game.audio?.music(['music_title', 'music_1926_loop']);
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
        shownEnding = null;
        game.worlds.present.showEnding(null);
        placePlayerAtBoothExit();
        if (!game.save.get('firstRunDone')) game.ui.arrival.beats(t.list('baselineIntro'));
      },
      update(dt) {
        playStep(dt);
        if (presentInteract(t('travel.travel'))) go('TRAVEL_OUT');
      },
      exit() {
        game.ui.prompt.hide();
        game.ui.arrival.clear();
      },
    },

    TRAVEL_OUT: {
      t: 0,
      swapped: false,
      enter() {
        this.t = 0;
        this.swapped = false;
        game.audio?.sfx('travel_charge');
        game.audio?.sfx('travel_whoosh', { delay: TRAVEL_FX.out.charge * 0.85 });
        game.ui.prompt.hide();
        // Today freezes into glass, cracks and bursts towards you before the flash.
        game.shatter?.capture();
        game.shatter?.play({ crack: 0.14, fly: 0.62 });
      },
      update(dt) {
        this.t += dt;
        const fx = travelFx(this.t, 'out');
        game.ui.flash.set(fx.flash);
        game.post?.setTravel?.(fx);
        game.cameraRig.setFovKick?.(fx.fov);
        if (!this.swapped && fx.swap) {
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
        if (fx.done) go('PAST');
      },
      exit() {
        game.ui.flash.set(0);
        game.post?.setTravel?.(null);
        game.cameraRig.setFovKick?.(0);
      },
    },

    PAST: {
      playable: true,
      /** Set when an officer saw a theft: freeze, shout, fade to black. */
      arrest: null,
      enter() {
        this.arrest = null;
        this.lastWhole = 99;
        this.countdown = 0;
        clock.reset();
        clock.start();
        if (!game.save.get('firstRunDone')) {
          game.save.set('firstRunDone', true);
          // First run ever: the writer's onboarding hints, one after another.
          t.list('firstRunHints').forEach((line, i) => game.cast?.later(0.8 + i * 3.2, () => game.ui.toasts.show(line, 4)));
        }
      },
      update(dt) {
        if (this.arrest) {
          this.arrest.t += dt;
          game.world.update(dt);
          game.cameraRig.follow(dt, game.player.position);
          game.ui.flash.set((this.arrest.t - ARREST.shout) / ARREST.fade, '#000');
          if (this.arrest.t >= ARREST.shout + ARREST.fade) go('TRAVEL_BACK', { endingId: 'arrested', fromBlack: true, photo: null, isNew: this.arrestNew });
          return;
        }
        clock.update(dt);
        game.timeLeft = clock.left;
        game.ui.hud.setTimer(clock.left);
        this.lastSeconds(clock.left);
        playStep(dt);
        game.interactions.update(dt);
        updateInventoryHud();
        if (clock.done) go('SHUTTER');
      },
      /** Ticking in the last 10 s; the photographer counts down in the last 4 s (GAME_DESIGN §7). */
      lastSeconds(left) {
        const whole = Math.ceil(left);
        if (whole !== this.lastWhole) {
          this.lastWhole = whole;
          if (whole <= 10 && whole > 0) game.audio?.sfx('clock_tick', { volume: whole <= 3 ? 1 : 0.7 });
        }
        const lines = t.list('countdown.photographer');
        const step = lines.length ? lines.length - Math.ceil(left) + 1 : 0; // 4 lines: at 4, 3, 2, 1 s left
        if (lines.length && left <= lines.length && step > this.countdown) {
          if (this.countdown === 0) game.audio?.sfx('vo_whitlock_countdown', { at: game.cast?.npcs.photographer?.object, ref: 8 });
          this.countdown = step;
          const who = game.cast?.npcs.photographer;
          if (who) game.speech.say(who.object, lines[Math.min(step, lines.length) - 1], { height: 2.8, seconds: 1.1 });
        }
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
      result: null,
      enter() {
        this.t = 0;
        game.audio?.sfx('shutter_click');
        game.audio?.sfx('flash_pop', { delay: 0.05 });
        game.shatter?.capture(); // 1926 at the instant of the photograph, shattered on the way back
        // posed_in_frame is decided at t = 60 from where the player stands.
        if (posedInFrame(game.flags.all(), game.player.position, POSE_MARK)) game.flags.set('posed_in_frame');
        // The photograph, taken before the flash covers the screen.
        const photo = game.photo?.capture() ?? null;
        const endingId = resolveEnding(game.flags.all(), game.data.endings);
        const isNew = recordEnding(endingId, photo);
        this.result = { endingId, photo, isNew };
        game.onShutter?.(this.result);
      },
      update(dt) {
        this.t += dt;
        game.ui.flash.set(this.t / SHUTTER.flashIn);
        if (this.t >= SHUTTER.flashIn + SHUTTER.hold) go('TRAVEL_BACK', this.result);
      },
      exit() {},
    },

    TRAVEL_BACK: {
      t: 0,
      swapped: false,
      params: {},
      enter(params = {}) {
        this.t = 0; // arrives already covered by the shutter flash (or the arrest fade)
        this.swapped = false;
        this.params = params;
        this.colour = params.fromBlack ? '#000' : '#fffdf6';
        game.audio?.sfx('travel_whoosh', { delay: 0.2 });
        // Out of the white, the frozen 1926 frame cracks and blows apart to reveal today.
        if (params.fromBlack) game.shatter?.stop();
        else game.shatter?.play({ delay: 0.75, crack: 0.22, fly: 1.05, sepia: 0.55 });
      },
      update(dt) {
        this.t += dt;
        const fx = travelFx(this.t, 'back');
        game.ui.flash.set(fx.flash, this.colour);
        // After an arrest it's a plain fade from black; otherwise the photo comes to life.
        if (!this.params.fromBlack) {
          game.post?.setTravel?.(fx);
          game.cameraRig.setFovKick?.(fx.fov);
        }
        if (!this.swapped && fx.swap) {
          this.swapped = true;
          useWorld('present');
          showEnding(this.params);
          placePlayerAtBoothExit();
        }
        if (this.swapped) game.world.update(dt);
        if (fx.done) go('PRESENT_CHANGED', this.params);
      },
      exit() {
        game.ui.flash.set(0);
        game.post?.setTravel?.(null);
        game.cameraRig.setFovKick?.(0);
      },
    },

    PRESENT_CHANGED: {
      playable: true,
      t: 0,
      hinted: false,
      /**
       * @param {{ endingId: string, photo?: string|null, isNew?: boolean, direct?: boolean }} params
       *   direct: jump here without travelling (debug keys, ?ending=)
       */
      enter(params = {}) {
        this.t = 0;
        this.hinted = false;
        if (params.direct) {
          useWorld('present');
          showEnding(params);
          placePlayerAtBoothExit();
        }
        const ending = currentEnding();
        if (ending) {
          game.audio?.sfx('sting_ending', { delay: 0.6 });
          if (params.isNew) game.audio?.sfx('ending_unlock', { delay: 1.6 });
          const ordered = [...game.data.endings.endings].sort((a, b) => a.priority - b.priority);
          game.ui.arrival.play({
            ending,
            index: ordered.indexOf(ending) + 1,
            total: ordered.length,
            isNew: !!params.isNew,
            photo: params.photo ?? null,
            arrested: ending.id === 'arrested',
          });
        }
      },
      update(dt) {
        this.t += dt;
        playStep(dt);
        if (!this.hinted && this.t >= BOOTH_HINT_AFTER) {
          this.hinted = true;
          game.ui.toasts.show(t('hints.boothWaiting'));
        }
        if (presentInteract(t('travel.again'))) go('TRAVEL_OUT');
        // Quick replay: straight back to 1926 without walking to the booth.
        else if (this.t > 0.8 && game.input.wasPressed('KeyR')) go('TRAVEL_OUT');
        game.ui.replayHint?.(this.t > 2);
      },
      exit() {
        game.ui.replayHint?.(false);
        game.ui.prompt.hide();
        game.ui.plaqueCard.hide();
        game.ui.arrival.clear();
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
    states.PAST.arrestNew = recordEnding('arrested', null);
    clock.stop();
    game.player.lock(10);
    game.interactions.hide();
    const p = game.player.position;
    officer.stop();
    officer.faceTowards(p.x, p.z);
    officer.play('gestureBig');
    game.speech.say(officer.object, game.data.interactions.arrest.bark, { loud: true, seconds: 3 });
    game.audio?.sfx('vo_hobbs_oi');
    game.audio?.sfx('whistle_police', { delay: 0.9 });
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
  // 1–9, 0, -, = : jump straight to ending 1…12 in the present.
  const keys = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
  const ordered = [...game.data.endings.endings].sort((a, b) => a.priority - b.priority);
  keys.forEach((code, i) => {
    if (!ordered[i]) return;
    game.debugActions[code] = {
      label: i === 0 ? '1–9 0 - = endings' : null,
      run: () => jumpToEnding(ordered[i].id),
    };
  });

  /** Debug / ?ending=: show an ending's present without playing (uses its saved photo, if any). */
  function jumpToEnding(id) {
    if (!endingById(id)) return false;
    go('PRESENT_CHANGED', { endingId: id, direct: true, photo: game.save.get('photos')[id] ?? null, isNew: false });
    return true;
  }

  return {
    go,
    jumpToEnding,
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
