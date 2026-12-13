import { pickRandom } from '../utils/shuffle.js';

export const IDENTITY_PERMUTATION = '1234';
const VALID_DIGITS = ['1', '2', '3', '4'];

/**
 * Generates all 24 permutations of "1234" in lexicographical order.
 *
 * @returns {string[]}
 */
export function generateAllPermutations() {
  const results = [];

  function backtrack(current, used) {
    if (current.length === 4) {
      results.push(current.join(''));
      return;
    }
    for (let i = 0; i < VALID_DIGITS.length; i += 1) {
      if (used[i]) continue;
      used[i] = true;
      current.push(VALID_DIGITS[i]);
      backtrack(current, used);
      current.pop();
      used[i] = false;
    }
  }

  backtrack([], [false, false, false, false]);
  return results;
}

export const ALL_PERMUTATIONS = Object.freeze(generateAllPermutations());
const PERMUTATION_SET = new Set(ALL_PERMUTATIONS);

/**
 * Validates that a switch code is a 4-character string containing 1, 2, 3, and 4 exactly once.
 *
 * @param {unknown} code
 * @returns {boolean}
 */
export function isValidPermutationCode(code) {
  return typeof code === 'string' && PERMUTATION_SET.has(code);
}

/**
 * Returns a random valid 4-digit permutation code.
 *
 * @param {{ excludeIdentity?: boolean, exclude?: Iterable<string> }} [options]
 * @param {() => number} [rng=Math.random]
 * @returns {string}
 */
export function getRandomPermutation(options = {}, rng = Math.random) {
  const { excludeIdentity = false, exclude = [] } = options;
  const blocked = new Set(exclude);
  if (excludeIdentity) {
    blocked.add(IDENTITY_PERMUTATION);
  }

  const candidates = ALL_PERMUTATIONS.filter((code) => !blocked.has(code));
  if (candidates.length === 0) {
    throw new Error('No permutation candidates remain after exclusions.');
  }
  return pickRandom(candidates, rng);
}
