import { generateRandomInputSequence } from './symbols.js';
import {
  applySwitchChain,
  calculateMissingSwitch,
  composeSwitchChain,
  generateRandomSwitchChain,
} from './transformations.js';
import { generatePairedDistractors, generateSingleSwitchDistractors } from './distractorGenerator.js';
import { validateQuestion } from './answerValidator.js';
import { buildQuestionSignature, QuestionHistoryManager } from './questionHistory.js';
import { fisherYatesShuffle } from '../utils/shuffle.js';

export const LEVEL_CONFIGS = Object.freeze({
  1: Object.freeze({
    level: 1,
    name: 'Easy',
    title: 'Single Switch',
    methodology: 'Direct numbering methodology',
    description: 'Determine the single switch code that transforms the input sequence into the output sequence.',
    switchCount: 1,
    unknownIndices: [0],
    isPaired: false,
  }),
  2: Object.freeze({
    level: 2,
    name: 'Medium',
    title: 'Reverse Double Switch',
    methodology: 'Reverse positioning methodology',
    description: 'Work backward through the known bottom switch to deduce the missing top switch.',
    switchCount: 2,
    unknownIndices: [0],
    isPaired: false,
  }),
  3: Object.freeze({
    level: 3,
    name: 'Hard',
    title: 'Forward Triple Switch',
    methodology: 'Forward positioning methodology',
    description: 'Apply the first two known switches sequentially, then find the missing third switch.',
    switchCount: 3,
    unknownIndices: [2],
    isPaired: false,
  }),
  4: Object.freeze({
    level: 4,
    name: 'Advanced',
    title: 'Reverse Triple Switch',
    methodology: 'Reverse positioning methodology',
    description: 'Reverse both known bottom switches from the output to deduce the missing first switch.',
    switchCount: 3,
    unknownIndices: [0],
    isPaired: false,
  }),
  5: Object.freeze({
    level: 5,
    name: 'Expert',
    title: 'Double Unknown Switch Combination',
    methodology: 'Combined positioning and logical deduction',
    description: 'Evaluate paired switch codes sequentially to identify the unique valid combination.',
    switchCount: 2,
    unknownIndices: [0, 1],
    isPaired: true,
  }),
});

const OPTION_LABELS = ['A', 'B', 'C'];
const DEFAULT_MAX_RETRIES = 40;

let sharedHistoryManager = null;

export function getSharedHistoryManager() {
  if (!sharedHistoryManager) {
    sharedHistoryManager = new QuestionHistoryManager();
  }
  return sharedHistoryManager;
}

/**
 * Generates one candidate question (unfiltered against history) for the given level.
 *
 * @param {number} level
 * @param {() => number} [rng=Math.random]
 */
function buildCandidateQuestion(level, rng = Math.random) {
  const config = LEVEL_CONFIGS[level];
  if (!config) {
    throw new Error(`Invalid difficulty level: ${String(level)}. Must be 1-5.`);
  }

  // 1-2. Select 4 visually distinct geometric symbols and randomize positions
  const inputSequence = generateRandomInputSequence(rng);

  // 3. Generate valid switch permutations
  const fullSwitches = generateRandomSwitchChain(
    config.switchCount,
    {
      avoidIdentitySwitches: level === 1,
      avoidIdentityNet: true,
    },
    rng,
  );

  // 4-5. Apply all switches sequentially and calculate output
  const { finalSequence: outputSequence, steps } = applySwitchChain(inputSequence, fullSwitches);
  const netCode = composeSwitchChain(fullSwitches);

  // 6. Hide switches according to difficulty level
  const visibleSwitches = fullSwitches.map((code, idx) =>
    config.unknownIndices.includes(idx) ? null : code,
  );

  let rawOptions;
  let solutionDetails;

  if (!config.isPaired) {
    const unknownIndex = config.unknownIndices[0];
    const calculated = calculateMissingSwitch({
      inputSequence,
      outputSequence,
      switches: visibleSwitches,
      unknownIndex,
    });

    const correctCode = calculated.code;
    // 7. Generate two plausible but incorrect options
    const distractors = generateSingleSwitchDistractors(
      {
        correctCode,
        inputSequence,
        targetOutput: outputSequence,
        switchesTemplate: visibleSwitches,
        unknownIndex,
      },
      rng,
    );

    rawOptions = [
      { codes: [correctCode], isCorrect: true },
      { codes: [distractors[0]], isCorrect: false },
      { codes: [distractors[1]], isCorrect: false },
    ];

    solutionDetails = {
      methodology: config.methodology,
      unknownIndex,
      correctCodes: [correctCode],
      fullSwitches: [...fullSwitches],
      stepSequences: steps,
      forwardSteps: calculated.forwardSteps,
      reverseSteps: calculated.reverseSteps,
      preUnknownSequence: calculated.preUnknownSequence,
      postUnknownSequence: calculated.postUnknownSequence,
      netCode,
    };
  } else {
    const correctPair = [fullSwitches[0], fullSwitches[1]];
    const distractors = generatePairedDistractors(
      {
        correctPair,
        inputSequence,
        targetOutput: outputSequence,
      },
      rng,
    );

    rawOptions = [
      { codes: [...correctPair], isCorrect: true },
      { codes: [...distractors[0]], isCorrect: false },
      { codes: [...distractors[1]], isCorrect: false },
    ];

    solutionDetails = {
      methodology: config.methodology,
      unknownIndex: 0,
      correctCodes: [...correctPair],
      fullSwitches: [...fullSwitches],
      stepSequences: steps,
      forwardSteps: steps,
      reverseSteps: [],
      preUnknownSequence: inputSequence,
      postUnknownSequence: outputSequence,
      netCode,
    };
  }

  // 9. Randomize position of the correct answer
  const shuffledOptions = fisherYatesShuffle(rawOptions, rng).map((opt, idx) => ({
    id: OPTION_LABELS[idx],
    label: OPTION_LABELS[idx],
    codes: opt.codes,
    isCorrect: opt.isCorrect,
  }));

  const correctOptionId = shuffledOptions.find((opt) => opt.isCorrect)?.id;

  // 10. Generate canonical puzzle signature
  const signature = buildQuestionSignature({
    level,
    inputSequence,
    outputSequence,
    visibleSwitches,
    unknownIndices: config.unknownIndices,
    netCode,
  });

  const question = {
    id: `${Date.now().toString(36)}-${Math.floor(rng() * 1e8).toString(36)}`,
    level,
    levelMeta: config,
    inputSequence,
    outputSequence,
    visibleSwitches,
    unknownIndices: [...config.unknownIndices],
    options: shuffledOptions,
    correctOptionId,
    netCode,
    signature,
    solution: solutionDetails,
  };

  // 8. Validate all three options against the target output
  const validation = validateQuestion(question);
  if (!validation.valid) {
    throw new Error(`Generated invalid question: ${validation.errors.join(' | ')}`);
  }

  return question;
}

/**
 * Generates a validated, non-repeating procedural Switch Challenge question for levels 1-5.
 * Uses a bounded retry limit so generation never enters an infinite loop.
 *
 * @param {{
 *   level: number,
 *   historyManager?: QuestionHistoryManager | null,
 *   rng?: () => number,
 *   maxRetries?: number
 * }} params
 * @returns {object}
 */
export function generateQuestion({
  level,
  historyManager = getSharedHistoryManager(),
  rng = Math.random,
  maxRetries = DEFAULT_MAX_RETRIES,
}) {
  let lastValidQuestion = null;

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    const candidate = buildCandidateQuestion(level, rng);
    lastValidQuestion = candidate;

    if (!historyManager || !historyManager.has(candidate.signature)) {
      if (historyManager) {
        historyManager.add(candidate.signature);
      }
      return candidate;
    }
  }

  // Bounded retry fallback: avoid infinite loops even if history is saturated
  if (historyManager && lastValidQuestion) {
    historyManager.add(lastValidQuestion.signature);
  }
  return lastValidQuestion;
}

/**
 * Detects whether two questions represent the exact same underlying puzzle
 * regardless of answer option ordering.
 *
 * @param {object} questionA
 * @param {object} questionB
 * @returns {boolean}
 */
export function areQuestionsEquivalent(questionA, questionB) {
  if (!questionA || !questionB) return false;
  return questionA.signature === questionB.signature;
}
