// Seeded random numbers for Word Cascade: one tiny generator, used for the
// letter bag, golden tiles and the deterministic screenshot states.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one item from a weighted bag: an array of [value, weight] pairs.
export function pickWeighted(rng, bag) {
  let total = 0;
  for (const [, weight] of bag) total += weight;
  let roll = rng() * total;
  for (const [value, weight] of bag) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return bag[bag.length - 1][0];
}
