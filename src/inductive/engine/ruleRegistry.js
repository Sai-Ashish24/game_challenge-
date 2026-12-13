import { POSITION_RULES, RULE_CATEGORIES, getPositionRuleById } from './positionRules.js';
import {
  ENABLED_FREQUENCY_PATTERNS,
  FREQUENCY_PATTERNS,
  matchesFrequencyPattern,
} from './frequencyRules.js';

/**
 * Strictly two Inductive Challenge difficulty levels:
 * 1 = Easy (Approach 1: Positional Similarity)
 * 2 = Hard (Approach 2: Frequency of Geometric Shapes)
 */
export const INDUCTIVE_LEVEL_CONFIGS = Object.freeze({
  1: Object.freeze({
    level: 1,
    name: 'Easy',
    title: 'Positional Similarity',
    description: 'All elements in a row, column, corners, or diagonal are identical.',
    approach: 'positional',
    allowedRuleIds: POSITION_RULES.map((r) => r.id),
    allowFrequency: false,
  }),
  2: Object.freeze({
    level: 2,
    name: 'Hard',
    title: 'Frequency of Geometric Shapes',
    description: 'Match sorted symbol frequency distributions independent of shape or placement.',
    approach: 'frequency',
    allowedRuleIds: [],
    allowFrequency: true,
  }),
});

export {
  POSITION_RULES,
  RULE_CATEGORIES,
  getPositionRuleById,
  FREQUENCY_PATTERNS,
  ENABLED_FREQUENCY_PATTERNS,
  matchesFrequencyPattern,
};
