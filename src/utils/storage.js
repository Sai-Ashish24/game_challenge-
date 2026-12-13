export const SESSIONS_STORAGE_KEY = 'switch_challenge_sessions_v1';
export const PERSONAL_BESTS_STORAGE_KEY = 'switch_challenge_personal_bests_v1';
const MAX_STORED_SESSIONS = 50;

export const DEFAULT_PERSONAL_BESTS = Object.freeze({
  totalSessions: 0,
  totalQuestionsAttempted: 0,
  totalCorrectAnswers: 0,
  bestAccuracy: 0,
  bestStreak: 0,
  fastestCorrectMs: null,
  highestLevelReached: 1,
  bestAssessmentCorrect: 0,
});

export function isValidSessionRecord(item) {
  return (
    item !== null &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    (item.mode === 'practice' || item.mode === 'assessment') &&
    typeof item.timestamp === 'number' &&
    item.analytics !== null &&
    typeof item.analytics === 'object' &&
    typeof item.analytics.totalAttempted === 'number'
  );
}

export function isValidPersonalBests(obj) {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    typeof obj.totalSessions === 'number' &&
    typeof obj.totalQuestionsAttempted === 'number' &&
    typeof obj.bestAccuracy === 'number' &&
    typeof obj.bestStreak === 'number'
  );
}

export function readStoredSessions() {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSessionRecord).slice(0, MAX_STORED_SESSIONS);
  } catch {
    return [];
  }
}

export function readPersonalBests() {
  try {
    const raw = window.localStorage.getItem(PERSONAL_BESTS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PERSONAL_BESTS };
    const parsed = JSON.parse(raw);
    if (!isValidPersonalBests(parsed)) return { ...DEFAULT_PERSONAL_BESTS };
    return {
      ...DEFAULT_PERSONAL_BESTS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_PERSONAL_BESTS };
  }
}

/**
 * Persists a completed session record and updates personal best metrics in Local Storage.
 *
 * @param {object} sessionRecord
 */
export function saveCompletedSession(sessionRecord) {
  if (!isValidSessionRecord(sessionRecord)) return null;

  const existing = readStoredSessions().filter((s) => s.id !== sessionRecord.id);
  const updatedSessions = [sessionRecord, ...existing].slice(0, MAX_STORED_SESSIONS);

  const currentBests = readPersonalBests();
  const { analytics } = sessionRecord;

  const updatedBests = {
    totalSessions: currentBests.totalSessions + 1,
    totalQuestionsAttempted: currentBests.totalQuestionsAttempted + analytics.totalAttempted,
    totalCorrectAnswers: currentBests.totalCorrectAnswers + analytics.correctCount,
    bestAccuracy:
      analytics.totalAttempted > 0
        ? Math.max(currentBests.bestAccuracy, analytics.accuracy)
        : currentBests.bestAccuracy,
    bestStreak: Math.max(currentBests.bestStreak, analytics.bestStreak),
    fastestCorrectMs:
      analytics.fastestCorrectMs !== null &&
      (currentBests.fastestCorrectMs === null ||
        analytics.fastestCorrectMs < currentBests.fastestCorrectMs)
        ? analytics.fastestCorrectMs
        : currentBests.fastestCorrectMs,
    highestLevelReached: Math.max(
      currentBests.highestLevelReached,
      analytics.highestLevelReached,
    ),
    bestAssessmentCorrect:
      sessionRecord.mode === 'assessment'
        ? Math.max(currentBests.bestAssessmentCorrect, analytics.correctCount)
        : currentBests.bestAssessmentCorrect,
  };

  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updatedSessions));
    window.localStorage.setItem(PERSONAL_BESTS_STORAGE_KEY, JSON.stringify(updatedBests));
  } catch {
    // Ignore storage quota / restricted mode errors gracefully
  }

  return { sessions: updatedSessions, personalBests: updatedBests };
}

export function clearStoredAnalytics() {
  try {
    window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
    window.localStorage.removeItem(PERSONAL_BESTS_STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}
