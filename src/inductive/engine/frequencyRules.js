import { fisherYatesShuffle, pickRandom, sampleDistinct } from '../../utils/shuffle.js';
import { frequencySignaturesEqual, getFrequencySignature } from './matrixUtils.js';

/**
 * User-specified frequency configurations.
 * [1, 1, 1, 7] sums to 10 (invalid for a 3x3 9-cell matrix) and is preserved
 * as documented but temporarily disabled pending clarification.
 */
export const FREQUENCY_PATTERNS = Object.freeze([
  Object.freeze({
    id: 'FREQ_1_1_1_6',
    pattern: Object.freeze([1, 1, 1, 6]),
    key: '1-1-1-6',
    sum: 9,
    enabled: true,
    label: '6 of one symbol + 3 singletons (1, 1, 1, 6)',
  }),
  Object.freeze({
    id: 'FREQ_1_1_1_7',
    pattern: Object.freeze([1, 1, 1, 7]),
    key: '1-1-1-7',
    sum: 10,
    enabled: false,
    disabledReason:
      'Pattern [1, 1, 1, 7] sums to 10 rather than 9 cells; temporarily disabled pending clarification.',
    label: 'Disabled 10-cell configuration (1, 1, 1, 7)',
  }),
  Object.freeze({
    id: 'FREQ_1_1_2_5',
    pattern: Object.freeze([1, 1, 2, 5]),
    key: '1-1-2-5',
    sum: 9,
    enabled: true,
    label: '5 of one, 2 of a second, and 2 singletons (1, 1, 2, 5)',
  }),
  Object.freeze({
    id: 'FREQ_1_1_3_4',
    pattern: Object.freeze([1, 1, 3, 4]),
    key: '1-1-3-4',
    sum: 9,
    enabled: true,
    label: '4 of one, 3 of a second, and 2 singletons (1, 1, 3, 4)',
  }),
  Object.freeze({
    id: 'FREQ_1_2_2_4',
    pattern: Object.freeze([1, 2, 2, 4]),
    key: '1-2-2-4',
    sum: 9,
    enabled: true,
    label: '4 of one, two pairs of 2, and 1 singleton (1, 2, 2, 4)',
  }),
  Object.freeze({
    id: 'FREQ_2_2_2_3',
    pattern: Object.freeze([2, 2, 2, 3]),
    key: '2-2-2-3',
    sum: 9,
    enabled: true,
    label: '3 of one symbol and three pairs of 2 (2, 2, 2, 3)',
  }),
  Object.freeze({
    id: 'FREQ_1_1_7',
    pattern: Object.freeze([1, 1, 7]),
    key: '1-1-7',
    sum: 9,
    enabled: true,
    label: '7 of one symbol and 2 singletons (1, 1, 7)',
  }),
]);

export function validateFrequencyConfig(config) {
  if (!config || !Array.isArray(config.pattern)) return false;
  const total = config.pattern.reduce((acc, n) => acc + n, 0);
  return (
    Boolean(config.enabled) &&
    total === 9 &&
    config.pattern.every((n) => Number.isInteger(n) && n > 0)
  );
}

export const ENABLED_FREQUENCY_PATTERNS = Object.freeze(
  FREQUENCY_PATTERNS.filter(validateFrequencyConfig),
);

/**
 * Generates a randomized 9-cell matrix matching the given enabled frequency configuration.
 *
 * @param {object} freqConfig
 * @param {readonly string[]} symbolPool
 * @param {() => number} [rng=Math.random]
 * @returns {string[]}
 */
export function generateMatrixForFrequency(freqConfig, symbolPool, rng = Math.random) {
  if (!validateFrequencyConfig(freqConfig)) {
    throw new Error(
      `Frequency configuration ${freqConfig?.id ?? 'unknown'} is disabled or does not sum to 9.`,
    );
  }

  const chosenSymbols = sampleDistinct(symbolPool, freqConfig.pattern.length, rng);
  const multiset = [];
  freqConfig.pattern.forEach((count, idx) => {
    for (let i = 0; i < count; i += 1) {
      multiset.push(chosenSymbols[idx]);
    }
  });

  return fisherYatesShuffle(multiset, rng);
}

/**
 * Checks if a 9-cell matrix matches the expected sorted frequency distribution.
 *
 * @param {readonly string[]} matrix
 * @param {readonly number[]} targetPattern
 * @returns {boolean}
 */
export function matchesFrequencyPattern(matrix, targetPattern) {
  const sortedTarget = [...targetPattern].sort((a, b) => a - b);
  return frequencySignaturesEqual(getFrequencySignature(matrix), sortedTarget);
}

/**
 * Picks a distinct enabled frequency pattern to serve as a distractor.
 *
 * @param {object} targetConfig
 * @param {() => number} [rng=Math.random]
 * @returns {object}
 */
export function pickDistractorFrequencyConfig(targetConfig, rng = Math.random) {
  const alternatives = ENABLED_FREQUENCY_PATTERNS.filter((cfg) => cfg.id !== targetConfig.id);
  const sameDistinctCount = alternatives.filter(
    (cfg) => cfg.pattern.length === targetConfig.pattern.length,
  );
  if (sameDistinctCount.length > 0 && rng() < 0.75) {
    return pickRandom(sameDistinctCount, rng);
  }
  return pickRandom(alternatives, rng);
}
