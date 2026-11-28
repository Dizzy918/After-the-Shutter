// Audio manager (CLAUDE.md: Web Audio through three's AudioListener).
// Every sound is looked up by name in public/assets/audio/{sfx,music,voice}
// (.mp3 or .ogg). Missing files are silently skipped, so the game works with
// any subset of the assets teammate's sounds. Browsers only allow audio after
// a user gesture: nothing loads or plays until unlock() (first click/key).
import * as THREE from 'three';
import { createAmbience } from './ambience.js';

const DIRS = ['sfx', 'music', 'voice'];
const EXTS = ['mp3', 'ogg'];
const MUSIC_FADE = 1.5;

/** Voice line per interaction id (ASSETS.md §4.3). */
export const VOICE_FOR = {
  pose_for_photo: 'vo_whitlock_holdstill',
  take_notes: 'vo_kearney_improvise',
  give_gin_sergeant: 'vo_hobbs_gin',
  release_handbrake: 'vo_pemberton_no',
  persuade_driver: 'vo_pemberton_joins',
  unlock_doors: 'vo_marlowe_tea',
  pull_lever: 'vo_tom_lunch',
  buy_gin: 'vo_doyle_gin',
  give_key_gang: 'vo_hartigan_key',
  bribe_paperboy: 'vo_alfie_strike_over',
};

/** Sound effects per interaction id: [name, delay seconds][]. */
export const SFX_FOR = {
  turn_camera: [['drop', 0]],
  take_notes: [['paper_rustle', 0]],
  steal_whistle: [['pickup', 0]],
  give_gin_sergeant: [['bottle_clink', 0], ['gulp', 1.2]],
  release_handbrake: [['lorry_roll', 0.2]],
  pick_pocket_owner: [['pickup', 0]],
  unlock_doors: [['door_unlock', 0], ['door_creak_open', 0.6]],
  pull_lever: [['crane_chain', 0]],
  buy_gin: [['coin_clink', 0], ['bottle_clink', 0.7]],
  give_key_gang: [['drop', 0]],
  bribe_paperboy: [['coin_clink', 0]],
  throw_ball: [['throw', 0]],
  untie_horse: [['horse_whinny', 0.3]],
  blow_whistle: [['whistle_police', 0]],
};

/**
 * @param {{ has: (p: string) => boolean, url: (p: string) => string }} assets
 * @param {THREE.Camera} camera
 * @param {{ master?: number, music?: number, sfx?: number }} [volumes] 0..1
 */
export function createAudio(assets, camera, volumes = {}) {
  /** name → url, for every file that exists (variants: footstep_cobble_1, _2…). */
  const files = new Map();
  for (const dir of DIRS) {
    // Names are only known from ASSETS.md, so probe the asset list by prefix instead.
    for (const path of assets.list?.(`assets/audio/${dir}/`) ?? []) {
      const m = path.match(/\/([^/]+)\.(mp3|ogg)$/);
      if (m && !files.has(m[1])) files.set(m[1], assets.url(path));
    }
  }
  const vol = { master: 0.8, music: 0.5, sfx: 0.8, ...volumes };
  let listener = null;
  let unlocked = false;
  /** @type {Map<string, Promise<AudioBuffer | null>>} */
  const buffers = new Map();
  /** @type {{ music: THREE.Audio | null, musicName: string | null, amb: THREE.Audio | null, ambName: string | null }} */
  const bed = { music: null, musicName: null, amb: null, ambName: null };
  let musicGain = null;
  let sfxGain = null;
  const layers = createAmbience({ listener: () => listener, out: () => sfxGain });
  let wantMusic = null;
  let wantAmb = null;
  const loops = new Map();
  const lastPlayed = new Map();
  /** Scene that point-sources are placed in (set by the world switch). */
  let scene = null;

  /**
   * A 3D source (round-2 item 28): attach to an object so the sound follows it,
   * or to a temporary anchor at a point. Loud events carry further (ref).
   * @returns {THREE.PositionalAudio}
   */
  function positional(at, ref = 4) {
    const a = new THREE.PositionalAudio(listener);
    a.setDistanceModel('inverse');
    a.setRefDistance(ref);
    a.setRolloffFactor(1.3);
    if (at.isObject3D) {
      at.add(a);
      a.position.set(0, 1.5, 0);
      a.userData.detach = () => at.remove(a);
    } else if (scene) {
      const anchor = new THREE.Object3D();
      anchor.position.set(at.x, at.y ?? 1.2, at.z);
      anchor.add(a);
      scene.add(anchor);
      a.userData.detach = () => scene?.remove(anchor);
    }
    return a;
  }

  function load(name) {
    if (!files.has(name) || !listener) return Promise.resolve(null);
    if (!buffers.has(name)) {
      buffers.set(name, new THREE.AudioLoader().loadAsync(files.get(name)).catch((err) => {
        console.warn(`[audio] ${name} failed to load`, err);
        return null;
      }));
    }
    return buffers.get(name);
  }

  /** All existing variants of a name: `footstep_cobble` → footstep_cobble_1, _2… */
  function variants(name) {
    if (files.has(name)) return [name];
    const out = [];
    for (const k of files.keys()) if (k.startsWith(`${name}_`) && /_\d+$/.test(k)) out.push(k);
    return out;
  }

  function applyVolumes() {
    if (!listener) return;
    listener.setMasterVolume(vol.master);
    musicGain.gain.value = vol.music;
    sfxGain.gain.value = vol.sfx;
  }

  /** Must be called from a click/key handler (autoplay rules). */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    listener = new THREE.AudioListener();
    camera.add(listener);
    const ctx = listener.context;
    musicGain = ctx.createGain();
    sfxGain = ctx.createGain();
    musicGain.connect(listener.getInput());
    sfxGain.connect(listener.getInput());
    applyVolumes();
    if (ctx.state === 'suspended') ctx.resume();
    if (wantMusic) music(wantMusic);
    if (wantAmb) ambience(wantAmb);
    layers.restart();
    // Preload the small sounds in the background.
    for (const k of files.keys()) if (!k.startsWith('music_') && !k.startsWith('amb_')) load(k);
  }

  /** Route a THREE.Audio through a group gain (music or sfx) instead of straight to the listener. */
  function route(audio, gain) {
    audio.gain.disconnect();
    audio.gain.connect(gain);
  }

  /**
   * Play a one-shot sound effect (or voice line).
   * @param {string} name file name without extension (variants are picked at random)
   * @param {{ volume?: number, rate?: number, delay?: number, minGap?: number, at?: any, ref?: number }} [o]
   *   at: an Object3D to follow or a point {x, y, z} → 3D positional sound
   */
  function sfx(name, o = {}) {
    if (!unlocked) return;
    const list = variants(name);
    if (!list.length) return;
    const now = performance.now() / 1000;
    if (o.minGap && now - (lastPlayed.get(name) ?? -99) < o.minGap) return;
    lastPlayed.set(name, now);
    const pick = list[Math.floor(Math.random() * list.length)];
    const fire = () =>
      load(pick).then((buf) => {
        if (!buf) return;
        const a = o.at ? positional(o.at, o.ref) : new THREE.Audio(listener);
        route(a, sfxGain);
        a.setBuffer(buf);
        a.setVolume(o.volume ?? 1);
        a.setPlaybackRate(o.rate ?? 1);
        a.play();
        a.source.onended = () => {
          a.disconnect();
          a.userData.detach?.();
        };
      });
    if (o.delay) setTimeout(fire, o.delay * 1000);
    else fire();
  }

  /** Start/stop a looping effect (gallop, dog run); `at` makes it follow an object in 3D. */
  function loop(name, on, volume = 1, at = null) {
    if (!unlocked) return;
    const cur = loops.get(name);
    if (!on) {
      if (cur?.isPlaying) cur.stop();
      cur?.userData.detach?.();
      loops.delete(name);
      return;
    }
    if (cur) return;
    const a = at ? positional(at, 5) : new THREE.Audio(listener);
    loops.set(name, a);
    load(name).then((buf) => {
      if (!buf || loops.get(name) !== a) return;
      route(a, sfxGain);
      a.setBuffer(buf);
      a.setLoop(true);
      a.setVolume(volume);
      a.play();
    });
  }

  /** Cross-fade one bed (music or ambience) to `name` (null = silence). */
  function crossfade(slot, nameSlot, name, gain, volume) {
    if (bed[nameSlot] === name) return;
    const old = bed[slot];
    if (old) {
      const g = old.gain.gain;
      const t = listener.context.currentTime;
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0, t + MUSIC_FADE);
      setTimeout(() => old.isPlaying && old.stop(), MUSIC_FADE * 1000 + 50);
    }
    bed[slot] = null;
    bed[nameSlot] = name;
    if (!name || !files.has(name)) return;
    load(name).then((buf) => {
      if (!buf || bed[nameSlot] !== name) return;
      const a = new THREE.Audio(listener);
      route(a, gain);
      a.setBuffer(buf);
      a.setLoop(true);
      const g = a.gain.gain;
      const t = listener.context.currentTime;
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(volume, t + MUSIC_FADE);
      a.play();
      bed[slot] = a;
    });
  }

  /** @param {string | null} name first existing of a name or list of fallbacks */
  function music(name) {
    const pick = [].concat(name ?? []).find((n) => files.has(n)) ?? null;
    wantMusic = name;
    if (unlocked) crossfade('music', 'musicName', pick, musicGain, 1);
  }

  function ambience(name) {
    wantAmb = name;
    if (unlocked) crossfade('amb', 'ambName', files.has(name) ? name : null, sfxGain, 0.6);
  }

  /** A soft two-note bell (synthesised): "you changed something". */
  function chime() {
    if (!unlocked) return;
    const ctx = listener.context;
    const t0 = ctx.currentTime + 0.02;
    for (const [freq, at] of [[880, 0], [1318.5, 0.11]]) {
      for (const [mult, amp] of [[1, 0.22], [2.01, 0.07], [3.02, 0.03]]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = freq * mult;
        g.gain.setValueAtTime(0, t0 + at);
        g.gain.linearRampToValueAtTime(amp, t0 + at + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 1.4 / mult);
        o.connect(g);
        g.connect(sfxGain);
        o.start(t0 + at);
        o.stop(t0 + at + 1.5);
      }
    }
  }

  return {
    unlock,
    chime,
    get unlocked() {
      return unlocked;
    },
    /** Which sound names exist (debug / tests). */
    names: () => [...files.keys()],
    sfx,
    loop,
    music,
    ambience,
    /**
     * Interaction cues: its sound effects (at the target) and voice line (from the speaker).
     * @param {string} id
     * @param {{ target?: any, speaker?: any }} [where] points or objects; omitted → plain stereo
     */
    interaction(id, where = {}) {
      for (const [name, delay] of SFX_FOR[id] ?? []) sfx(name, { delay, at: where.target, ref: 5 });
      if (VOICE_FOR[id]) sfx(VOICE_FOR[id], { volume: 1, delay: 0.15, at: where.speaker, ref: 6 });
    },
    /** The scene point-sources go into (call when the world changes). */
    setScene(s, world) {
      scene = s;
      if (world) layers.setWorld(world, s);
    },
    /** Per-frame: the synthesised ambience layers' one-shots (gulls, horn, birds). */
    update(dt) {
      layers.update(dt);
    },
    stopLoops() {
      for (const name of [...loops.keys()]) loop(name, false);
    },
    /** @param {{ master?: number, music?: number, sfx?: number }} v */
    setVolumes(v) {
      Object.assign(vol, v);
      applyVolumes();
    },
    get volumes() {
      return { ...vol };
    },
  };
}
