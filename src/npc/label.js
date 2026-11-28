// Floating name label (canvas texture on a sprite). Used by grey-box placeholders.
import * as THREE from 'three';

/**
 * @param {string} text
 * @param {{ sub?: string }} [opts]
 * @returns {THREE.Sprite}
 */
export function makeLabel(text, opts = {}) {
  const canvas = document.createElement('canvas');
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const font = '600 30px Georgia, "Times New Roman", serif';
  const subFont = 'italic 20px Georgia, serif';
  ctx.font = font;
  let w = ctx.measureText(text).width;
  if (opts.sub) {
    ctx.font = subFont;
    w = Math.max(w, ctx.measureText(opts.sub).width);
  }
  const padX = 16;
  canvas.width = Math.ceil(w + padX * 2);
  canvas.height = opts.sub ? 76 : 48;
  ctx.fillStyle = 'rgba(12, 14, 18, 0.6)';
  roundRect(ctx, 0, 0, canvas.width, canvas.height, 10);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2ead8';
  ctx.font = font;
  ctx.fillText(text, canvas.width / 2, 25);
  if (opts.sub) {
    ctx.font = subFont;
    ctx.fillStyle = '#c9b89a';
    ctx.fillText(opts.sub, canvas.width / 2, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, fog: false, depthWrite: false, transparent: true });
  mat.color.setScalar(0.8); // below the bloom threshold: a caption, not a neon sign
  const sprite = new THREE.Sprite(mat);
  const scale = 0.0066;
  sprite.scale.set(canvas.width * scale, canvas.height * scale, 1);
  sprite.renderOrder = 10;
  sprite.userData.isLabel = true; // hidden in the 1926 photograph
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
