import { calculateMedian } from '../../utils/statistics.js';
import { RULE_CATEGORIES } from '../engine/positionRules.js';

/**
 * Computes comprehensive Inductive Logical Thinking Challenge analytics
 * across the two-level (Easy / Hard) system and positional categories (Rows, Columns, Corners, Diagonals).
 */
export function computeInductiveAnalytics(attempts, initialHighestLevel = 1) {
  const safeAttempts = Array.isArray(attempts) ? attempts : [];
  const totalAttempted = safeAttempts.length;

  let fullyCorrectCount = 0;
  let partiallyCorrectCount = 0;
  let zeroMatchCount = 0;
  let totalTimeMs = 0;
  let fastestCorrectMs = null;
  let highestLevelReached = initialHighestLevel;
  let currentStreak = 0;
  let bestStreak = 0;

  const responseTimes = [];

  const perLevel = {};
  for (let lvl = 1; lvl <= 2; lvl += 1) {
    perLevel[lvl] = {
      level: lvl,
      attempted: 0,
      fullyCorrect: 0,
      partiallyCorrect: 0,
      accuracy: 0,
      totalTimeMs: 0,
      averageTimeMs: 0,
    };
  }

  const perCategory = {};
  for (const [catKey, catName] of Object.entries(RULE_CATEGORIES)) {
    perCategory[catKey] = {
      category: catKey,
      name: catName,
      attempted: 0,
      fullyCorrect: 0,
      partiallyCorrect: 0,
      accuracy: 0,
    };
  }
  perCategory.FREQ = {
    category: 'FREQ',
    name: 'Frequency of Shapes',
    attempted: 0,
    fullyCorrect: 0,
    partiallyCorrect: 0,
    accuracy: 0,
  };

  let positionalAttempted = 0;
  let positionalCorrect = 0;
  let frequencyAttempted = 0;
  let frequencyCorrect = 0;

  for (const attempt of safeAttempts) {
    const level = attempt.level === 2 ? 2 : 1;
    const rt = Number.isFinite(attempt.responseTimeMs) && attempt.responseTimeMs >= 0
      ? attempt.responseTimeMs
      : 0;

    if (level > highestLevelReached) {
      highestLevelReached = level;
    }

    responseTimes.push(rt);
    totalTimeMs += rt;

    const lvlBucket = perLevel[level];
    lvlBucket.attempted += 1;
    lvlBucket.totalTimeMs += rt;

    const catKey = attempt.approach === 'frequency' ? 'FREQ' : attempt.category;
    const catBucket = perCategory[catKey];
    if (catBucket) {
      catBucket.attempted += 1;
    }

    if (attempt.approach === 'frequency') {
      frequencyAttempted += 1;
    } else {
      positionalAttempted += 1;
    }

    if (attempt.isCorrect) {
      fullyCorrectCount += 1;
      lvlBucket.fullyCorrect += 1;
      if (catBucket) catBucket.fullyCorrect += 1;
      if (attempt.approach === 'frequency') frequencyCorrect += 1;
      else positionalCorrect += 1;

      currentStreak += 1;
      if (currentStreak > bestStreak) {
        bestStreak = currentStreak;
      }
      if (fastestCorrectMs === null || rt < fastestCorrectMs) {
        fastestCorrectMs = rt;
      }
    } else {
      if (attempt.isPartial) {
        partiallyCorrectCount += 1;
        lvlBucket.partiallyCorrect += 1;
        if (catBucket) catBucket.partiallyCorrect += 1;
      } else {
        zeroMatchCount += 1;
      }
      currentStreak = 0;
    }
  }

  for (let lvl = 1; lvl <= 2; lvl += 1) {
    const b = perLevel[lvl];
    b.accuracy = b.attempted > 0 ? (b.fullyCorrect / b.attempted) * 100 : 0;
    b.averageTimeMs = b.attempted > 0 ? b.totalTimeMs / b.attempted : 0;
  }

  for (const key of Object.keys(perCategory)) {
    const b = perCategory[key];
    b.accuracy = b.attempted > 0 ? (b.fullyCorrect / b.attempted) * 100 : 0;
  }

  const practicedPositionalCats = Object.values(perCategory).filter(
    (entry) => entry.category !== 'FREQ' && entry.attempted > 0,
  );
  let weakestPositionalCategory = null;
  if (practicedPositionalCats.length > 0) {
    const sortedCats = [...practicedPositionalCats].sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      return b.attempted - a.attempted;
    });
    weakestPositionalCategory = sortedCats[0];
  }

  const practicedLevels = Object.values(perLevel).filter((entry) => entry.attempted > 0);
  let weakestLevel = null;
  if (practicedLevels.length > 0) {
    const sortedLevels = [...practicedLevels].sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      return b.averageTimeMs - a.averageTimeMs;
    });
    weakestLevel = sortedLevels[0].level;
  }

  const incorrectCount = partiallyCorrectCount + zeroMatchCount;

  return {
    totalAttempted,
    fullyCorrectCount,
    partiallyCorrectCount,
    zeroMatchCount,
    incorrectCount,
    accuracy: totalAttempted > 0 ? (fullyCorrectCount / totalAttempted) * 100 : 0,
    averageResponseTimeMs: totalAttempted > 0 ? totalTimeMs / totalAttempted : 0,
    medianResponseTimeMs: calculateMedian(responseTimes),
    fastestCorrectMs,
    highestLevelReached,
    currentStreak,
    bestStreak,
    perLevel,
    perCategory,
    positionalAccuracy:
      positionalAttempted > 0 ? (positionalCorrect / positionalAttempted) * 100 : null,
    positionalAttempted,
    frequencyAccuracy:
      frequencyAttempted > 0 ? (frequencyCorrect / frequencyAttempted) * 100 : null,
    frequencyAttempted,
    weakestPositionalCategory,
    weakestLevel,
  };
}
