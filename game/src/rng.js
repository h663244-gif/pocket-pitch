// Small seeded random generator (mulberry32) so screenshot staging and AI
// jitter are reproducible from a seed, while live play can seed from time.
// The same seed always yields the same sequence, which is what makes the
// staged ?shot= frames deterministic across runs and machines.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A value in [lo, hi) from a seeded generator, for small AI placement jitter.
export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
