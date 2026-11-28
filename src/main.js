// Boot: renderer, the shared `game` context, resize, and the single update loop.
// All per-frame logic runs through the state machine in core/game.js.
import * as THREE from 'three';
import './ui/styles.css';
import characters from '../data/characters.json';
import interactions from '../data/interactions.json';
import endings from '../data/endings.json';
import { createInput } from './core/input.js';
import { createSave } from './core/save.js';
import { createDebug } from './core/debug.js';
import { createStateMachine } from './core/game.js';
import { createPastWorld } from './world/pastWorld.js';
import { scrollTextures } from './world/materials.js';
import { createPresentWorld } from './world/present.js';
import { createFlash, createPost } from './world/fx.js';
import { buildEnvironment } from './world/environment.js';
import { createPlayer } from './player/player.js';
import { createFollowCamera } from './player/camera.js';
import { createHud } from './ui/hud.js';
import { createPrompt } from './ui/prompt.js';
import { createToasts } from './ui/toast.js';
import { createTitle } from './ui/title.js';
import { createPause } from './ui/pause.js';
import { createLockHint } from './ui/lockHint.js';
import { createFlags, flagNamesFromData } from './gameplay/flags.js';
import { createInventory } from './gameplay/items.js';
import { createWorldItems } from './gameplay/worldItems.js';
import { createInteractions } from './gameplay/interactions.js';
import { createPhysics } from './gameplay/physics.js';
import { createArrest } from './gameplay/arrest.js';
import { createPastCast } from './npc/cast.js';
import { createSpeech } from './ui/speech.js';
import { createPhotographer } from './gameplay/photo.js';
import { createViewfinder } from './gameplay/viewfinder.js';
import { createButterflies } from './world/butterfly.js';
import { createHighlight } from './gameplay/highlight.js';
import { createArrival } from './ui/arrival.js';
import { createPlaqueCard } from './ui/plaqueCard.js';
import { createGallery } from './ui/gallery.js';
import { createLoading } from './ui/loading.js';
import { registerFonts } from './ui/fonts.js';
import { createSettings } from './ui/settings.js';
import { createCredits } from './ui/credits.js';
import { createCinematic } from './cinematic/cinematic.js';
import { createShatter } from './world/shatter.js';
import { installChrome } from './cinematic/chrome.js';
// Licence log for the Credits screen (docs/ASSETS.md §6, owned by the assets teammate).
import assetsDoc from '../docs/ASSETS.md?raw';
import { preloadModels } from './core/models.js';
import { setTextSource, parseTextFile } from './core/text.js';
import { hasAsset, assetUrl, listAssets } from './core/assets.js';
import { createAudio } from './core/audio.js';
import { createQuality } from './core/quality.js';
import { createReplayHint } from './ui/replayHint.js';

// The writer's interface/ambient text (optional file; malformed or missing → fallbacks).
const textFiles = import.meta.glob('../data/text.json', { eager: true, query: '?raw', import: 'default' });
setTextSource(parseTextFile(Object.values(textFiles)[0]));

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
const uiRoot = /** @type {HTMLElement} */ (document.getElementById('ui'));

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // soft edges come from each light's shadow.radius (PCFSoft is gone in r187)

registerFonts();

// Models first (one-off download, ~1.5 MB); the worlds pick them up synchronously.
const loading = createLoading(uiRoot);
renderer.setClearColor(0x0d1014);
renderer.clear();
await preloadModels({ has: hasAsset, url: assetUrl }, (done, total) => loading.set(total ? done / total : 1));
loading.done();

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 400);
const save = createSave();

/** The single shared context passed to every system (CLAUDE.md rule 8). */
const game = {
  renderer,
  camera,
  /** UI handles (flash, hud, prompt, toasts, title, pause) plus the overlay root element. */
  ui: { root: uiRoot },
  data: { characters, interactions, endings },
  /** Which asset files exist (placeholders until the assets teammate adds them). */
  assets: { has: hasAsset, url: assetUrl, list: listAssets },
  save,
  input: createInput(canvas),
  settings: save.get('settings'),
  /** Set by the state machine: the active world, its scene and colliders. */
  world: null,
  scene: null,
  colliders: null,
  timeLeft: null,
  /** Run flags (endings are decided only from these). */
  flags: createFlags(flagNamesFromData(interactions, endings)),
  inventory: createInventory(),
  /** Capture the mouse (must be called from a click/key handler). */
  requestLock() {
    if (document.pointerLockElement === canvas) return;
    const p = canvas.requestPointerLock?.();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  },
};

game.speech = createSpeech(uiRoot, camera);
game.worlds = { past: createPastWorld(game), present: createPresentWorld(game) };
game.player = createPlayer(game);
game.cameraRig = createFollowCamera(game);
game.physics = createPhysics(game.worlds.past.colliders);
game.worldItems = createWorldItems(game);
game.interactions = createInteractions(game);
game.cast = createPastCast(game);
game.arrest = createArrest(game);
game.arrest.setCones(!!save.get('settings').viewCones); // accessibility setting (§14.3)
game.photo = createPhotographer(game);
game.viewfinder = createViewfinder(game, uiRoot);
game.onTheft = () => {
  const officer = game.arrest.witness();
  if (officer) game.machine.arrest(officer);
};

// Physics props that live in 1926 (the ball and helmets are added when needed).
{
  const d = game.worlds.past.dynamic;
  game.physics.add(d.barrel, game.physics.cylinder(0.33, 0.9), { mass: 12 });
  for (const c of d.smallCrates) game.physics.add(c, game.physics.box(0.58, 0.58, 0.58), { mass: 4 });
}

/** Everyone whose breath shows in the cold 1926 air (world/vapour.js). */
const breatherList = [];
function breathers() {
  breatherList.length = 0;
  const v = game.player.velocity;
  breatherList.push({ root: game.player.object, fast: v.x * v.x + v.z * v.z > 25 });
  for (const n of Object.values(game.cast.npcs)) if (n.rig && n.id !== 'dog') breatherList.push({ root: n.object, fast: n.anim === 'run' });
  for (const mb of game.worlds.past.npcs.crowd.members) if (mb.object) breatherList.push({ root: mb.object, fast: false });
  for (const p of game.worlds.past.life.people) breatherList.push(p);
  return breatherList;
}

// Per-frame systems of the past.
game.worlds.past.update = (dt) => {
  game.arrest.update();
  scrollTextures(game.worlds.past.scrolling, dt);
  game.worlds.past.water?.update(dt);
  game.worlds.past.life.update(dt);
  game.butterflies.update(dt);
  game.worlds.past.vapour.update(dt, camera.position, breathers());
  game.physics.update(dt, game.player.position, game.player.velocity);
  game.cast.update(dt);
};

// The butterfly effect, made visible: every change you cause in 1926 releases a
// golden butterfly where it happened, with a soft chime (world/butterfly.js).
game.butterflies = createButterflies(game.worlds.past.scene, { chime: () => game.audio?.chime() }); // audio is created later
game.highlight = createHighlight(game);
{
  const flagSource = {};
  for (const i of game.data.interactions.interactions) if (i.setsFlag) flagSource[i.setsFlag] ??= i.id;
  game.flags.on((name, value) => {
    if (!value || name === 'arrested' || game.machine.name !== 'PAST') return;
    const at = flagSource[name] ? game.interactions.targetOf(flagSource[name]) : null;
    const p = game.player.position;
    const f = game.player.facing;
    game.butterflies.trigger(at ? { x: at.x, y: 1.1, z: at.z } : { x: p.x + Math.sin(f) * 1.2, y: 1.2, z: p.z + Math.cos(f) * 1.2 });
  });
}

// Everything that belongs to a run is rebuilt when the past resets (rule 3).
game.worlds.past.onReset(() => {
  game.butterflies?.clear();
  game.flags.reset();
  game.inventory.reset();
  game.worldItems.reset();
  game.interactions.reset();
  game.physics.reset();
  game.cast.reset();
  game.speech.clear();
});

Object.assign(game.ui, {
  flash: createFlash(uiRoot),
  hud: createHud(uiRoot),
  prompt: createPrompt(uiRoot),
  toasts: createToasts(uiRoot),
  arrival: createArrival(uiRoot),
  replayHint: createReplayHint(uiRoot),
  plaqueCard: createPlaqueCard(uiRoot),
  gallery: createGallery(uiRoot, { endings: endings.endings, save }),
  settings: createSettings(uiRoot, {
    save,
    onChange(s) {
      game.settings = s; // the camera reads sensitivity / invertY live
      game.audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx });
      game.arrest.setCones(!!s.viewCones);
    },
  }),
  credits: createCredits(uiRoot, assetsDoc),
  title: createTitle(uiRoot, {
    onStart() {
      game.requestLock();
      // Every session starts in today's Limehouse at the time machine, never straight in 1926.
      game.machine.go('PRESENT_BASELINE');
    },
    onGallery() {
      game.ui.gallery.show();
    },
    onSettings() {
      game.ui.settings.show();
    },
    onCredits() {
      // The particle outro first, then the credits screen with the licences.
      game.cinematic.playOutro(() => game.ui.credits.show());
    },
  }),
  pause: createPause(uiRoot, {
    onResume() {
      game.requestLock();
      game.machine.resume();
    },
    onQuit() {
      game.machine.go('TITLE');
    },
    onGallery() {
      game.ui.gallery.show();
    },
    onSettings() {
      game.ui.settings.show();
    },
  }),
});

// Audio: silent until the first click/key (browser autoplay rules), then loads lazily.
const settings = save.get('settings');
game.audio = createAudio(game.assets, camera, { master: settings.master, music: settings.music, sfx: settings.sfx });
const unlockAudio = () => game.audio.unlock();
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
window.addEventListener('keydown', unlockAudio, { once: true, capture: true });
// Interface sounds for every button.
uiRoot.addEventListener('click', (e) => {
  if (/** @type {HTMLElement} */ (e.target).closest?.('.btn')) game.audio.sfx('ui_click', { volume: 0.6 });
});
uiRoot.addEventListener('pointerover', (e) => {
  if (/** @type {HTMLElement} */ (e.target).closest?.('.btn')) game.audio.sfx('ui_hover', { volume: 0.35, minGap: 0.06 });
});

game.shatter = createShatter();
installChrome(uiRoot);
game.cinematic = createCinematic(uiRoot, { sfx: (name) => game.audio.sfx(name) });
// What shiny things reflect: a foggy, lamp-lit night / a bright sky (world/environment.js).
game.worlds.past.scene.environment = buildEnvironment(renderer, 'past');
game.worlds.past.scene.environmentIntensity = 0.55;
game.worlds.present.scene.environment = game.worlds.present.sky?.environment ?? buildEnvironment(renderer, 'present');
game.worlds.present.scene.environmentIntensity = 0.6;
game.post = createPost(renderer, camera);
game.post.setWorld('present');
game.post.setSize(window.innerWidth, window.innerHeight);
renderer.info.autoReset = false; // several passes per frame; the debug panel shows the frame total
game.machine = createStateMachine(game);
game.state = game.machine; // the debug panel reads game.state.name
game.debug = createDebug(game);
const lockHint = createLockHint(game);
// ?ending=<id> opens the present with that ending's dressing (for checking endings quickly).
const params = new URLSearchParams(window.location.search);
const endingParam = params.get('ending');
if (!(endingParam && game.machine.jumpToEnding(endingParam))) {
  game.machine.go('TITLE');
  // The particle intro on every load (click or any key skips it); ?nointro turns it off.
  if (!params.has('nointro')) game.cinematic.playIntro();
}

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  game.post.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
const quality = createQuality(game, onResize);
game.quality = quality;

renderer.shadowMap.autoUpdate = false; // updated every other frame in frame()
let shadowFrame = 0;
const timer = new THREE.Timer();
timer.connect(document); // no giant delta after the tab was hidden
function frame(timestamp) {
  requestAnimationFrame(frame);
  timer.update(timestamp);
  const raw = timer.getDelta();
  const realDt = Math.min(raw, 0.05);
  // Slow motion for a dramatic beat (game.slowMo seconds left), eased back to normal.
  game.slowMo = Math.max(0, (game.slowMo ?? 0) - realDt);
  game.timeScale = (game.timeScale ?? 1) + ((game.slowMo > 0 ? 0.35 : 1) - (game.timeScale ?? 1)) * Math.min(1, realDt * 6);
  const dt = realDt * game.timeScale;
  renderer.info.reset();
  if (game.cinematic.active) {
    // Intro/outro: render the particle stage instead of the game.
    if (game.input.padAnyPressed()) game.cinematic.skip();
    game.cinematic.update(dt);
    game.cinematic.render(renderer);
    game.debug.update(dt);
    game.input.endFrame();
    return;
  }
  quality.update(raw); // measured on the game only, not the light cinematic
  game.input.pollGamepad(dt, !game.machine.playable || game.machine.name === 'PAUSED');
  game.machine.update(dt);
  game.speech.update(dt);
  game.audio?.update?.(realDt);
  // The title art is opaque: don't spend a full 3D frame on the scene hidden behind it.
  // Performance: refresh the sun/moon shadow map every other frame (half the shadow draws).
  renderer.shadowMap.needsUpdate = (shadowFrame++ & 1) === 0;
  if (!game.ui.title.coversScene) game.post.render(game.scene, camera, timestamp / 1000);
  // Time-travel shards on top of the world (and the frame grab they start from).
  game.shatter.update(dt);
  game.shatter.render(renderer);
  game.viewfinder.render(realDt);
  lockHint.update();
  game.debug.update(dt);
  game.input.endFrame();
}
requestAnimationFrame(frame);

console.info(`[after-the-shutter] boot ok — ${endings.endings.length} endings, ${interactions.interactions.length} interactions`);
