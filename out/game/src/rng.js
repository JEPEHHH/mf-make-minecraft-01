// Two deterministic helpers stand in for luck. `mulberry32` drives the spire's generation, so the same
// seed always grows the same pillars. `hash3` is the stateless integer hash used for small per-cell
// decoration, where a full generator would be needless state. Nothing here calls Math.random.

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mix = state;
    mix = Math.imul(mix ^ (mix >>> 15), mix | 1);
    mix ^= mix + Math.imul(mix ^ (mix >>> 7), mix | 61);
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash3(x, y, z = 0) {
  let h = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

// One item from a list, using the generator handed in rather than a global one.
export function pick(list, random) {
  return list[Math.floor(random() * list.length) % list.length];
}

// A whole number inside [low, high], both ends included.
export function span(random, low, high) {
  return low + Math.floor(random() * (high - low + 1));
}
