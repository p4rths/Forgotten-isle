'use strict';
/*
 * utils.js — small maths helpers used everywhere, plus random numbers & noise.
 */
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

/** 0 below `a`, 1 above `b`, with a smooth S-curve between. Works reversed too. */
function smoothstep(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Move `current` towards `target` smoothly, the same at any frame rate. */
const damp = (current, target, rate, dt) => lerp(current, target, 1 - Math.exp(-rate * dt));

/** Shortest signed difference between two angles. */
function angleDiff(from, to) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
const dampAngle = (a, b, rate, dt) => a + angleDiff(a, b) * (1 - Math.exp(-rate * dt));

/**
 * A repeatable random number generator. The same seed always gives the same
 * sequence, which is how the island looks identical every time you play.
 */
function makeRng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.int = (a, b) => Math.floor(next.range(a, b + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  return next;
}

/** One random number (0..1) that depends only on a pair of whole numbers. */
function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 974634777);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth random "hills" between 0 and 1. The basis of everything organic. */
function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  return lerp(
    lerp(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), fx),
    lerp(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), fx), fy);
}

/** Several layers of noise2 added together: big shapes plus fine detail. */
function fbm(x, y, octaves = 4, seed = 0) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(x, y, seed + i * 17) * amp;
    total += amp;
    amp *= 0.5; x *= 2; y *= 2;
  }
  return sum / total;
}

/**
 * A noise image baked once and then looked up, which is far faster than
 * calculating noise for every pixel. It tiles seamlessly.
 */
class NoiseTexture {
  constructor(cells, octaves, seed) {
    this.size = 512;
    this.data = new Float32Array(this.size * this.size);
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        let sum = 0, amp = 0.5, total = 0, c = cells;
        for (let o = 0; o < octaves; o++) {
          const gx = x / this.size * c, gy = y / this.size * c;
          const ix = Math.floor(gx), iy = Math.floor(gy);
          let fx = gx - ix, fy = gy - iy;
          fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
          const s = seed + o;
          const a = hash2(ix % c, iy % c, s), b = hash2((ix + 1) % c, iy % c, s);
          const d = hash2(ix % c, (iy + 1) % c, s), e = hash2((ix + 1) % c, (iy + 1) % c, s);
          sum += lerp(lerp(a, b, fx), lerp(d, e, fx), fy) * amp;
          total += amp; amp *= 0.5; c *= 2;
        }
        this.data[y * this.size + x] = sum / total;
      }
    }
  }
  at(x, y) { return this.data[((y & 511) << 9) | (x & 511)]; }
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
/** Blend two [r,g,b] colours. */
const mixColor = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Pick a colour from a list of [r,g,b] stops, t from 0 to 1. */
function ramp(stops, t) {
  const p = clamp(t, 0, 0.9999) * (stops.length - 1);
  const i = Math.floor(p);
  return mixColor(stops[i], stops[i + 1], p - i);
}
