/**
 * Computes median of a numeric array. Returns 0 for empty arrays.
 *
 * @param {readonly number[]} values
 * @returns {number}
 */
export function calculateMedian(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

/**
 * Computes comprehensive session performance analytics from an ordered list of question attempt records.
 * Each attempt has: { level: number, isCorrect: boolean, responseTimeMs: number, timestamp?: number }
 *
 * @param {ReadonlyArray<{ level: number, isCorrect: boolean, responseTimeMs: number }>} attempts
 * @param {number} [initialHighestLevel=1]
 */
export function computeSessionAnalytics(attempts, initialHighestLevel = 1) {
  const safeAttempts = Array.isArray(attempts) ? attempts : [];
  const totalAttempted = safeAttempts.length;

  let correctCount = 0;
  let incorrectCount = 0;
  let totalTimeMs = 0;
  let fastestCorrectMs = null;
  let highestLevelReached = initialHighestLevel;
  let currentStreak = 0;
  let bestStreak = 0;

  const responseTimes = [];
  const perLevel = {};
  for (let lvl = 1; lvl <= 5; lvl += 1) {
    perLevel[lvl] = {
      level: lvl,
      attempted: 0,
      correct: 0,
      incorrect: 0,
      accuracy: 0,
      totalTimeMs: 0,
      averageTimeMs: 0,
    };
  }

  for (const attempt of safeAttempts) {
    const level = attempt.level >= 1 && attempt.level <= 5 ? attempt.level : 1;
    const rt = Number.isFinite(attempt.responseTimeMs) && attempt.responseTimeMs >= 0
      ? attempt.responseTimeMs
      : 0;

    if (level > highestLevelReached) {
      highestLevelReached = level;
    }

    responseTimes.push(rt);
    totalTimeMs += rt;

    const bucket = perLevel[level];
    bucket.attempted += 1;
    bucket.totalTimeMs += rt;

    if (attempt.isCorrect) {
      correctCount += 1;
      bucket.correct += 1;
      currentStreak += 1;
      if (currentStreak > bestStreak) {
        bestStreak = currentStreak;
      }
      if (fastestCorrectMs === null || rt < fastestCorrectMs) {
        fastestCorrectMs = rt;
      }
    } else {
      incorrectCount += 1;
      bucket.incorrect += 1;
      currentStreak = 0;
    }
  }

  for (let lvl = 1; lvl <= 5; lvl += 1) {
    const bucket = perLevel[lvl];
    bucket.accuracy = bucket.attempted > 0 ? (bucket.correct / bucket.attempted) * 100 : 0;
    bucket.averageTimeMs = bucket.attempted > 0 ? bucket.totalTimeMs / bucket.attempted : 0;
  }

  const accuracy = totalAttempted > 0 ? (correctCount / totalAttempted) * 100 : 0;
  const averageResponseTimeMs = totalAttempted > 0 ? totalTimeMs / totalAttempted : 0;
  const medianResponseTimeMs = calculateMedian(responseTimes);

  // Identify weakest practiced level (lowest accuracy, tie-broken by slowest average time)
  const practicedLevels = Object.values(perLevel).filter((entry) => entry.attempted > 0);
  let weakestLevel = null;
  if (practicedLevels.length > 0) {
    const sorted = [...practicedLevels].sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      return b.averageTimeMs - a.averageTimeMs;
    });
    if (sorted[0].accuracy < 100) {
      weakestLevel = sorted[0].level;
    } else {
      // If 100% accurate everywhere, suggest the highest or slowest practiced level
      weakestLevel = sorted[0].level;
    }
  }

  return {
    totalAttempted,
    correctCount,
    incorrectCount,
    accuracy,
    averageResponseTimeMs,
    medianResponseTimeMs,
    fastestCorrectMs,
    highestLevelReached,
    currentStreak,
    bestStreak,
    perLevel,
    weakestLevel,
  };
}

/**
 * Formats milliseconds into a clean human-readable duration (e.g., "2.4s").
 *
 * @param {number | null} ms
 * @returns {string}
 */
export function formatResponseTime(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) {
    return '—';
  }
  if (ms < 1000) {
    return `${Math.round(ms)} ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Formats milliseconds remaining into MM:SS countdown string.
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatCountdown(ms) {
  const safeMs = Math.max(0, Math.ceil(ms / 1000) * 1000);
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
