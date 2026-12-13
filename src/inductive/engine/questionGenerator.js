import { SYMBOL_CATALOG, SYMBOL_COLOR_PALETTE } from '../../engine/symbols.js';
import { QuestionHistoryManager } from '../../engine/questionHistory.js';
import { fisherYatesShuffle, pickRandom } from '../../utils/shuffle.js';
import {
  getEqualitySignature,
  getFrequencySignature,
  getSymbolCounts,
  getValuesAt,
} from './matrixUtils.js';
import {
  ENABLED_FREQUENCY_PATTERNS,
  generateMatrixForFrequency,
  pickDistractorFrequencyConfig,
} from './frequencyRules.js';
import { INDUCTIVE_LEVEL_CONFIGS, getPositionRuleById } from './ruleRegistry.js';
import { generateCompliantMatrix, generatePositionalDistractor } from './matrixGenerator.js';
import {
  evaluateFrequencyApproach,
  solveInductiveQuestion,
  validateInductiveQuestion,
} from './ambiguityValidator.js';

const SYMBOL_IDS = Object.freeze(SYMBOL_CATALOG.map((s) => s.type));
const SYMBOL_NAME_MAP = Object.fromEntries(SYMBOL_CATALOG.map((s) => [s.type, s.name]));
const CANDIDATE_LABELS = ['A', 'B', 'C', 'D'];
const INDUCTIVE_HISTORY_KEY = 'inductive_challenge_history_v2';
const DEFAULT_MAX_RETRIES = 40;

let sharedInductiveHistory = null;

export function getSharedInductiveHistoryManager() {
  if (!sharedInductiveHistory) {
    sharedInductiveHistory = new QuestionHistoryManager({
      storageKey: INDUCTIVE_HISTORY_KEY,
      maxSize: 500,
    });
  }
  return sharedInductiveHistory;
}

/**
 * Builds a canonical signature independent of colors, specific symbol identities,
 * and candidate option ordering.
 */
export function buildInductiveSignature({ approach, ruleOrFreqId, references, candidates }) {
  const refSigs = references.map((m) => getEqualitySignature(m)).sort();
  const candSigs = candidates.map((c) => getEqualitySignature(c.matrix)).sort();
  return `IND2|${approach}|${ruleOrFreqId}|REF:${refSigs.join(';')}|CAND:${candSigs.join(';')}`;
}

function createSymbolColorMap(rng) {
  const shuffledPalette = fisherYatesShuffle(SYMBOL_COLOR_PALETTE, rng);
  const map = {};
  SYMBOL_CATALOG.forEach((sym, idx) => {
    map[sym.type] = shuffledPalette[idx % shuffledPalette.length];
  });
  return map;
}

function formatCellsSummary(matrix, positions) {
  const names = getValuesAt(matrix, positions).map((sym) => SYMBOL_NAME_MAP[sym] || sym);
  return names.join(', ');
}

function buildPositionalExplanation({ rule, references, candidates, matchingReferenceRules }) {
  const positions = rule.highlightCells;
  const ref1Desc = formatCellsSummary(references[0], positions);
  const ref2Desc = formatCellsSummary(references[1], positions);

  const candidateAnalyses = {};
  for (const cand of candidates) {
    const cellNames = formatCellsSummary(cand.matrix, positions);
    const sig = getEqualitySignature(getValuesAt(cand.matrix, positions));
    if (cand.isCorrect) {
      candidateAnalyses[cand.id] = `Matches "${rule.name}" — target cells show [${cellNames}] (pattern ${sig}).`;
    } else {
      candidateAnalyses[cand.id] = `Fails "${rule.name}" — target cells show [${cellNames}] (pattern ${sig}), which does not satisfy the rule.`;
    }
  }

  return {
    approachLabel: 'Approach 1: Positional Similarity (Easy)',
    ruleTitle: rule.name,
    summary: `${rule.explanation} Reference 1 shows [${ref1Desc}]; Reference 2 shows [${ref2Desc}].`,
    highlightCells: [...positions],
    matchingRules: matchingReferenceRules.map((r) => r.id),
    candidateAnalyses,
  };
}

function buildFrequencyExplanation({ references, candidates, referenceSignature }) {
  const sigText = `(${referenceSignature.join(', ')})`;
  const candidateAnalyses = {};

  for (const cand of candidates) {
    const candSig = getFrequencySignature(cand.matrix);
    const candSigText = `(${candSig.join(', ')})`;
    if (cand.isCorrect) {
      candidateAnalyses[cand.id] = `Matches frequency signature ${sigText}.`;
    } else {
      candidateAnalyses[cand.id] = `Has frequency signature ${candSigText} instead of ${sigText}.`;
    }
  }

  return {
    approachLabel: 'Approach 2: Frequency of Geometric Shapes (Hard)',
    ruleTitle: `Sorted Frequency Signature ${sigText}`,
    summary: `No Approach 1 positional rule uniquely isolates two candidates. Both reference matrices share the exact sorted symbol frequency signature ${sigText}.`,
    referenceSignature: [...referenceSignature],
    referenceCounts: [getSymbolCounts(references[0]), getSymbolCounts(references[1])],
    candidateAnalyses,
  };
}

function recordRejection(rejectionStats, reasonKey) {
  if (!rejectionStats) return;
  rejectionStats.totalRejected = (rejectionStats.totalRejected || 0) + 1;
  rejectionStats.byReason = rejectionStats.byReason || {};
  rejectionStats.byReason[reasonKey] = (rejectionStats.byReason[reasonKey] || 0) + 1;
}

function tryBuildEasyQuestion(ruleId, rng, metrics, rejectionStats) {
  const rule = getPositionRuleById(ruleId);
  if (!rule) {
    throw new Error(`Invalid positional rule ID: ${ruleId}`);
  }

  const ref1 = generateCompliantMatrix(rule, SYMBOL_IDS, { rng });
  const ref2 = generateCompliantMatrix(rule, SYMBOL_IDS, { avoidMatrices: [ref1], rng });

  const corr1 = generateCompliantMatrix(rule, SYMBOL_IDS, {
    avoidMatrices: [ref1, ref2],
    rng,
  });
  const corr2 = generateCompliantMatrix(rule, SYMBOL_IDS, {
    avoidMatrices: [ref1, ref2, corr1],
    rng,
  });

  const wrong1 = generatePositionalDistractor({
    rule,
    baseMatrix: corr1,
    symbolPool: SYMBOL_IDS,
    preferFrequencyMatch: true,
    avoidMatrices: [ref1, ref2, corr1, corr2],
    rng,
  });

  const wrong2 = wrong1
    ? generatePositionalDistractor({
        rule,
        baseMatrix: corr2,
        symbolPool: SYMBOL_IDS,
        preferFrequencyMatch: true,
        avoidMatrices: [ref1, ref2, corr1, corr2, wrong1],
        rng,
      })
    : null;

  if (!wrong1 || !wrong2) {
    metrics.ambiguityRejections += 1;
    recordRejection(rejectionStats, 'distractor_generation_failed');
    return null;
  }

  const rawCandidates = [
    { matrix: corr1, intendedCorrect: true },
    { matrix: corr2, intendedCorrect: true },
    { matrix: wrong1, intendedCorrect: false },
    { matrix: wrong2, intendedCorrect: false },
  ];

  const shuffled = fisherYatesShuffle(rawCandidates, rng);
  const candidateMatrices = shuffled.map((item) => item.matrix);
  const intendedIds = shuffled
    .map((item, idx) => (item.intendedCorrect ? CANDIDATE_LABELS[idx] : null))
    .filter(Boolean);

  // Step 6-9: Independent solver verification
  const solved = solveInductiveQuestion([ref1, ref2], candidateMatrices);
  if (!solved.solvable || solved.approach !== 'positional') {
    metrics.ambiguityRejections += 1;
    recordRejection(
      rejectionStats,
      solved.ambiguous ? 'competing_positional_rules' : 'positional_not_uniquely_solvable',
    );
    return null;
  }

  if (
    intendedIds.length !== 2 ||
    solved.answerIds[0] !== intendedIds[0] ||
    solved.answerIds[1] !== intendedIds[1] ||
    !solved.decisiveRules.some((r) => r.id === rule.id)
  ) {
    metrics.ambiguityRejections += 1;
    recordRejection(rejectionStats, 'solver_disagreed_with_intended_rule');
    return null;
  }

  // Step 10: Reject if frequency analysis identifies a different unique pair
  const freqCheck = evaluateFrequencyApproach([ref1, ref2], candidateMatrices);
  if (freqCheck.uniquePairFound && freqCheck.pairKey !== solved.pairKey) {
    metrics.ambiguityRejections += 1;
    recordRejection(rejectionStats, 'competing_frequency_pair');
    return null;
  }

  // Build candidates & explanations directly from validated matrix contents & independent solver
  const validatedRule = solved.decisiveRules.find((r) => r.id === rule.id) || solved.decisiveRules[0];
  const tempCandidates = shuffled.map((item, idx) => ({
    id: CANDIDATE_LABELS[idx],
    label: CANDIDATE_LABELS[idx],
    matrix: item.matrix,
    isCorrect: solved.answerIds.includes(CANDIDATE_LABELS[idx]),
  }));

  const explanation = buildPositionalExplanation({
    rule: validatedRule,
    references: [ref1, ref2],
    candidates: tempCandidates,
    matchingReferenceRules: solved.matchingReferenceRules,
  });

  const candidates = tempCandidates.map((cand) => ({
    ...cand,
    failureReason: cand.isCorrect ? null : explanation.candidateAnalyses[cand.id],
  }));

  const signature = buildInductiveSignature({
    approach: 'positional',
    ruleOrFreqId: validatedRule.id,
    references: [ref1, ref2],
    candidates,
  });

  const question = {
    id: `ind-${Date.now().toString(36)}-${Math.floor(rng() * 1e8).toString(36)}`,
    level: 1,
    levelMeta: INDUCTIVE_LEVEL_CONFIGS[1],
    approach: 'positional',
    ruleId: validatedRule.id,
    ruleName: validatedRule.name,
    category: validatedRule.category,
    highlightCells: [...validatedRule.highlightCells],
    references: [ref1, ref2],
    candidates,
    correctIds: [...solved.answerIds],
    symbolColorMap: createSymbolColorMap(rng),
    signature,
    explanation,
  };

  const validation = validateInductiveQuestion(question);
  if (!validation.valid) {
    metrics.ambiguityRejections += 1;
    recordRejection(rejectionStats, 'final_validation_failed');
    return null;
  }

  return question;
}

function tryBuildHardQuestion(freqConfig, rng, metrics, rejectionStats) {
  const ref1 = generateMatrixForFrequency(freqConfig, SYMBOL_IDS, rng);
  const ref2 = generateMatrixForFrequency(freqConfig, SYMBOL_IDS, rng);
  const corr1 = generateMatrixForFrequency(freqConfig, SYMBOL_IDS, rng);
  const corr2 = generateMatrixForFrequency(freqConfig, SYMBOL_IDS, rng);

  const wrongCfg1 = pickDistractorFrequencyConfig(freqConfig, rng);
  const wrongCfg2 = pickDistractorFrequencyConfig(freqConfig, rng);
  const wrong1 = generateMatrixForFrequency(wrongCfg1, SYMBOL_IDS, rng);
  const wrong2 = generateMatrixForFrequency(wrongCfg2, SYMBOL_IDS, rng);

  const rawCandidates = [
    { matrix: corr1, intendedCorrect: true },
    { matrix: corr2, intendedCorrect: true },
    { matrix: wrong1, intendedCorrect: false },
    { matrix: wrong2, intendedCorrect: false },
  ];

  const shuffled = fisherYatesShuffle(rawCandidates, rng);
  const candidateMatrices = shuffled.map((item) => item.matrix);
  const intendedIds = shuffled
    .map((item, idx) => (item.intendedCorrect ? CANDIDATE_LABELS[idx] : null))
    .filter(Boolean);

  // Steps 7-11: Run independent solver — must NOT be solvable by Approach 1, MUST solve via Approach 2
  const solved = solveInductiveQuestion([ref1, ref2], candidateMatrices);
  if (!solved.solvable) {
    metrics.ambiguityRejections += 1;
    recordRejection(
      rejectionStats,
      solved.ambiguous ? 'hard_ambiguous_positional_accident' : 'hard_not_solvable',
    );
    return null;
  }

  if (solved.approach !== 'frequency') {
    metrics.ambiguityRejections += 1;
    recordRejection(rejectionStats, 'hard_solved_by_accidental_positional_rule');
    return null;
  }

  if (
    intendedIds.length !== 2 ||
    solved.answerIds[0] !== intendedIds[0] ||
    solved.answerIds[1] !== intendedIds[1]
  ) {
    metrics.ambiguityRejections += 1;
    recordRejection(rejectionStats, 'hard_solver_disagreed_with_intended');
    return null;
  }

  const tempCandidates = shuffled.map((item, idx) => ({
    id: CANDIDATE_LABELS[idx],
    label: CANDIDATE_LABELS[idx],
    matrix: item.matrix,
    isCorrect: solved.answerIds.includes(CANDIDATE_LABELS[idx]),
    symbolCounts: getSymbolCounts(item.matrix),
    frequencySignature: solved.candidateSignatures[idx],
  }));

  const explanation = buildFrequencyExplanation({
    references: [ref1, ref2],
    candidates: tempCandidates,
    referenceSignature: solved.referenceSignature,
  });

  const candidates = tempCandidates.map((cand) => ({
    ...cand,
    failureReason: cand.isCorrect ? null : explanation.candidateAnalyses[cand.id],
  }));

  const signature = buildInductiveSignature({
    approach: 'frequency',
    ruleOrFreqId: freqConfig.id,
    references: [ref1, ref2],
    candidates,
  });

  const question = {
    id: `ind-${Date.now().toString(36)}-${Math.floor(rng() * 1e8).toString(36)}`,
    level: 2,
    levelMeta: INDUCTIVE_LEVEL_CONFIGS[2],
    approach: 'frequency',
    frequencyId: freqConfig.id,
    frequencyPattern: [...freqConfig.pattern],
    category: 'FREQ',
    highlightCells: [],
    references: [ref1, ref2],
    candidates,
    correctIds: [...solved.answerIds],
    symbolColorMap: createSymbolColorMap(rng),
    signature,
    explanation,
  };

  const validation = validateInductiveQuestion(question);
  if (!validation.valid) {
    metrics.ambiguityRejections += 1;
    recordRejection(rejectionStats, 'hard_final_validation_failed');
    return null;
  }

  return question;
}

/**
 * Separately constructed and independently validated deterministic fallback puzzle
 * used only if bounded generation retries are exhausted.
 */
function buildValidatedFallbackQuestion(level, rng = Math.random) {
  const colorMap = createSymbolColorMap(rng);

  if (level === 1) {
    const ref1 = [
      'circle', 'circle', 'circle',
      'triangle', 'square', 'diamond',
      'star', 'pentagon', 'hexagon',
    ];
    const ref2 = [
      'cross', 'cross', 'cross',
      'octagon', 'crescent', 'triangle',
      'square', 'diamond', 'star',
    ];
    const corr1 = [
      'star', 'star', 'star',
      'circle', 'diamond', 'cross',
      'triangle', 'hexagon', 'octagon',
    ];
    const corr2 = [
      'diamond', 'diamond', 'diamond',
      'pentagon', 'circle', 'star',
      'crescent', 'square', 'cross',
    ];
    const wrong1 = [
      'star', 'circle', 'star',
      'star', 'diamond', 'cross',
      'triangle', 'hexagon', 'octagon',
    ];
    const wrong2 = [
      'diamond', 'pentagon', 'diamond',
      'diamond', 'circle', 'star',
      'crescent', 'square', 'cross',
    ];

    const raw = fisherYatesShuffle(
      [
        { matrix: corr1, intendedCorrect: true },
        { matrix: corr2, intendedCorrect: true },
        { matrix: wrong1, intendedCorrect: false },
        { matrix: wrong2, intendedCorrect: false },
      ],
      rng,
    );
    const solved = solveInductiveQuestion([ref1, ref2], raw.map((r) => r.matrix));
    const rule = solved.decisiveRules[0];
    const tempCandidates = raw.map((r, idx) => ({
      id: CANDIDATE_LABELS[idx],
      label: CANDIDATE_LABELS[idx],
      matrix: r.matrix,
      isCorrect: solved.answerIds.includes(CANDIDATE_LABELS[idx]),
    }));
    const explanation = buildPositionalExplanation({
      rule,
      references: [ref1, ref2],
      candidates: tempCandidates,
      matchingReferenceRules: solved.matchingReferenceRules,
    });
    const q = {
      id: `ind-fb-${Date.now().toString(36)}`,
      level: 1,
      levelMeta: INDUCTIVE_LEVEL_CONFIGS[1],
      approach: 'positional',
      ruleId: rule.id,
      ruleName: rule.name,
      category: rule.category,
      highlightCells: [...rule.highlightCells],
      references: [ref1, ref2],
      candidates: tempCandidates.map((c) => ({
        ...c,
        failureReason: c.isCorrect ? null : explanation.candidateAnalyses[c.id],
      })),
      correctIds: [...solved.answerIds],
      symbolColorMap: colorMap,
      signature: buildInductiveSignature({
        approach: 'positional',
        ruleOrFreqId: rule.id,
        references: [ref1, ref2],
        candidates: tempCandidates,
      }),
      explanation,
    };
    const check = validateInductiveQuestion(q);
    if (!check.valid) {
      throw new Error(`Fallback Easy puzzle failed validation: ${check.errors.join(' | ')}`);
    }
    return q;
  }

  // Level 2 Hard fallback (pattern [1, 1, 7] vs [1, 2, 2, 4])
  const freqCfg = ENABLED_FREQUENCY_PATTERNS.find((f) => f.id === 'FREQ_1_1_7');
  const metrics = { attempts: 1, ambiguityRejections: 0, historyCollisions: 0, fallbackUsed: true };
  for (let i = 0; i < 30; i += 1) {
    const q = tryBuildHardQuestion(freqCfg, rng, metrics, null);
    if (q) return q;
  }
  throw new Error('Unable to construct validated Hard fallback puzzle.');
}

/**
 * Generates a validated, unambiguous Inductive Logical Thinking question.
 * Level 1 = Easy (Approach 1: Positional Similarity)
 * Level 2 = Hard (Approach 2: Frequency of Geometric Shapes)
 *
 * @param {{
 *   level?: number,
 *   historyManager?: QuestionHistoryManager | null,
 *   rng?: () => number,
 *   maxRetries?: number,
 *   forceRuleId?: string,
 *   forceFrequencyId?: string,
 *   rejectionStats?: { totalRejected?: number, byReason?: Record<string, number> }
 * }} params
 */
export function generateInductiveQuestion({
  level = 1,
  historyManager = getSharedInductiveHistoryManager(),
  rng = Math.random,
  maxRetries = DEFAULT_MAX_RETRIES,
  forceRuleId,
  forceFrequencyId,
  rejectionStats = null,
} = {}) {
  const config = INDUCTIVE_LEVEL_CONFIGS[level];
  if (!config) {
    throw new Error(`Invalid Inductive level: ${String(level)}. Only Level 1 (Easy) and Level 2 (Hard) are supported.`);
  }

  const metrics = {
    attempts: 0,
    ambiguityRejections: 0,
    historyCollisions: 0,
    fallbackUsed: false,
  };

  let lastValidQuestion = null;

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    metrics.attempts += 1;

    let candidate = null;
    if (level === 1) {
      const ruleId = forceRuleId || pickRandom(config.allowedRuleIds, rng);
      candidate = tryBuildEasyQuestion(ruleId, rng, metrics, rejectionStats);
    } else {
      const freqConfig = forceFrequencyId
        ? ENABLED_FREQUENCY_PATTERNS.find((f) => f.id === forceFrequencyId)
        : pickRandom(ENABLED_FREQUENCY_PATTERNS, rng);
      if (!freqConfig) {
        throw new Error(`Requested frequency pattern is disabled or unknown: ${forceFrequencyId}`);
      }
      candidate = tryBuildHardQuestion(freqConfig, rng, metrics, rejectionStats);
    }

    if (!candidate) {
      continue;
    }

    lastValidQuestion = candidate;

    if (!historyManager || !historyManager.has(candidate.signature)) {
      if (historyManager) {
        historyManager.add(candidate.signature);
      }
      return {
        ...candidate,
        generationMetrics: metrics,
      };
    }

    metrics.historyCollisions += 1;
    recordRejection(rejectionStats, 'history_collision');
  }

  // Fallback 1: Valid question that collided in recent history
  if (lastValidQuestion) {
    metrics.fallbackUsed = true;
    if (historyManager) {
      historyManager.add(lastValidQuestion.signature);
    }
    return {
      ...lastValidQuestion,
      generationMetrics: metrics,
    };
  }

  // Fallback 2: Separately constructed & independently validated fallback puzzle
  metrics.fallbackUsed = true;
  const fallback = buildValidatedFallbackQuestion(level, rng);
  if (historyManager) {
    historyManager.add(fallback.signature);
  }
  return {
    ...fallback,
    generationMetrics: metrics,
  };
}
