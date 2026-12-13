import { describe, it, expect } from 'vitest';
import { calculateMedian, computeSessionAnalytics, formatCountdown, formatResponseTime } from '../src/utils/statistics.js';

describe('Performance Analytics & Formatting', () => {
  it('computes accurate metrics across levels, streaks, and response times', () => {
    const attempts = [
      { level: 1, isCorrect: true, responseTimeMs: 3000 },
      { level: 1, isCorrect: true, responseTimeMs: 1500 },
      { level: 1, isCorrect: false, responseTimeMs: 5000 },
      { level: 2, isCorrect: true, responseTimeMs: 2500 },
      { level: 2, isCorrect: true, responseTimeMs: 4000 },
      { level: 3, isCorrect: true, responseTimeMs: 6000 },
    ];

    const analytics = computeSessionAnalytics(attempts);

    expect(analytics.totalAttempted).toBe(6);
    expect(analytics.correctCount).toBe(5);
    expect(analytics.incorrectCount).toBe(1);
    expect(analytics.accuracy).toBeCloseTo((5 / 6) * 100, 4);
    expect(analytics.averageResponseTimeMs).toBeCloseTo(22000 / 6, 4);
    // Sorted times: 1500, 2500, 3000, 4000, 5000, 6000 -> median = 3500
    expect(analytics.medianResponseTimeMs).toBe(3500);
    expect(analytics.fastestCorrectMs).toBe(1500);
    expect(analytics.highestLevelReached).toBe(3);
    expect(analytics.currentStreak).toBe(3);
    expect(analytics.bestStreak).toBe(3);

    expect(analytics.perLevel[1].attempted).toBe(3);
    expect(analytics.perLevel[1].correct).toBe(2);
    expect(analytics.perLevel[1].accuracy).toBeCloseTo(66.6667, 2);
    expect(analytics.perLevel[2].attempted).toBe(2);
    expect(analytics.perLevel[2].accuracy).toBe(100);
    expect(analytics.weakestLevel).toBe(1);
  });

  it('handles empty attempts safely', () => {
    const analytics = computeSessionAnalytics([]);
    expect(analytics.totalAttempted).toBe(0);
    expect(analytics.accuracy).toBe(0);
    expect(analytics.fastestCorrectMs).toBeNull();
    expect(analytics.medianResponseTimeMs).toBe(0);
    expect(calculateMedian([])).toBe(0);
  });

  it('formats countdown and response times cleanly', () => {
    expect(formatCountdown(9 * 60 * 1000)).toBe('09:00');
    expect(formatCountdown(65000)).toBe('01:05');
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatResponseTime(null)).toBe('—');
    expect(formatResponseTime(850)).toBe('850 ms');
    expect(formatResponseTime(2450)).toBe('2.45s');
  });
});
