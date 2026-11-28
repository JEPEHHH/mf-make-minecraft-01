// Repeatable arithmetic for the spire: one seeded stream, one stateless coordinate hash, and two small
// draws. Nothing here touches Math.random, so a seed always grows the same ten pillars.

// A mulberry32 stream: the same seed always walks the same sequence.
export function mulberry32(seed) {
  let state = seed >>> 0;

  return function draw() {
    state = (state + 0x6d2b79f5) >>> 0;

    let z = state;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);

    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

// A stateless hash of a cell coordinate, for places where no stream is threaded through.
export function hash3(x, y, z = 0) {
  let mixed = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x9e3779b1);
  mixed >>>= 0;
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x85ebca6b) >>> 0;
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35) >>> 0;

  return (mixed ^ (mixed >>> 16)) >>> 0;
}

// One entry of a list, drawn from the stream handed in.
export function pick(list, random) {
  return list[Math.floor(random() * list.length) % list.length];
}

// A whole number from low through high, both ends included.
export function span(random, low, high) {
  return low + Math.floor(random() * (high - low + 1));
}
