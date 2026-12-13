import { SYMBOL_CATALOG } from '../../engine/symbols.js';
import {
  assertValidMatrix,
  frequencySignaturesEqual,
  getFrequencySignature,
} from './matrixUtils.js';
import { POSITION_RULES, getPositionRuleById } from './positionRules.js';
import { FREQUENCY_PATTERNS, validateFrequencyConfig } from './frequencyRules.js';

const VALID_SYMBOL_SET = new Set(SYMBOL_CATALOG.map((s) => s.type));
const CANDIDATE_LABELS = ['A', 'B', 'C', 'D'];

function formatPairKey(indices) {
  return [...indices].sort((a, b) => a - b).join('-');
}

/**
 * Evaluates Approach 2 (Frequency of Geometric Shapes) independently
 * on two references and four candidates without trusting stored labels.
 *
 * @param {ReadonlyArray<readonly string[]>} references
 * @param {ReadonlyArray<readonly string[]>} candidateMatrices
 */
export function evaluateFrequencyApproach(references, candidateMatrices) {
  const ref1Sig = getFrequencySignature(references[0]);
  const ref2Sig = getFrequencySignature(references[1]);

  if (!frequencySignaturesEqual(ref1Sig, ref2Sig)) {
    return {
      applicable: false,
      uniquePairFound: false,
      referenceSignature: null,
      matchingIndices: [],
      candidateSignatures: candidateMatrices.map((m) => getFrequencySignature(m)),
    };
  }

  const candidateSignatures = candidateMatrices.map((m) => getFrequencySignature(m));
  const matchingIndices = [];
  candidateSignatures.forEach((sig, idx) => {
    if (frequencySignaturesEqual(sig, ref1Sig)) {
      matchingIndices.push(idx);
    }
  });

  return {
    applicable: true,
    uniquePairFound: matchingIndices.length === 2,
    referenceSignature: ref1Sig,
    matchingIndices,
    pairKey: matchingIndices.length === 2 ? formatPairKey(matchingIndices) : null,
    candidateSignatures,
  };
}

/**
 * Independent solver implementing Sections 3 & 6 strictly without reading stored answers.
 *
 * Priority order:
 * 1. Approach 1 (Positional Similarity):
 *    - Checks every supported positional rule satisfied by both reference matrices.
 *    - Records rules satisfied by exactly two candidates.
 *    - Rejects as ambiguous if different positional rules identify different candidate pairs.
 *    - Accepts if all decisive positional rules identify the same candidate pair.
 * 2. Approach 2 (Frequency of Geometric Shapes):
 *    - Evaluated only when no positional rule identifies exactly two candidates.
 *    - Accepts only if both reference signatures match and exactly two candidates share that signature.
 *
 * @param {ReadonlyArray<readonly string[]>} references
 * @param {ReadonlyArray<readonly string[]>} candidateMatrices
 * @param {ReadonlyArray<object>} [rulesToCheck=POSITION_RULES]
 */
export function solveInductiveQuestion(
  references,
  candidateMatrices,
  rulesToCheck = POSITION_RULES,
) {
  if (!Array.isArray(references) || references.length !== 2) {
    return { solvable: false, ambiguous: false, reason: 'Expected exactly 2 reference matrices.' };
  }
  if (!Array.isArray(candidateMatrices) || candidateMatrices.length !== 4) {
    return { solvable: false, ambiguous: false, reason: 'Expected exactly 4 candidate matrices.' };
  }

  references.forEach((m, i) => assertValidMatrix(m, `reference ${i + 1}`));
  candidateMatrices.forEach((m, i) => assertValidMatrix(m, `candidate ${i + 1}`));

  const [ref1, ref2] = references;
  const candidatePairsMap = new Map();
  const matchingReferenceRules = [];

  for (const rule of rulesToCheck) {
    if (!rule.matches(ref1) || !rule.matches(ref2)) {
      continue;
    }
    matchingReferenceRules.push(rule);

    const matchingIndices = [];
    for (let idx = 0; idx < candidateMatrices.length; idx += 1) {
      if (rule.matches(candidateMatrices[idx])) {
        matchingIndices.push(idx);
      }
    }

    if (matchingIndices.length === 2) {
      const pairKey = formatPairKey(matchingIndices);
      if (!candidatePairsMap.has(pairKey)) {
        candidatePairsMap.set(pairKey, {
          indices: matchingIndices,
          rules: [],
        });
      }
      candidatePairsMap.get(pairKey).rules.push(rule);
    }
  }

  // Competing supported positional rules identify different pairs -> Ambiguous!
  if (candidatePairsMap.size > 1) {
    return {
      solvable: false,
      ambiguous: true,
      approach: 'positional',
      distinctPairCount: candidatePairsMap.size,
      competingPairs: Object.fromEntries(
        [...candidatePairsMap.entries()].map(([k, v]) => [k, v.rules.map((r) => r.id)]),
      ),
      reason: 'Competing positional rules identify different candidate pairs.',
    };
  }

  // Unique Approach 1 solution
  if (candidatePairsMap.size === 1) {
    const [pairKey, entry] = [...candidatePairsMap.entries()][0];
    return {
      solvable: true,
      ambiguous: false,
      approach: 'positional',
      pairKey,
      answerIndices: [...entry.indices],
      answerIds: entry.indices.map((idx) => CANDIDATE_LABELS[idx]),
      decisiveRules: entry.rules,
      matchingReferenceRules,
    };
  }

  // No positional rule identified exactly 2 candidates -> proceed to Approach 2
  const freqResult = evaluateFrequencyApproach(references, candidateMatrices);
  if (freqResult.uniquePairFound) {
    return {
      solvable: true,
      ambiguous: false,
      approach: 'frequency',
      pairKey: freqResult.pairKey,
      answerIndices: [...freqResult.matchingIndices],
      answerIds: freqResult.matchingIndices.map((idx) => CANDIDATE_LABELS[idx]),
      referenceSignature: freqResult.referenceSignature,
      candidateSignatures: freqResult.candidateSignatures,
      decisiveRules: [],
      matchingReferenceRules,
    };
  }

  return {
    solvable: false,
    ambiguous: false,
    reason: 'Neither Approach 1 nor Approach 2 identifies a unique pair of two candidates.',
  };
}

/**
 * Validates a complete Inductive question independently of generator metadata:
 * - Matrix dimensions (9 cells) & valid symbol vocabulary
 * - Level 1 (Easy): solvable strictly by Approach 1, intended pair matches solver,
 *   and Approach 2 does not identify a competing unique pair
 * - Level 2 (Hard): solvable strictly by Approach 2, zero decisive Approach 1 rules,
 *   valid enabled 9-cell frequency configuration, and intended pair matches solver
 *
 * @param {object} question
 * @returns {{ valid: boolean, errors: string[], solved?: object }}
 */
export function validateInductiveQuestion(question) {
  const errors = [];

  if (!question || typeof question !== 'object') {
    return { valid: false, errors: ['Question must be an object.'] };
  }

  if (question.level !== 1 && question.level !== 2) {
    errors.push(`Invalid Inductive difficulty level: ${String(question.level)}. Expected 1 (Easy) or 2 (Hard).`);
  }

  if (!Array.isArray(question.references) || question.references.length !== 2) {
    errors.push('Question must contain exactly 2 reference matrices.');
  }

  if (!Array.isArray(question.candidates) || question.candidates.length !== 4) {
    errors.push('Question must contain exactly 4 candidate matrices.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const allMatrices = [
    ...question.references,
    ...question.candidates.map((c) => c.matrix),
  ];

  allMatrices.forEach((matrix, idx) => {
    if (!Array.isArray(matrix) || matrix.length !== 9) {
      errors.push(`Matrix ${idx} must have exactly 9 cells.`);
    } else if (!matrix.every((sym) => VALID_SYMBOL_SET.has(sym))) {
      errors.push(`Matrix ${idx} contains invalid symbol ID.`);
    }
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const candidateMatrices = question.candidates.map((c) => c.matrix);
  const solved = solveInductiveQuestion(question.references, candidateMatrices);

  if (!solved.solvable) {
    errors.push(solved.reason || 'Question is not uniquely solvable.');
    return { valid: false, errors, solved };
  }

  const storedCorrectIds = [...(question.correctIds || [])].sort();
  const solvedIds = [...solved.answerIds].sort();
  if (
    storedCorrectIds.length !== 2 ||
    storedCorrectIds[0] !== solvedIds[0] ||
    storedCorrectIds[1] !== solvedIds[1]
  ) {
    errors.push(
      `Stored correctIds [${storedCorrectIds.join(',')}] disagree with independent solver [${solvedIds.join(',')}].`,
    );
  }

  question.candidates.forEach((cand) => {
    const shouldBeCorrect = solvedIds.includes(cand.id);
    if (Boolean(cand.isCorrect) !== shouldBeCorrect) {
      errors.push(`Candidate ${cand.id} isCorrect flag disagrees with independent solver.`);
    }
  });

  if (question.level === 1) {
    if (question.approach !== 'positional' || solved.approach !== 'positional') {
      errors.push(`Easy question must be solved via Approach 1 (positional), got ${solved.approach}.`);
    }
    const intendedRule = getPositionRuleById(question.ruleId);
    if (!intendedRule) {
      errors.push(`Unknown positional rule ID: ${String(question.ruleId)}`);
    } else if (!solved.decisiveRules.some((r) => r.id === intendedRule.id)) {
      errors.push(`Intended rule ${intendedRule.id} was not among decisive Approach 1 rules.`);
    }

    // Section 9 #10: Frequency analysis must NOT identify a different unique pair
    const freqCheck = evaluateFrequencyApproach(question.references, candidateMatrices);
    if (freqCheck.uniquePairFound && freqCheck.pairKey !== solved.pairKey) {
      errors.push(
        `Easy question has competing Approach 2 frequency pair (${freqCheck.pairKey}) vs Approach 1 pair (${solved.pairKey}).`,
      );
    }
  } else if (question.level === 2) {
    if (question.approach !== 'frequency' || solved.approach !== 'frequency') {
      errors.push(`Hard question must be solved via Approach 2 (frequency), got ${solved.approach}.`);
    }
    const freqConfig = FREQUENCY_PATTERNS.find((f) => f.id === question.frequencyId);
    if (!freqConfig || !validateFrequencyConfig(freqConfig)) {
      errors.push(`Invalid or disabled frequency configuration: ${String(question.frequencyId)}`);
    } else {
      const sortedTarget = [...freqConfig.pattern].sort((a, b) => a - b);
      if (!frequencySignaturesEqual(solved.referenceSignature, sortedTarget)) {
        errors.push(`Independent reference frequency signature disagrees with ${freqConfig.id}.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    solved,
  };
}
