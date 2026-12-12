// rng.js — seeded randomness for a whole run.
// One mulberry32 stream per run: the same ?seed= always deals the same map,
// the same fights and the same card rewards, so runs are shareable and testable.

export function hashSeedText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed) {
  let state = (typeof seed === 'string' ? hashSeedText(seed) : seed >>> 0) || 1;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next: nextFloat,
    int(min, max) { return min + Math.floor(nextFloat() * (max - min + 1)); },
    pick(list) { return list[Math.floor(nextFloat() * list.length)]; },
    chance(p) { return nextFloat() < p; },
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(nextFloat() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    sample(list, count) { return this.shuffle(list).slice(0, count); },
  };
}
