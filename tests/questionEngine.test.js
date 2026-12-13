import { describe, it, expect } from 'vitest';
import {
  LEVEL_CONFIGS,
  areQuestionsEquivalent,
  generateQuestion,
} from '../src/engine/questionGenerator.js';
import {
  LEVEL_STRUCTURES,
  getOptionCodeKey,
  validateOptionAgainstQuestion,
  validateQuestion,
} from '../src/engine/answerValidator.js';
import { QuestionHistoryManager } from '../src/engine/questionHistory.js';
import { isValidPermutationCode } from '../src/engine/permutations.js';

describe('Procedural Question Generation Engine (50,000+ Questions)', () => {
  const QUESTIONS_PER_LEVEL = 10000;

  for (let level = 1; level <= 5; level += 1) {
    it(`generates and validates ${QUESTIONS_PER_LEVEL} questions for Level ${level}`, () => {
      const history = new QuestionHistoryManager({ storage: null, maxSize: 300 });
      const structure = LEVEL_STRUCTURES[level];
      const optionCounts = { A: 0, B: 0, C: 0 };

      for (let i = 0; i < QUESTIONS_PER_LEVEL; i += 1) {
        const q = generateQuestion({ level, historyManager: history });

        // Structural validation
        expect(q.level).toBe(level);
        expect(q.levelMeta).toBe(LEVEL_CONFIGS[level]);
        expect(q.inputSequence).toHaveLength(4);
        expect(q.outputSequence).toHaveLength(4);
        expect(q.visibleSwitches).toHaveLength(structure.switchCount);
        expect(q.unknownIndices).toEqual(structure.unknownIndices);
        expect(q.options).toHaveLength(3);

        // Distinct symbols check
        const inputTypes = new Set(q.inputSequence.map((s) => s.type));
        expect(inputTypes.size).toBe(4);

        // Validate visible switches
        q.visibleSwitches.forEach((code, idx) => {
          if (structure.unknownIndices.includes(idx)) {
            expect(code).toBeNull();
          } else {
            expect(isValidPermutationCode(code)).toBe(true);
          }
        });

        // Full mathematical validation
        const validation = validateQuestion(q);
        expect(validation.valid).toBe(true);
        expect(validation.errors).toEqual([]);

        // Verify distinct options and exact 1 correct vs 2 incorrect outputs
        const keys = new Set(q.options.map((opt) => getOptionCodeKey(opt)));
        expect(keys.size).toBe(3);

        let correctHits = 0;
        let incorrectHits = 0;
        for (const opt of q.options) {
          const evalResult = validateOptionAgainstQuestion(q, opt);
          if (evalResult.isCorrect) {
            correctHits += 1;
            expect(opt.isCorrect).toBe(true);
            expect(opt.id).toBe(q.correctOptionId);
          } else {
            incorrectHits += 1;
            expect(opt.isCorrect).toBe(false);
          }
        }
        expect(correctHits).toBe(1);
        expect(incorrectHits).toBe(2);

        optionCounts[q.correctOptionId] += 1;
      }

      // Check answer position distribution is reasonably uniform (~33.3% each, within 28%-39%)
      for (const label of ['A', 'B', 'C']) {
        const ratio = optionCounts[label] / QUESTIONS_PER_LEVEL;
        expect(ratio).toBeGreaterThan(0.28);
        expect(ratio).toBeLessThan(0.39);
      }
    }, 30000);
  }

  it('prevents recent repetitions via bounded QuestionHistoryManager and detects equivalent puzzles', () => {
    const history = new QuestionHistoryManager({ storage: null, maxSize: 200 });
    const seen = new Set();

    for (let i = 0; i < 150; i += 1) {
      const q = generateQuestion({ level: 2, historyManager: history });
      expect(seen.has(q.signature)).toBe(false);
      seen.add(q.signature);
    }

    const q1 = generateQuestion({ level: 1, historyManager: null });
    const q2 = {
      ...q1,
      options: [...q1.options].reverse(),
    };
    expect(areQuestionsEquivalent(q1, q2)).toBe(true);
  });

  it('never enters an infinite loop even when history has tiny retry limit', () => {
    const history = new QuestionHistoryManager({ storage: null, maxSize: 500 });
    const q = generateQuestion({ level: 1, historyManager: history, maxRetries: 1 });
    expect(validateQuestion(q).valid).toBe(true);

    // Deterministic constant RNG always produces same candidate; must still terminate immediately
    const constantRng = () => 0.25;
    const first = generateQuestion({ level: 1, historyManager: history, rng: constantRng, maxRetries: 5 });
    const second = generateQuestion({ level: 1, historyManager: history, rng: constantRng, maxRetries: 5 });
    expect(first.signature).toBe(second.signature);
    expect(validateQuestion(second).valid).toBe(true);
  });

  it('safely handles corrupted and invalid Local Storage data', () => {
    const brokenStorage = {
      getItem: () => '{not-valid-json',
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    };

    const manager = new QuestionHistoryManager({ storage: brokenStorage });
    expect(manager.size).toBe(0);
    expect(() => manager.add('L1|TEST')).not.toThrow();
    expect(manager.has('L1|TEST')).toBe(true);

    const nonArrayStorage = {
      getItem: () => JSON.stringify({ unexpected: 'object' }),
      setItem: () => {},
    };
    const manager2 = new QuestionHistoryManager({ storage: nonArrayStorage });
    expect(manager2.size).toBe(0);
  });
});
