// Phase 0 boot: renderer, resize, main loop with a lit rotating test cube.
// Later phases replace the test scene with the state machine in core/game.js.
import * as THREE from 'three';
import './ui/styles.css';
import endingsData from '../data/endings.json';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a323c);
scene.fog = new THREE.FogExp2(0x2a323c, 0.06);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(3, 2.5, 5);
camera.lookAt(0, 0.5, 0);

scene.add(new THREE.HemisphereLight(0x8fa3b8, 0x2b2118, 0.6));
const key = new THREE.DirectionalLight(0xffe0b0, 2.2);
key.position.set(4, 6, 3);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key);
const lamp = new THREE.PointLight(0xffa64d, 8, 8);
lamp.position.set(-2, 1.5, 1.5);
scene.add(lamp);

const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1.2, 1.2, 1.2),
  new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.6, metalness: 0.2 }),
);
cube.position.y = 1;
cube.castShadow = true;
scene.add(cube);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.9 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Proves data/*.json imports work in the bundle.
console.info(`[after-the-shutter] boot ok — ${endingsData.endings.length} endings loaded`);

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

const timer = new THREE.Timer();
timer.connect(document); // pauses delta while the tab is hidden
function frame(timestamp) {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.05);
  cube.rotation.x += dt * 0.6;
  cube.rotation.y += dt * 0.9;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
