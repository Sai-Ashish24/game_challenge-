import { describe, it, expect } from 'vitest';
import { SYMBOL_CATALOG } from '../src/engine/symbols.js';
import { QuestionHistoryManager } from '../src/engine/questionHistory.js';
import {
  allDifferent,
  allSame,
  compareColumns,
  compareRows,
  countDistinct,
  equalAtPositions,
  frequencySignaturesEqual,
  getEqualitySignature,
  getFrequencySignature,
} from '../src/inductive/engine/matrixUtils.js';
import {
  ENABLED_FREQUENCY_PATTERNS,
  FREQUENCY_PATTERNS,
  generateMatrixForFrequency,
  matchesFrequencyPattern,
} from '../src/inductive/engine/frequencyRules.js';
import { POSITION_RULES, RULE_CATEGORIES } from '../src/inductive/engine/positionRules.js';
import { INDUCTIVE_LEVEL_CONFIGS } from '../src/inductive/engine/ruleRegistry.js';
import {
  buildInductiveSignature,
  generateInductiveQuestion,
} from '../src/inductive/engine/questionGenerator.js';
import {
  solveInductiveQuestion,
  validateInductiveQuestion,
} from '../src/inductive/engine/ambiguityValidator.js';
import { evaluateInductiveAnswer } from '../src/inductive/engine/answerValidator.js';

/**
 * Deterministic Mulberry32 PRNG for reproducible tests.
 */
function createSeededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VALID_SYMBOLS = new Set(SYMBOL_CATALOG.map((s) => s.type));

describe('Inductive Engine — Strict Two-Approach & Two-Level Validation', () => {
  it('enforces exact equality signatures, frequency signatures, and 9-cell size validation', () => {
    expect(getEqualitySignature(['triangle', 'circle', 'triangle'])).toBe('0,1,0');
    expect(getEqualitySignature(['square', 'star', 'square'])).toBe('0,1,0');
    expect(getEqualitySignature(['circle', 'circle', 'triangle'])).toBe('0,0,1');
    expect(allSame(['a', 'a', 'a'])).toBe(true);
    expect(allDifferent(['a', 'b', 'c'])).toBe(true);
    expect(countDistinct(['a', 'b', 'a', 'c'])).toBe(3);

    const grid = [
      'circle', 'triangle', 'circle',
      'square', 'star', 'square',
      'diamond', 'cross', 'diamond',
    ];
    expect(equalAtPositions(grid, [0, 2])).toBe(true);
    expect(compareRows(grid, 0, 2, 'signature')).toBe(true);
    expect(compareColumns(grid, 0, 2, 'signature')).toBe(true);
    expect(getFrequencySignature(grid)).toEqual([1, 1, 1, 2, 2, 2]);

    // Frequency exact equality: [1,1,2,5] !== [1,2,2,4]
    expect(frequencySignaturesEqual([1, 1, 2, 5], [1, 2, 2, 4])).toBe(false);
    expect(frequencySignaturesEqual([1, 1, 2, 5], [1, 1, 2, 5])).toBe(true);

    // Reject matrices with != 9 cells
    expect(() => getFrequencySignature(['a', 'b', 'c'])).toThrow('Invalid matrix size');
    expect(() => getFrequencySignature(Array(10).fill('a'))).toThrow('Invalid matrix size');
  });

  it('supports only two difficulty levels (Easy & Hard) and only the four Approach 1 categories', () => {
    expect(Object.keys(INDUCTIVE_LEVEL_CONFIGS).map(Number)).toEqual([1, 2]);
    expect(INDUCTIVE_LEVEL_CONFIGS[1].name).toBe('Easy');
    expect(INDUCTIVE_LEVEL_CONFIGS[2].name).toBe('Hard');
    expect(Object.keys(RULE_CATEGORIES)).toEqual(['ROWS', 'COLUMNS', 'CORNERS', 'DIAGONALS']);

    // Ensure Level 1 contains strictly the 9 uniform same-element rules across the 4 categories
    expect(POSITION_RULES).toHaveLength(9);
    for (const rule of POSITION_RULES) {
      expect(['ROWS', 'COLUMNS', 'CORNERS', 'DIAGONALS']).toContain(rule.category);
      expect(rule.id).toMatch(/_ALL_SAME$/);
    }
  });

  it('validates all 7 frequency configurations and rejects disabled 10-cell [1, 1, 1, 7]', () => {
    expect(FREQUENCY_PATTERNS).toHaveLength(7);
    expect(ENABLED_FREQUENCY_PATTERNS).toHaveLength(6);

    const disabledCfg = FREQUENCY_PATTERNS.find((f) => f.id === 'FREQ_1_1_1_7');
    expect(disabledCfg).toBeDefined();
    expect(disabledCfg.enabled).toBe(false);
    expect(disabledCfg.sum).toBe(10);
    expect(() => generateMatrixForFrequency(disabledCfg, [...VALID_SYMBOLS])).toThrow();
    expect(() =>
      generateInductiveQuestion({
        level: 2,
        forceFrequencyId: 'FREQ_1_1_1_7',
        historyManager: null,
      }),
    ).toThrow();

    const rng = createSeededRng(101);
    for (const cfg of ENABLED_FREQUENCY_PATTERNS) {
      expect(cfg.pattern.reduce((a, b) => a + b, 0)).toBe(9);
      const m = generateMatrixForFrequency(cfg, [...VALID_SYMBOLS], rng);
      expect(m).toHaveLength(9);
      expect(matchesFrequencyPattern(m, cfg.pattern)).toBe(true);
    }
  });

  it('independent solver detects competing positional pairs, Approach 1, and Approach 2 accurately', () => {
    // Competing positional rules: both references satisfy ROW_0_ALL_SAME and COL_0_ALL_SAME;
    // Cand A & B satisfy ROW_0_ALL_SAME; Cand B & C satisfy COL_0_ALL_SAME
    const ref1 = ['a', 'a', 'a', 'a', 'c', 'd', 'a', 'f', 'g'];
    const ref2 = ['x', 'x', 'x', 'x', 'z', 'w', 'x', 'n', 'p'];
    const candA = ['k', 'k', 'k', 'b', 'c', 'd', 'e', 'f', 'g'];
    const candB = ['m', 'm', 'm', 'm', 'c', 'd', 'm', 'f', 'g'];
    const candC = ['q', 'r', 's', 'q', 'u', 'v', 'q', 'x', 'y'];
    const candD = ['b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

    const solvedAmbiguous = solveInductiveQuestion([ref1, ref2], [candA, candB, candC, candD]);
    expect(solvedAmbiguous.solvable).toBe(false);
    expect(solvedAmbiguous.ambiguous).toBe(true);

    // Order-independent answer evaluation
    const rng = createSeededRng(202);
    const q = generateInductiveQuestion({ level: 1, historyManager: null, rng });
    const [c1, c2] = q.correctIds;
    const wrongIds = q.candidates.filter((c) => !c.isCorrect).map((c) => c.id);
    expect(evaluateInductiveAnswer(q, [c1, c2]).isCorrect).toBe(true);
    expect(evaluateInductiveAnswer(q, [c2, c1]).isCorrect).toBe(true);
    expect(evaluateInductiveAnswer(q, [c1, wrongIds[0]]).isPartial).toBe(true);
    expect(evaluateInductiveAnswer(q, wrongIds).isIncorrect).toBe(true);
  });

  it('tests every supported positional rule individually and every enabled frequency configuration individually', () => {
    const rng = createSeededRng(303);

    for (const rule of POSITION_RULES) {
      const q = generateInductiveQuestion({
        level: 1,
        forceRuleId: rule.id,
        historyManager: null,
        rng,
      });
      const validation = validateInductiveQuestion(q);
      expect(validation.valid).toBe(true);
      expect(validation.solved.approach).toBe('positional');
      expect(q.explanation.ruleTitle).toBeTruthy();
      expect(Object.keys(q.explanation.candidateAnalyses)).toEqual(['A', 'B', 'C', 'D']);
    }

    for (const freqCfg of ENABLED_FREQUENCY_PATTERNS) {
      const q = generateInductiveQuestion({
        level: 2,
        forceFrequencyId: freqCfg.id,
        historyManager: null,
        rng,
      });
      const validation = validateInductiveQuestion(q);
      expect(validation.valid).toBe(true);
      expect(validation.solved.approach).toBe('frequency');
      expect(q.frequencyId).toBe(freqCfg.id);
      expect(Object.keys(q.explanation.candidateAnalyses)).toEqual(['A', 'B', 'C', 'D']);
    }
  });

  it('generates and independently validates 25,000 Easy questions with rejection tracking', () => {
    const COUNT = 25000;
    const rng = createSeededRng(40404);
    const history = new QuestionHistoryManager({ storage: null, maxSize: 300 });
    const rejectionStats = { totalRejected: 0, byReason: {} };
    const pairCounts = new Map();

    for (let i = 0; i < COUNT; i += 1) {
      const q = generateInductiveQuestion({
        level: 1,
        historyManager: history,
        rng,
        rejectionStats,
      });

      expect(q.level).toBe(1);
      expect(q.approach).toBe('positional');
      expect(q.references).toHaveLength(2);
      expect(q.candidates).toHaveLength(4);
      expect(q.correctIds).toHaveLength(2);

      for (const m of [...q.references, ...q.candidates.map((c) => c.matrix)]) {
        expect(m).toHaveLength(9);
        for (const sym of m) {
          expect(VALID_SYMBOLS.has(sym)).toBe(true);
        }
      }

      const validation = validateInductiveQuestion(q);
      if (!validation.valid) {
        throw new Error(`Easy question #${i} invalid: ${validation.errors.join(' | ')}`);
      }

      // Explanation matches actual matrix contents & validated rule
      expect(q.explanation.highlightCells).toEqual(q.highlightCells);
      for (const cand of q.candidates) {
        if (cand.isCorrect) {
          expect(q.explanation.candidateAnalyses[cand.id]).toContain('Matches');
        } else {
          expect(q.explanation.candidateAnalyses[cand.id]).toContain('Fails');
        }
      }

      const pairKey = [...q.correctIds].sort().join('');
      pairCounts.set(pairKey, (pairCounts.get(pairKey) || 0) + 1);
    }

    for (const pairKey of ['AB', 'AC', 'AD', 'BC', 'BD', 'CD']) {
      const ratio = (pairCounts.get(pairKey) || 0) / COUNT;
      expect(ratio).toBeGreaterThan(0.13);
      expect(ratio).toBeLessThan(0.21);
    }

    // Report rejection metrics in test output for auditability
    console.info('Easy (25,000) rejection stats:', JSON.stringify(rejectionStats));
  }, 90000);

  it('generates and independently validates 25,000 Hard questions with rejection tracking', () => {
    const COUNT = 25000;
    const rng = createSeededRng(50505);
    const history = new QuestionHistoryManager({ storage: null, maxSize: 300 });
    const rejectionStats = { totalRejected: 0, byReason: {} };
    const pairCounts = new Map();

    for (let i = 0; i < COUNT; i += 1) {
      const q = generateInductiveQuestion({
        level: 2,
        historyManager: history,
        rng,
        rejectionStats,
      });

      expect(q.level).toBe(2);
      expect(q.approach).toBe('frequency');
      expect(q.references).toHaveLength(2);
      expect(q.candidates).toHaveLength(4);
      expect(q.correctIds).toHaveLength(2);

      const validation = validateInductiveQuestion(q);
      if (!validation.valid) {
        throw new Error(`Hard question #${i} invalid: ${validation.errors.join(' | ')}`);
      }

      // Verify frequency explanations match actual candidate signatures
      const refSigText = `(${getFrequencySignature(q.references[0]).join(', ')})`;
      for (const cand of q.candidates) {
        const candSigText = `(${getFrequencySignature(cand.matrix).join(', ')})`;
        if (cand.isCorrect) {
          expect(candSigText).toBe(refSigText);
          expect(q.explanation.candidateAnalyses[cand.id]).toContain(`Matches frequency signature ${refSigText}`);
        } else {
          expect(candSigText).not.toBe(refSigText);
          expect(q.explanation.candidateAnalyses[cand.id]).toContain(`Has frequency signature ${candSigText}`);
        }
      }

      const pairKey = [...q.correctIds].sort().join('');
      pairCounts.set(pairKey, (pairCounts.get(pairKey) || 0) + 1);
    }

    for (const pairKey of ['AB', 'AC', 'AD', 'BC', 'BD', 'CD']) {
      const ratio = (pairCounts.get(pairKey) || 0) / COUNT;
      expect(ratio).toBeGreaterThan(0.13);
      expect(ratio).toBeLessThan(0.21);
    }

    console.info('Hard (25,000) rejection stats:', JSON.stringify(rejectionStats));
  }, 90000);

  it('prevents recent repetitions and falls back safely within bounded retry limits', () => {
    const rng = createSeededRng(606);
    const history = new QuestionHistoryManager({ storage: null, maxSize: 200 });
    const seen = new Set();

    for (let i = 0; i < 120; i += 1) {
      const q = generateInductiveQuestion({ level: 1, historyManager: history, rng });
      expect(seen.has(q.signature)).toBe(false);
      seen.add(q.signature);
    }

    // Symbol identity remapping preserves logical signature
    const qSample = generateInductiveQuestion({ level: 1, historyManager: null, rng });
    const reversedCatalog = [...SYMBOL_CATALOG].reverse().map((s) => s.type);
    const remap = new Map(SYMBOL_CATALOG.map((s, idx) => [s.type, reversedCatalog[idx]]));
    const remappedSig = buildInductiveSignature({
      approach: qSample.approach,
      ruleOrFreqId: qSample.ruleId,
      references: qSample.references.map((m) => m.map((s) => remap.get(s))),
      candidates: qSample.candidates.map((c) => ({
        ...c,
        matrix: c.matrix.map((s) => remap.get(s)),
      })),
    });
    expect(remappedSig).toBe(qSample.signature);

    // Exhausted retries (maxRetries=0) triggers validated fallback puzzle without throwing
    const fallbackEasy = generateInductiveQuestion({ level: 1, historyManager: history, maxRetries: 0, rng });
    expect(validateInductiveQuestion(fallbackEasy).valid).toBe(true);
    const fallbackHard = generateInductiveQuestion({ level: 2, historyManager: history, maxRetries: 0, rng });
    expect(validateInductiveQuestion(fallbackHard).valid).toBe(true);
  });
});
