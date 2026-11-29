// Seeded random numbers. Every roll the game makes comes from here, so the
// same seed always plays the same match — screenshots are reproducible and
// two runs of main.ts write byte-identical output.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from the seeded stream. */
export function rollInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of `items` from the seeded stream. */
export function rollPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
