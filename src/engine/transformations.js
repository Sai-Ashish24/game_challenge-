import { IDENTITY_PERMUTATION, getRandomPermutation, isValidPermutationCode } from './permutations.js';

function assertFourElementSequence(sequence, context = 'sequence') {
  if (!Array.isArray(sequence) || sequence.length !== 4) {
    throw new Error(`Invalid ${context}: expected an array of length 4.`);
  }
}

function assertValidCode(code, context = 'switch code') {
  if (!isValidPermutationCode(code)) {
    throw new Error(`Invalid ${context}: "${String(code)}" is not a valid 4-digit permutation.`);
  }
}

function getItemKey(item) {
  if (item !== null && typeof item === 'object') {
    return item.id ?? item.type ?? JSON.stringify(item);
  }
  return String(item);
}

/**
 * Checks whether two 4-element symbol sequences represent the exact same order.
 *
 * @param {readonly unknown[]} seqA
 * @param {readonly unknown[]} seqB
 * @returns {boolean}
 */
export function sequencesEqual(seqA, seqB) {
  if (!Array.isArray(seqA) || !Array.isArray(seqB) || seqA.length !== seqB.length) {
    return false;
  }
  for (let i = 0; i < seqA.length; i += 1) {
    if (getItemKey(seqA[i]) !== getItemKey(seqB[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Applies a single 4-digit permutation code to a 4-element sequence without mutating it.
 * Position k (1-indexed) in `code` selects `sequence[k - 1]` for that output slot.
 *
 * @template T
 * @param {readonly T[]} sequence
 * @param {string} code
 * @returns {T[]}
 */
export function applySwitch(sequence, code) {
  assertFourElementSequence(sequence);
  assertValidCode(code);
  return code.split('').map((position) => sequence[Number(position) - 1]);
}

/**
 * Applies multiple switches sequentially to a starting sequence.
 * Each switch operates on the output of the preceding switch.
 *
 * @template T
 * @param {readonly T[]} sequence
 * @param {readonly string[]} codes
 * @returns {{ finalSequence: T[], steps: T[][] }}
 */
export function applySwitchChain(sequence, codes) {
  assertFourElementSequence(sequence);
  if (!Array.isArray(codes) || codes.length === 0) {
    throw new Error('Switch chain must contain at least one switch code.');
  }

  const steps = [[...sequence]];
  let current = [...sequence];
  for (const code of codes) {
    current = applySwitch(current, code);
    steps.push(current);
  }

  return {
    finalSequence: current,
    steps,
  };
}

/**
 * Composes two switch codes into the single equivalent permutation code
 * such that applySwitch(seq, composeSwitches(first, second)) === applySwitch(applySwitch(seq, first), second).
 *
 * @param {string} firstCode
 * @param {string} secondCode
 * @returns {string}
 */
export function composeSwitches(firstCode, secondCode) {
  assertValidCode(firstCode, 'first switch code');
  assertValidCode(secondCode, 'second switch code');
  return applySwitch(firstCode.split(''), secondCode).join('');
}

/**
 * Composes an entire chain of switch codes into one net permutation code.
 *
 * @param {readonly string[]} codes
 * @returns {string}
 */
export function composeSwitchChain(codes) {
  if (!Array.isArray(codes) || codes.length === 0) {
    return IDENTITY_PERMUTATION;
  }
  return codes.reduce((acc, code) => composeSwitches(acc, code));
}

/**
 * Computes the mathematical inverse permutation code.
 * composeSwitches(code, invertPermutation(code)) === "1234"
 *
 * @param {string} code
 * @returns {string}
 */
export function invertPermutation(code) {
  assertValidCode(code);
  const inverse = Array(4);
  for (let outputPos = 0; outputPos < 4; outputPos += 1) {
    const inputIndex = Number(code[outputPos]) - 1;
    inverse[inputIndex] = String(outputPos + 1);
  }
  return inverse.join('');
}

/**
 * Reverses a sequence of known bottom switches starting from the final output sequence,
 * returning each intermediate state back toward the unknown switch.
 *
 * @template T
 * @param {readonly T[]} outputSequence
 * @param {readonly string[]} codesInForwardOrder
 * @returns {{ reversedSequence: T[], reverseSteps: Array<{ code: string, inverseCode: string, before: T[], after: T[] }> }}
 */
export function reverseSwitchChain(outputSequence, codesInForwardOrder) {
  assertFourElementSequence(outputSequence, 'outputSequence');
  let current = [...outputSequence];
  const reverseSteps = [];

  for (let i = codesInForwardOrder.length - 1; i >= 0; i -= 1) {
    const code = codesInForwardOrder[i];
    const inverseCode = invertPermutation(code);
    const next = applySwitch(current, inverseCode);
    reverseSteps.push({
      code,
      inverseCode,
      before: current,
      after: next,
    });
    current = next;
  }

  return {
    reversedSequence: current,
    reverseSteps,
  };
}

/**
 * Derives the unique switch code transforming `fromSequence` into `toSequence`.
 * Both sequences must contain the same 4 distinct items.
 *
 * @template T
 * @param {readonly T[]} fromSequence
 * @param {readonly T[]} toSequence
 * @returns {string}
 */
export function deriveTransformationCode(fromSequence, toSequence) {
  assertFourElementSequence(fromSequence, 'fromSequence');
  assertFourElementSequence(toSequence, 'toSequence');

  const sourcePositions = new Map();
  fromSequence.forEach((item, index) => {
    const key = getItemKey(item);
    if (sourcePositions.has(key)) {
      throw new Error('Duplicate item detected in fromSequence; items must be distinct.');
    }
    sourcePositions.set(key, index + 1);
  });

  const digits = toSequence.map((item) => {
    const pos = sourcePositions.get(getItemKey(item));
    if (!pos) {
      throw new Error('toSequence contains an item not present in fromSequence.');
    }
    return String(pos);
  });

  const code = digits.join('');
  assertValidCode(code, 'derived switch code');
  return code;
}

/**
 * Generates a random chain of `count` switch codes.
 * Ensures the overall composed chain is non-identity when `avoidIdentityNet` is true.
 *
 * @param {number} count
 * @param {{ avoidIdentitySwitches?: boolean, avoidIdentityNet?: boolean }} [options]
 * @param {() => number} [rng=Math.random]
 * @returns {string[]}
 */
export function generateRandomSwitchChain(count, options = {}, rng = Math.random) {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`Invalid switch chain length: ${count}`);
  }
  const { avoidIdentitySwitches = false, avoidIdentityNet = true } = options;

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const chain = [];
    for (let i = 0; i < count; i += 1) {
      chain.push(getRandomPermutation({ excludeIdentity: avoidIdentitySwitches }, rng));
    }
    if (!avoidIdentityNet || composeSwitchChain(chain) !== IDENTITY_PERMUTATION) {
      return chain;
    }
  }

  // Deterministic fallback guaranteed non-identity
  const chain = [];
  for (let i = 0; i < count; i += 1) {
    chain.push(i === 0 ? '2134' : getRandomPermutation({ excludeIdentity: true }, rng));
  }
  if (composeSwitchChain(chain) === IDENTITY_PERMUTATION) {
    chain[0] = chain[0] === '2134' ? '3142' : '2134';
  }
  return chain;
}

/**
 * Calculates the exact missing switch code for any single-unknown-switch puzzle
 * (Levels 1, 2, 3, and 4) by forwarding known switches before the unknown index
 * and reversing known switches after the unknown index.
 *
 * @param {{
 *   inputSequence: readonly unknown[],
 *   outputSequence: readonly unknown[],
 *   switches: readonly (string | null)[],
 *   unknownIndex: number
 * }} params
 * @returns {{
 *   code: string,
 *   preUnknownSequence: unknown[],
 *   postUnknownSequence: unknown[],
 *   forwardSteps: unknown[][],
 *   reverseSteps: Array<{ code: string, inverseCode: string, before: unknown[], after: unknown[] }>
 * }}
 */
export function calculateMissingSwitch({ inputSequence, outputSequence, switches, unknownIndex }) {
  assertFourElementSequence(inputSequence, 'inputSequence');
  assertFourElementSequence(outputSequence, 'outputSequence');

  const prefixSwitches = switches.slice(0, unknownIndex);
  const suffixSwitches = switches.slice(unknownIndex + 1);

  let preUnknownSequence = [...inputSequence];
  const forwardSteps = [[...inputSequence]];
  for (const code of prefixSwitches) {
    preUnknownSequence = applySwitch(preUnknownSequence, code);
    forwardSteps.push(preUnknownSequence);
  }

  const { reversedSequence: postUnknownSequence, reverseSteps } = reverseSwitchChain(
    outputSequence,
    suffixSwitches,
  );

  const code = deriveTransformationCode(preUnknownSequence, postUnknownSequence);

  return {
    code,
    preUnknownSequence,
    postUnknownSequence,
    forwardSteps,
    reverseSteps,
  };
}
