import { isValidPermutationCode } from './permutations.js';
import { applySwitchChain, composeSwitchChain, sequencesEqual } from './transformations.js';

export const LEVEL_STRUCTURES = Object.freeze({
  1: Object.freeze({ switchCount: 1, unknownIndices: [0], isPaired: false }),
  2: Object.freeze({ switchCount: 2, unknownIndices: [0], isPaired: false }),
  3: Object.freeze({ switchCount: 3, unknownIndices: [2], isPaired: false }),
  4: Object.freeze({ switchCount: 3, unknownIndices: [0], isPaired: false }),
  5: Object.freeze({ switchCount: 2, unknownIndices: [0, 1], isPaired: true }),
});

/**
 * Serializes an option's switch codes into a canonical key for uniqueness checks.
 *
 * @param {{ codes?: string[], code?: string }} option
 * @returns {string}
 */
export function getOptionCodeKey(option) {
  if (!option || typeof option !== 'object') {
    return '';
  }
  const codes = Array.isArray(option.codes) ? option.codes : option.code ? [option.code] : [];
  return codes.join('|');
}

/**
 * Evaluates an answer option against a question by substituting its code(s)
 * into the unknown switch positions and executing the full switch chain.
 *
 * @param {object} question
 * @param {{ codes: string[] }} option
 * @returns {{ isCorrect: boolean, producedOutput: unknown[], netCode: string, resolvedSwitches: string[] }}
 */
export function validateOptionAgainstQuestion(question, option) {
  const structure = LEVEL_STRUCTURES[question.level];
  if (!structure) {
    throw new Error(`Unsupported level: ${question.level}`);
  }

  const optionCodes = Array.isArray(option.codes) ? option.codes : [option.code];
  if (optionCodes.length !== structure.unknownIndices.length) {
    throw new Error(
      `Option code count (${optionCodes.length}) does not match unknown switch count (${structure.unknownIndices.length}).`,
    );
  }

  for (const code of optionCodes) {
    if (!isValidPermutationCode(code)) {
      throw new Error(`Invalid option switch code: ${String(code)}`);
    }
  }

  const resolvedSwitches = [...question.visibleSwitches];
  structure.unknownIndices.forEach((switchIndex, idx) => {
    resolvedSwitches[switchIndex] = optionCodes[idx];
  });

  const { finalSequence } = applySwitchChain(question.inputSequence, resolvedSwitches);
  const netCode = composeSwitchChain(resolvedSwitches);

  return {
    isCorrect: sequencesEqual(finalSequence, question.outputSequence),
    producedOutput: finalSequence,
    netCode,
    resolvedSwitches,
  };
}

/**
 * Thoroughly validates a generated question for structural integrity,
 * distinct symbols, distinct options, and exact single-correct-answer semantics.
 *
 * @param {object} question
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateQuestion(question) {
  const errors = [];

  if (!question || typeof question !== 'object') {
    return { valid: false, errors: ['Question must be an object.'] };
  }

  const structure = LEVEL_STRUCTURES[question.level];
  if (!structure) {
    errors.push(`Invalid difficulty level: ${String(question.level)}`);
    return { valid: false, errors };
  }

  // Validate 4 distinct input & output symbols
  if (!Array.isArray(question.inputSequence) || question.inputSequence.length !== 4) {
    errors.push('inputSequence must have exactly 4 symbols.');
  } else {
    const inputTypes = new Set(question.inputSequence.map((s) => s?.type));
    const inputIds = new Set(question.inputSequence.map((s) => s?.id));
    if (inputTypes.size !== 4 || inputIds.size !== 4) {
      errors.push('inputSequence must contain 4 distinct symbols.');
    }
  }

  if (!Array.isArray(question.outputSequence) || question.outputSequence.length !== 4) {
    errors.push('outputSequence must have exactly 4 symbols.');
  } else if (Array.isArray(question.inputSequence) && question.inputSequence.length === 4) {
    const inputIds = new Set(question.inputSequence.map((s) => s?.id));
    const outputIds = new Set(question.outputSequence.map((s) => s?.id));
    if (outputIds.size !== 4 || ![...outputIds].every((id) => inputIds.has(id))) {
      errors.push('outputSequence must be a permutation of inputSequence symbols.');
    }
  }

  // Validate visible switches and unknown positions
  if (!Array.isArray(question.visibleSwitches) || question.visibleSwitches.length !== structure.switchCount) {
    errors.push(`Level ${question.level} must have ${structure.switchCount} switches.`);
  } else {
    question.visibleSwitches.forEach((val, idx) => {
      const shouldBeUnknown = structure.unknownIndices.includes(idx);
      if (shouldBeUnknown && val !== null) {
        errors.push(`Switch ${idx} must be hidden (null) for level ${question.level}.`);
      }
      if (!shouldBeUnknown && !isValidPermutationCode(val)) {
        errors.push(`Visible switch ${idx} has invalid code: ${String(val)}.`);
      }
    });
  }

  // Validate 3 distinct options and exact 1-correct-answer guarantee
  if (!Array.isArray(question.options) || question.options.length !== 3) {
    errors.push('Question must have exactly 3 answer options.');
    return { valid: false, errors };
  }

  const optionKeys = new Set();
  let correctCount = 0;

  for (const option of question.options) {
    const key = getOptionCodeKey(option);
    if (!key) {
      errors.push('Option is missing switch code(s).');
      continue;
    }
    if (optionKeys.has(key)) {
      errors.push(`Duplicate option code found: ${key}`);
    }
    optionKeys.add(key);

    try {
      const evaluation = validateOptionAgainstQuestion(question, option);
      if (evaluation.isCorrect) {
        correctCount += 1;
      }
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (correctCount !== 1) {
    errors.push(`Expected exactly 1 correct option, but found ${correctCount}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
