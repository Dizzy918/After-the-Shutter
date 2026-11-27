// Boot: renderer, the shared `game` context, resize, and the single update loop.
// Phase 1: free roam in the 1926 blockout. Phase 2 moves the per-frame logic
// into the state machine in core/game.js.
import * as THREE from 'three';
import './ui/styles.css';
import characters from '../data/characters.json';
import interactions from '../data/interactions.json';
import endings from '../data/endings.json';
import { createInput } from './core/input.js';
import { createDebug } from './core/debug.js';
import { Colliders } from './world/colliders.js';
import { buildPast } from './world/past.js';
import { createPastLighting } from './world/lighting.js';
import { buildCharacterPlaceholders } from './npc/placeholders.js';
import { createPlayer } from './player/player.js';
import { createFollowCamera } from './player/camera.js';
import { createLockHint } from './ui/lockHint.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
const ui = /** @type {HTMLElement} */ (document.getElementById('ui'));

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 400);

/** The single shared context passed to every system (CLAUDE.md rule 8). */
const game = {
  renderer,
  scene,
  camera,
  ui,
  data: { characters, interactions, endings },
  colliders: new Colliders(),
  input: createInput(canvas),
  state: { name: 'PAST (blockout)' },
  timeLeft: null,
  flags: null,
  settings: { sensitivity: 0.0022, invertY: false },
};

game.past = buildPast(game.colliders);
scene.add(game.past.root);
game.lighting = createPastLighting(scene);
game.npcs = buildCharacterPlaceholders(game);
scene.add(game.npcs.root);

game.player = createPlayer(game);
scene.add(game.player.object);
game.cameraRig = createFollowCamera(game);
const spawnFacing = characters.characters.find((c) => c.id === 'traveller').facing;
game.cameraRig.setYawFromDirection(spawnFacing[0], spawnFacing[2]);
game.cameraRig.follow(0, game.player.position, true);

game.debug = createDebug(game);
createLockHint(game);

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

const timer = new THREE.Timer();
timer.connect(document); // no giant delta after the tab was hidden
function frame(timestamp) {
  requestAnimationFrame(frame);
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.05);

  game.cameraRig.look();
  game.player.update(dt, game.cameraRig.yaw);
  game.cameraRig.follow(dt, game.player.position);

  renderer.render(scene, camera);
  game.debug.update(dt);
  game.input.endFrame();
}
requestAnimationFrame(frame);

console.info(`[after-the-shutter] boot ok — ${endings.endings.length} endings, ${interactions.interactions.length} interactions`);
