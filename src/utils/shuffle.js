/**
 * Pure Fisher-Yates shuffle utility. Never mutates the input array.
 *
 * @template T
 * @param {readonly T[]} items
 * @param {() => number} [rng=Math.random]
 * @returns {T[]}
 */
export function fisherYatesShuffle(items, rng = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

/**
 * Picks a single random element from a non-empty array.
 *
 * @template T
 * @param {readonly T[]} items
 * @param {() => number} [rng=Math.random]
 * @returns {T}
 */
export function pickRandom(items, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Cannot pick random element from an empty array.');
  }
  return items[Math.floor(rng() * items.length)];
}

/**
 * Samples `count` distinct elements from an array using Fisher-Yates shuffle.
 *
 * @template T
 * @param {readonly T[]} items
 * @param {number} count
 * @param {() => number} [rng=Math.random]
 * @returns {T[]}
 */
export function sampleDistinct(items, count, rng = Math.random) {
  if (count < 0 || count > items.length) {
    throw new Error(`Cannot sample ${count} items from array of length ${items.length}.`);
  }
  return fisherYatesShuffle(items, rng).slice(0, count);
}
