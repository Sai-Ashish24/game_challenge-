import { ALL_PERMUTATIONS, isValidPermutationCode } from './permutations.js';
import {
  applySwitchChain,
  composeSwitches,
  invertPermutation,
  sequencesEqual,
} from './transformations.js';
import { fisherYatesShuffle } from '../utils/shuffle.js';

/**
 * Generates plausible near-miss permutation codes by swapping pairs of positions
 * or taking the inverse of the target code.
 *
 * @param {string} code
 * @returns {string[]}
 */
function buildSingleCodeNeighbors(code) {
  const chars = code.split('');
  const neighbors = new Set();

  // Adjacent and near swaps look visually similar in cognitive tests
  const swapPairs = [
    [0, 1],
    [1, 2],
    [2, 3],
    [0, 2],
    [1, 3],
    [0, 3],
  ];

  for (const [a, b] of swapPairs) {
    const copy = [...chars];
    const tmp = copy[a];
    copy[a] = copy[b];
    copy[b] = tmp;
    const candidate = copy.join('');
    if (candidate !== code) {
      neighbors.add(candidate);
    }
  }

  const inv = invertPermutation(code);
  if (inv !== code) {
    neighbors.add(inv);
  }

  return Array.from(neighbors);
}

/**
 * Generates two plausible, validated incorrect switch codes for Levels 1-4.
 *
 * @param {{
 *   correctCode: string,
 *   inputSequence: readonly unknown[],
 *   targetOutput: readonly unknown[],
 *   switchesTemplate: readonly (string | null)[],
 *   unknownIndex: number
 * }} params
 * @param {() => number} [rng=Math.random]
 * @returns {string[]}
 */
export function generateSingleSwitchDistractors(
  { correctCode, inputSequence, targetOutput, switchesTemplate, unknownIndex },
  rng = Math.random,
) {
  const neighborCandidates = fisherYatesShuffle(buildSingleCodeNeighbors(correctCode), rng);
  const fallbackCandidates = fisherYatesShuffle(ALL_PERMUTATIONS, rng);
  const candidatePool = [...neighborCandidates, ...fallbackCandidates];

  const distractors = [];
  const seen = new Set([correctCode]);

  for (const candidate of candidatePool) {
    if (seen.has(candidate) || !isValidPermutationCode(candidate)) {
      continue;
    }

    const trialChain = switchesTemplate.map((val, idx) => (idx === unknownIndex ? candidate : val));
    const { finalSequence } = applySwitchChain(inputSequence, trialChain);

    if (!sequencesEqual(finalSequence, targetOutput)) {
      seen.add(candidate);
      distractors.push(candidate);
      if (distractors.length === 2) {
        return distractors;
      }
    }
  }

  throw new Error('Unable to generate two valid single-switch distractors.');
}

/**
 * Generates two plausible, explicitly validated incorrect switch pairs for Level 5.
 * Ensures neither distractor pair accidentally composes to the target output.
 *
 * @param {{
 *   correctPair: [string, string],
 *   inputSequence: readonly unknown[],
 *   targetOutput: readonly unknown[]
 * }} params
 * @param {() => number} [rng=Math.random]
 * @returns {Array<[string, string]>}
 */
export function generatePairedDistractors(
  { correctPair, inputSequence, targetOutput },
  rng = Math.random,
) {
  const [c1, c2] = correctPair;
  const pairKey = (a, b) => `${a}|${b}`;

  const c1Neighbors = fisherYatesShuffle(buildSingleCodeNeighbors(c1), rng);
  const c2Neighbors = fisherYatesShuffle(buildSingleCodeNeighbors(c2), rng);

  const plausiblePairs = [];
  // 1. Reversed execution order (classic cognitive trap)
  plausiblePairs.push([c2, c1]);
  // 2. Keep first switch, perturb second switch
  for (const n2 of c2Neighbors) {
    plausiblePairs.push([c1, n2]);
  }
  // 3. Perturb first switch, keep second switch
  for (const n1 of c1Neighbors) {
    plausiblePairs.push([n1, c2]);
  }
  // 4. Perturb both
  for (let i = 0; i < Math.min(c1Neighbors.length, c2Neighbors.length); i += 1) {
    plausiblePairs.push([c1Neighbors[i], c2Neighbors[i]]);
  }

  const shuffledPlausible = fisherYatesShuffle(plausiblePairs, rng);
  const seenPairs = new Set([pairKey(c1, c2)]);
  const usedOutputs = new Set([composeSwitches(c1, c2)]);
  const distractors = [];

  const tryAddCandidate = (d1, d2, allowSharedWrongOutput = false) => {
    const key = pairKey(d1, d2);
    if (seenPairs.has(key)) {
      return false;
    }

    const { finalSequence } = applySwitchChain(inputSequence, [d1, d2]);
    if (sequencesEqual(finalSequence, targetOutput)) {
      return false;
    }

    const netCode = composeSwitches(d1, d2);
    if (!allowSharedWrongOutput && usedOutputs.has(netCode)) {
      return false;
    }

    seenPairs.add(key);
    usedOutputs.add(netCode);
    distractors.push([d1, d2]);
    return distractors.length === 2;
  };

  for (const [d1, d2] of shuffledPlausible) {
    if (tryAddCandidate(d1, d2, false)) {
      return distractors;
    }
  }

  // Fallback across all 24x24 combinations
  const shuffledA = fisherYatesShuffle(ALL_PERMUTATIONS, rng);
  const shuffledB = fisherYatesShuffle(ALL_PERMUTATIONS, rng);
  for (const d1 of shuffledA) {
    for (const d2 of shuffledB) {
      if (tryAddCandidate(d1, d2, false)) {
        return distractors;
      }
    }
  }

  // Last-resort fallback allowing shared wrong output if needed
  for (const d1 of shuffledA) {
    for (const d2 of shuffledB) {
      if (tryAddCandidate(d1, d2, true)) {
        return distractors;
      }
    }
  }

  throw new Error('Unable to generate two valid paired distractors for Level 5.');
}
