// A readable plaque in the present (GAME_DESIGN §10.3): a post with a brass
// plate showing the ending's plaque title and text (from data/endings.json),
// glowing slightly, with an "E — Read" prompt handled by the state machine.
import * as THREE from 'three';

const BRASS_TEX = 'assets/textures/plaque_brass_blank.jpg';

/**
 * @param {{ title: string, text: string, position: number[] }} plaque
 * @param {{ has: (p: string) => boolean, url: (p: string) => string } | null} assets
 * @param {{ tiny?: boolean, faceTowards?: number[] }} [opts]
 */
export function buildPlaque(plaque, assets, opts = {}) {
  const [x, , z] = plaque.position;
  const group = new THREE.Group();
  group.name = 'plaque';
  group.position.set(x, 0, z);
  const tiny = !!opts.tiny;
  const [fx, fz] = opts.faceTowards ?? [0, 4];
  group.rotation.y = Math.atan2(fx - x, fz - z);

  const steel = new THREE.MeshStandardMaterial({ color: 0x3a3f45, metalness: 0.7, roughness: 0.4 });
  const postH = tiny ? 0.8 : 1.15;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(tiny ? 0.025 : 0.05, tiny ? 0.035 : 0.07, postH, 8), steel);
  post.position.y = postH / 2;
  post.castShadow = true;
  group.add(post);
  const tex = plateTexture(plaque, assets);
  const plateMat = new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : 0xc8963c, map: tex, metalness: 0.4, roughness: 0.45,
    emissive: 0xffd27a, emissiveMap: tex, emissiveIntensity: 0.15,
  });
  const w = tiny ? 0.34 : 0.85;
  const h = tiny ? 0.24 : 0.62;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), [steel, steel, steel, steel, plateMat, steel]);
  plate.position.set(0, tiny ? 0.9 : 1.3, 0);
  plate.rotation.x = tiny ? 0 : -0.35;
  plate.castShadow = true;
  group.add(plate);

  let t = 0;
  return {
    group,
    position: group.position,
    reach: tiny ? 1.8 : 2.2,
    update(dt) {
      t += dt;
      plateMat.emissiveIntensity = 0.12 + (Math.sin(t * 2.2) * 0.5 + 0.5) * 0.18;
    },
  };
}

/** Brass plate with the plaque's title and text drawn on it (null outside the browser). */
function plateTexture(plaque, assets) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 372;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (img) => {
    if (img) ctx.drawImage(img, 0, 0, c.width, c.height);
    else {
      const g = ctx.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, '#d9b46a');
      g.addColorStop(0.5, '#b98c3e');
      g.addColorStop(1, '#8f6a2c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = '#5c4320';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
    }
    ctx.fillStyle = '#2b1d0c';
    ctx.textAlign = 'center';
    let y = 70;
    if (plaque.title) {
      y = wrap(ctx, plaque.title, c.width / 2, y, c.width - 90, 34, '700 30px Georgia, serif') + 18;
    }
    wrap(ctx, plaque.text ?? '', c.width / 2, plaque.title ? y : c.height / 2 - 20, c.width - 100, 30, '22px Georgia, serif');
    tex.needsUpdate = true;
  };
  if (assets?.has(BRASS_TEX)) {
    const img = new Image();
    img.onload = () => draw(img);
    img.onerror = () => draw(null);
    img.src = assets.url(BRASS_TEX);
  } else {
    draw(null);
  }
  return tex;
}

function wrap(ctx, text, x, y, maxW, lineH, font) {
  ctx.font = font;
  const words = text.split(/\s+/);
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineH;
}
