import { describe, it, expect } from 'vitest';
import {
  ALL_PERMUTATIONS,
  IDENTITY_PERMUTATION,
  generateAllPermutations,
  isValidPermutationCode,
} from '../src/engine/permutations.js';
import {
  applySwitch,
  applySwitchChain,
  calculateMissingSwitch,
  composeSwitchChain,
  composeSwitches,
  deriveTransformationCode,
  invertPermutation,
  reverseSwitchChain,
  sequencesEqual,
} from '../src/engine/transformations.js';

describe('Permutations and Transformations Engine (Exhaustive)', () => {
  it('generates all 24 unique permutations of 1234', () => {
    const generated = generateAllPermutations();
    expect(generated).toHaveLength(24);
    expect(new Set(generated).size).toBe(24);
    expect(ALL_PERMUTATIONS).toHaveLength(24);
    for (const code of generated) {
      expect(isValidPermutationCode(code)).toBe(true);
    }
  });

  it('rejects invalid permutation codes', () => {
    const invalidCodes = ['', '123', '12345', '1123', '1235', '0123', 'abcd', null, undefined, 1234];
    for (const code of invalidCodes) {
      expect(isValidPermutationCode(code)).toBe(false);
    }
  });

  it('matches the prompt example: Triangle, Circle, Square, Diamond with 3142', () => {
    const input = ['Triangle', 'Circle', 'Square', 'Diamond'];
    const originalCopy = [...input];
    const output = applySwitch(input, '3142');
    expect(output).toEqual(['Square', 'Triangle', 'Diamond', 'Circle']);
    // Never mutate original array
    expect(input).toEqual(originalCopy);
  });

  it('exhaustively verifies all 24 permutations, their inverses, composition, and derivation', () => {
    const base = ['A', 'B', 'C', 'D'];

    for (const code of ALL_PERMUTATIONS) {
      const inv = invertPermutation(code);
      expect(isValidPermutationCode(inv)).toBe(true);

      // Forward then inverse returns original
      const forward = applySwitch(base, code);
      const back = applySwitch(forward, inv);
      expect(sequencesEqual(back, base)).toBe(true);

      // Inverse then forward also returns original
      const invFirst = applySwitch(base, inv);
      const fwdSecond = applySwitch(invFirst, code);
      expect(sequencesEqual(fwdSecond, base)).toBe(true);

      // Composing with inverse yields identity 1234 in both orders
      expect(composeSwitches(code, inv)).toBe(IDENTITY_PERMUTATION);
      expect(composeSwitches(inv, code)).toBe(IDENTITY_PERMUTATION);

      // Derive transformation matches original code
      expect(deriveTransformationCode(base, forward)).toBe(code);
    }
  });

  it('exhaustively verifies composition associativity for all 24x24 pairs', () => {
    const base = [
      { id: '1', type: 'triangle' },
      { id: '2', type: 'circle' },
      { id: '3', type: 'square' },
      { id: '4', type: 'diamond' },
    ];

    for (const c1 of ALL_PERMUTATIONS) {
      for (const c2 of ALL_PERMUTATIONS) {
        const { finalSequence } = applySwitchChain(base, [c1, c2]);
        const composed = composeSwitches(c1, c2);
        const direct = applySwitch(base, composed);
        expect(sequencesEqual(finalSequence, direct)).toBe(true);
      }
    }
  });

  it('verifies forward and reverse positioning for triple-switch chains', () => {
    const base = ['T', 'C', 'S', 'D'];
    const c1 = '2413';
    const c2 = '4132';
    const c3 = '3142';
    const { finalSequence, steps } = applySwitchChain(base, [c1, c2, c3]);

    expect(steps).toHaveLength(4);
    expect(composeSwitchChain([c1, c2, c3])).toBe(deriveTransformationCode(base, finalSequence));

    // Level 3: forward positioning (c1, c2 known; c3 unknown)
    const missingThird = calculateMissingSwitch({
      inputSequence: base,
      outputSequence: finalSequence,
      switches: [c1, c2, null],
      unknownIndex: 2,
    });
    expect(missingThird.code).toBe(c3);

    // Level 4: reverse positioning (c1 unknown; c2, c3 known)
    const missingFirst = calculateMissingSwitch({
      inputSequence: base,
      outputSequence: finalSequence,
      switches: [null, c2, c3],
      unknownIndex: 0,
    });
    expect(missingFirst.code).toBe(c1);

    const reversed = reverseSwitchChain(finalSequence, [c2, c3]);
    expect(sequencesEqual(reversed.reversedSequence, steps[1])).toBe(true);
  });
});
