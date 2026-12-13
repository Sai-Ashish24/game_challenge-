import { describe, it, expect } from 'vitest';
import { computeInductiveAnalytics } from '../src/inductive/utils/inductiveStatistics.js';

describe('Inductive Analytics & Statistics', () => {
  it('tracks full, partial, incorrect, positional/frequency accuracy, and weakest category', () => {
    const attempts = [
      { level: 1, approach: 'positional', category: 'ROWS', isCorrect: true, isPartial: false, responseTimeMs: 2000 },
      { level: 1, approach: 'positional', category: 'ROWS', isCorrect: true, isPartial: false, responseTimeMs: 3000 },
      { level: 1, approach: 'positional', category: 'CORNERS', isCorrect: false, isPartial: true, responseTimeMs: 4000 },
      { level: 2, approach: 'frequency', category: 'FREQ', isCorrect: true, isPartial: false, responseTimeMs: 5000 },
      { level: 2, approach: 'frequency', category: 'FREQ', isCorrect: false, isPartial: false, responseTimeMs: 6000 },
    ];

    const stats = computeInductiveAnalytics(attempts);

    expect(stats.totalAttempted).toBe(5);
    expect(stats.fullyCorrectCount).toBe(3);
    expect(stats.partiallyCorrectCount).toBe(1);
    expect(stats.zeroMatchCount).toBe(1);
    expect(stats.incorrectCount).toBe(2);
    expect(stats.accuracy).toBeCloseTo(60, 4);
    expect(stats.averageResponseTimeMs).toBe(4000);
    expect(stats.medianResponseTimeMs).toBe(4000);
    expect(stats.fastestCorrectMs).toBe(2000);
    expect(stats.highestLevelReached).toBe(2);
    expect(stats.bestStreak).toBe(2);

    expect(stats.positionalAccuracy).toBeCloseTo((2 / 3) * 100, 4);
    expect(stats.frequencyAccuracy).toBeCloseTo(50, 4);
    expect(stats.weakestPositionalCategory.category).toBe('CORNERS');
  });
});
