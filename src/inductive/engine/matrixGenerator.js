import { fisherYatesShuffle, pickRandom, sampleDistinct } from '../../utils/shuffle.js';
import { assertValidMatrix, matricesEqual } from './matrixUtils.js';

/**
 * Generates a 9-cell matrix satisfying `rule`, distinct from `avoidMatrices`.
 *
 * @param {object} rule
 * @param {readonly string[]} symbolPool
 * @param {{ avoidMatrices?: ReadonlyArray<readonly string[]>, rng?: () => number }} [options]
 * @returns {string[]}
 */
export function generateCompliantMatrix(rule, symbolPool, options = {}) {
  const { avoidMatrices = [], rng = Math.random } = options;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const candidate = rule.generate(rng, symbolPool);
    assertValidMatrix(candidate, `rule ${rule.id}`);
    if (
      rule.matches(candidate) &&
      !avoidMatrices.some((existing) => matricesEqual(existing, candidate))
    ) {
      return candidate;
    }
  }

  const fallback = rule.generate(rng, symbolPool);
  assertValidMatrix(fallback, `rule ${rule.id} fallback`);
  if (!rule.matches(fallback)) {
    throw new Error(`Rule ${rule.id} generator produced a matrix failing its own predicate.`);
  }
  return fallback;
}

/**
 * Generates an incorrect candidate matrix violating `rule`.
 * Prefers frequency-preserving swaps (so players cannot solve Easy questions by symbol counts alone),
 * falling back to minimal-cell mutations if needed.
 *
 * @param {{
 *   rule: object,
 *   baseMatrix: readonly string[],
 *   symbolPool: readonly string[],
 *   preferFrequencyMatch?: boolean,
 *   avoidMatrices?: ReadonlyArray<readonly string[]>,
 *   rng?: () => number
 * }} params
 * @returns {string[] | null}
 */
export function generatePositionalDistractor({
  rule,
  baseMatrix,
  symbolPool,
  preferFrequencyMatch = true,
  avoidMatrices = [],
  rng = Math.random,
}) {
  assertValidMatrix(baseMatrix, 'baseMatrix');

  const isUniqueViolation = (candidate) =>
    Array.isArray(candidate) &&
    candidate.length === 9 &&
    !rule.matches(candidate) &&
    !avoidMatrices.some((existing) => matricesEqual(existing, candidate));

  if (preferFrequencyMatch) {
    // 1. Minimal-change frequency-preserving swap (2 cells swapped)
    const pairs = [];
    for (let i = 0; i < 9; i += 1) {
      for (let j = i + 1; j < 9; j += 1) {
        if (baseMatrix[i] !== baseMatrix[j]) {
          pairs.push([i, j]);
        }
      }
    }

    for (const [a, b] of fisherYatesShuffle(pairs, rng)) {
      const trial = [...baseMatrix];
      const tmp = trial[a];
      trial[a] = trial[b];
      trial[b] = tmp;
      if (isUniqueViolation(trial)) {
        return trial;
      }
    }

    // 2. Full Fisher-Yates permutation of baseMatrix (exact same frequency signature)
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const shuffled = fisherYatesShuffle(baseMatrix, rng);
      if (isUniqueViolation(shuffled)) {
        return shuffled;
      }
    }
  }

  // 3. Targeted 1-2 cell mutation inside rule's highlight cells
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const trial = [...baseMatrix];
    const targetCells =
      rule.highlightCells && rule.highlightCells.length > 0
        ? rule.highlightCells
        : [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const changeCount = 1 + Math.floor(rng() * Math.min(2, targetCells.length));
    const chosenIndexes = sampleDistinct(targetCells, changeCount, rng);

    for (const idx of chosenIndexes) {
      const alternatives = symbolPool.filter((sym) => sym !== trial[idx]);
      trial[idx] = pickRandom(alternatives, rng);
    }

    if (isUniqueViolation(trial)) {
      return trial;
    }
  }

  // 4. General random 9-cell matrix violating rule
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const chosenPool = sampleDistinct(symbolPool, 5, rng);
    const randomGrid = Array.from({ length: 9 }, () => pickRandom(chosenPool, rng));
    if (isUniqueViolation(randomGrid)) {
      return randomGrid;
    }
  }

  return null;
}
