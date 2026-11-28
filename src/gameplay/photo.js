// The 1926 photograph (GAME_DESIGN §9). At the flash, render one frame from a
// real PerspectiveCamera at the tripod's lens, crop to 4:3, apply sepia +
// grain + vignette, and keep it as a JPEG data URL (~640 px wide).
import * as THREE from 'three';

const W = 640;
const H = 480;
const FOV = 46;

const _lensPos = new THREE.Vector3();
const _lensQuat = new THREE.Quaternion();
const _fwd = new THREE.Vector3();
const _at = new THREE.Vector3();

/** Point a camera out of the tripod's lens (the photo and the viewfinder use the same view). */
export function aimAtLens(cam, lens) {
  lens.updateWorldMatrix(true, false);
  lens.getWorldPosition(_lensPos);
  lens.getWorldQuaternion(_lensQuat);
  _fwd.set(0, 0, 1).applyQuaternion(_lensQuat);
  cam.position.copy(_lensPos).addScaledVector(_fwd, 0.15);
  cam.lookAt(_at.copy(cam.position).add(_fwd));
}

export const PHOTO_FOV = FOV;

/** @param {any} game needs renderer, worlds.past (scene, dynamic.tripod) */
export function createPhotographer(game) {
  const cam = new THREE.PerspectiveCamera(FOV, 4 / 3, 0.1, 300);
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d', { willReadFrequently: true });

  /** @returns {string | null} JPEG data URL, or null if anything goes wrong */
  function capture() {
    try {
      const { scene, dynamic } = game.worlds.past;
      aimAtLens(cam, dynamic.tripod.lens);

      // Hide grey-box name labels and debug helpers for the shot.
      const hidden = [];
      scene.traverse((o) => {
        if ((o.userData.isLabel || o.name === 'debug-colliders') && o.visible) {
          o.visible = false;
          hidden.push(o);
        }
      });
      const canvas = game.renderer.domElement;
      cam.aspect = canvas.width / canvas.height;
      cam.updateProjectionMatrix();
      game.renderer.render(scene, cam);
      // Crop the centre 4:3 (same task as the render, so the drawing buffer is still valid).
      const cropW = Math.min(canvas.width, (canvas.height * 4) / 3);
      const cropH = (cropW * 3) / 4;
      ctx.drawImage(canvas, (canvas.width - cropW) / 2, (canvas.height - cropH) / 2, cropW, cropH, 0, 0, W, H);
      for (const o of hidden) o.visible = true;

      develop(ctx);
      return out.toDataURL('image/jpeg', 0.8);
    } catch (err) {
      console.warn('[photo] capture failed', err);
      return null;
    }
  }

  return { capture };
}

/** Sepia, a touch of contrast, film grain and a vignette, in place. */
function develop(ctx) {
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const cx = W / 2;
  const cy = H / 2;
  const maxR = Math.hypot(cx, cy);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let lum = 0.3 * r + 0.59 * g + 0.11 * b;
      lum = (lum * 1.35 - 128) * 1.15 + 140; // exposure + contrast (the 1926 dusk is dark)
      lum += (Math.random() - 0.5) * 34; // grain
      const v = 1 - Math.pow(Math.hypot(x - cx, y - cy) / maxR, 2.2) * 0.75; // vignette
      lum *= v;
      d[i] = clamp(lum * 1.07 + 18);
      d[i + 1] = clamp(lum * 0.9 + 8);
      d[i + 2] = clamp(lum * 0.68);
    }
  }
  ctx.putImageData(img, 0, 0);
}

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
