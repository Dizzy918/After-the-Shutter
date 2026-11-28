// Ambience layers, synthesised (round-2 item 29): the asset list has no
// ambience recordings, so each layer is a seamless looping buffer generated
// once in code, some placed in 3D. 1926: gusting wind, water lapping along the
// quay, the strikers' murmur, gull cries over the river and a distant ship's
// horn now and then. Today: a low city hum, distant traffic, water lapping,
// birdsong from the trees and gulls. All through the effects volume.
import * as THREE from 'three';
import { QUAY } from '../world/layout.js';

/** Deterministic noise. */
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
}

/** Crossfade the end into the start so the loop has no click. Pure on arrays. */
export function makeSeamless(data, fade) {
  const n = data.length;
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    data[i] = data[i] * k + data[n - fade + i] * (1 - k);
  }
  return data.subarray(0, n - fade);
}

/** One-pole low-pass in place. */
function lowpass(d, a) {
  let y = 0;
  for (let i = 0; i < d.length; i++) d[i] = y += a * (d[i] - y);
}

function normalise(d, peak = 0.8) {
  let m = 1e-6;
  for (const v of d) m = Math.max(m, Math.abs(v));
  for (let i = 0; i < d.length; i++) d[i] *= peak / m;
}

const GEN = {
  /** Wind: brown noise with slow gusts and a whistling band. */
  wind(sr) {
    const n = sr * 12, r = rng(3), d = new Float32Array(n + sr);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      b = (b + r() * 0.02) * 0.995;
      const t = i / sr;
      const gust = 0.55 + 0.45 * Math.sin(t * 0.52) * Math.sin(t * 0.21 + 1);
      d[i] = b * gust;
    }
    normalise(d, 0.7);
    return makeSeamless(d, sr);
  },
  /** Water lapping: low-passed noise with irregular soft slaps. */
  water(sr) {
    const n = sr * 8, r = rng(7), d = new Float32Array(n + sr);
    const slaps = [];
    for (let t = 0.2; t < 9; t += 0.45 + Math.abs(r()) * 0.9) slaps.push(t);
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      let env = 0.12;
      for (const s of slaps) {
        const u = t - s;
        if (u > 0 && u < 0.7) env += Math.sin(Math.min(1, u / 0.08) * Math.PI / 2) * Math.exp(-u * 6);
      }
      d[i] = r() * env;
    }
    lowpass(d, 0.08);
    lowpass(d, 0.2);
    normalise(d, 0.8);
    return makeSeamless(d, sr / 2);
  },
  /** Crowd murmur: band-limited noise with syllable-like flutter from many voices. */
  murmur(sr) {
    const n = sr * 10, r = rng(11), d = new Float32Array(n + sr);
    const voices = Array.from({ length: 9 }, () => ({ f: 2.5 + Math.abs(r()) * 3, p: Math.abs(r()) * 6 }));
    let lo = 0, lo2 = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      let am = 0;
      for (const v of voices) am += Math.max(0, Math.sin(t * v.f * 6.283 + v.p) * Math.sin(t * 0.3 + v.p));
      const x = r();
      lo += 0.12 * (x - lo);
      lo2 += 0.02 * (x - lo2);
      d[i] = (lo - lo2) * (0.3 + am * 0.25);
    }
    normalise(d, 0.6);
    return makeSeamless(d, sr);
  },
  /** City hum: deep brown noise plus a faint 50 Hz-ish drone. */
  hum(sr) {
    const n = sr * 10, r = rng(5), d = new Float32Array(n + sr);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      b = (b + r() * 0.015) * 0.998;
      d[i] = b + Math.sin((i / sr) * 6.283 * 55) * 0.004;
    }
    normalise(d, 0.6);
    return makeSeamless(d, sr);
  },
  /** Distant traffic: soft swishes of passing cars. */
  traffic(sr) {
    const n = sr * 14, r = rng(9), d = new Float32Array(n + sr);
    const cars = [];
    for (let t = 0.5; t < 15; t += 1.2 + Math.abs(r()) * 3) cars.push({ t, len: 2 + Math.abs(r()) * 2 });
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      let env = 0.08;
      for (const c of cars) {
        const u = (t - c.t) / c.len;
        if (u > 0 && u < 1) env += Math.sin(u * Math.PI) ** 2;
      }
      d[i] = r() * env;
    }
    lowpass(d, 0.05);
    normalise(d, 0.5);
    return makeSeamless(d, sr);
  },
};

/** One-shot synth voices (gull, ship horn, bird). */
function gull(ctx, out, when) {
  for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) {
    const t = when + k * (0.22 + Math.random() * 0.1);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(1500 + Math.random() * 300, t);
    o.frequency.exponentialRampToValueAtTime(950, t + 0.18);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1700;
    f.Q.value = 2;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(f).connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.25);
  }
}
function horn(ctx, out, when) {
  const g = ctx.createGain();
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 420;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(0.22, when + 0.4);
  g.gain.setValueAtTime(0.22, when + 2.2);
  g.gain.linearRampToValueAtTime(0, when + 3.2);
  for (const fr of [98, 98.7, 147]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = fr;
    o.connect(f);
    o.start(when);
    o.stop(when + 3.3);
  }
  f.connect(g).connect(out);
}
function bird(ctx, out, when) {
  const notes = 3 + Math.floor(Math.random() * 5);
  for (let k = 0; k < notes; k++) {
    const t = when + k * (0.09 + Math.random() * 0.06);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    const f0 = 2800 + Math.random() * 1600;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * (0.7 + Math.random() * 0.6), t + 0.07);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.1);
  }
}

const LAYOUT = {
  past: {
    loops: [
      { gen: 'wind', volume: 0.22 },
      ...[-12, 0, 12].map((x) => ({ gen: 'water', volume: 0.55, at: { x, y: 0, z: QUAY.z - 0.5 }, ref: 3 })),
      { gen: 'murmur', volume: 0.5, at: { x: 2, y: 1.5, z: -5 }, ref: 5 },
    ],
    shots: [
      { voice: gull, every: [7, 16], at: () => ({ x: (Math.random() - 0.5) * 40, y: 10, z: -28 - Math.random() * 10 }), ref: 8 },
      { voice: horn, every: [35, 70], at: null },
    ],
  },
  present: {
    loops: [
      { gen: 'hum', volume: 0.2 },
      { gen: 'traffic', volume: 0.18, at: { x: 0, y: 1, z: 45 }, ref: 20 },
      ...[-10, 6].map((x) => ({ gen: 'water', volume: 0.45, at: { x, y: 0, z: QUAY.z - 0.5 }, ref: 3 })),
    ],
    shots: [
      { voice: gull, every: [9, 20], at: () => ({ x: (Math.random() - 0.5) * 40, y: 10, z: -28 - Math.random() * 10 }), ref: 8 },
      { voice: bird, every: [3, 8], at: () => [[-7, -9], [15.5, -9], [-6, 13.2], [13, 0], [-2, -9.5]][Math.floor(Math.random() * 5)], ref: 4 },
    ],
  },
};

/**
 * @param {{ listener: () => THREE.AudioListener | null, out: () => AudioNode | null }} audio
 */
export function createAmbience(audio) {
  const buffers = {};
  let world = null;
  let scene = null;
  /** @type {{ stop: () => void }[]} */
  let playing = [];
  const timers = {};

  function buffer(ctx, name) {
    if (!buffers[name]) {
      const data = GEN[name](ctx.sampleRate);
      const b = ctx.createBuffer(1, data.length, ctx.sampleRate);
      b.copyToChannel(data, 0);
      buffers[name] = b;
    }
    return buffers[name];
  }

  function source(at, ref) {
    const listener = audio.listener();
    const a = at ? new THREE.PositionalAudio(listener) : new THREE.Audio(listener);
    if (at) {
      a.setRefDistance(ref ?? 4);
      a.setRolloffFactor(1.2);
      const anchor = new THREE.Object3D();
      anchor.position.set(at.x ?? at[0], at.y ?? 1.2, at.z ?? at[1]);
      anchor.add(a);
      scene?.add(anchor);
      a.userData.anchor = anchor;
    }
    a.gain.disconnect();
    a.gain.connect(audio.out());
    return a;
  }

  function stop() {
    for (const p of playing) p.stop();
    playing = [];
  }

  function start() {
    stop();
    const listener = audio.listener();
    if (!listener || !world || !LAYOUT[world]) return;
    const ctx = listener.context;
    for (const l of LAYOUT[world].loops) {
      const a = source(l.at, l.ref);
      a.setBuffer(buffer(ctx, l.gen));
      a.setLoop(true);
      a.setVolume(l.volume);
      a.offset = Math.random() * a.buffer.duration * 0.8;
      a.play();
      playing.push({ stop: () => { if (a.isPlaying) a.stop(); a.userData.anchor?.removeFromParent(); } });
    }
    for (const [i, s] of LAYOUT[world].shots.entries()) timers[i] = s.every[0] * Math.random();
  }

  return {
    /** Call on world change (and once audio unlocks). */
    setWorld(name, sceneObj) {
      world = name;
      scene = sceneObj;
      start();
    },
    /** Re-start after the audio unlocks. */
    restart: start,
    update(dt) {
      const listener = audio.listener();
      if (!listener || !world || !playing.length) return;
      const ctx = listener.context;
      LAYOUT[world].shots.forEach((s, i) => {
        timers[i] -= dt;
        if (timers[i] > 0) return;
        timers[i] = s.every[0] + Math.random() * (s.every[1] - s.every[0]);
        const at = s.at?.();
        if (at) {
          const a = source(at, s.ref);
          s.voice(ctx, a.panner, ctx.currentTime + 0.05); // into the panner, so it is placed
          // Release the anchor once the call has died away.
          setTimeout(() => a.userData.anchor?.removeFromParent(), 4000);
        } else s.voice(ctx, audio.out(), ctx.currentTime + 0.05);
      });
    },
    stop,
  };
}
