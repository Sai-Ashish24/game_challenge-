export const INDUCTIVE_SESSIONS_KEY = 'inductive_challenge_sessions_v1';
export const INDUCTIVE_BESTS_KEY = 'inductive_challenge_personal_bests_v1';
const MAX_STORED_SESSIONS = 50;

export const DEFAULT_INDUCTIVE_BESTS = Object.freeze({
  totalSessions: 0,
  totalQuestionsAttempted: 0,
  totalFullyCorrect: 0,
  bestAccuracy: 0,
  bestStreak: 0,
  fastestCorrectMs: null,
  highestLevelReached: 1,
});

function isValidInductiveSession(item) {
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

function isValidInductiveBests(obj) {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    typeof obj.totalSessions === 'number' &&
    typeof obj.totalQuestionsAttempted === 'number' &&
    typeof obj.bestAccuracy === 'number' &&
    typeof obj.bestStreak === 'number'
  );
}

export function readInductiveSessions() {
  try {
    const raw = window.localStorage.getItem(INDUCTIVE_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidInductiveSession).slice(0, MAX_STORED_SESSIONS);
  } catch {
    return [];
  }
}

export function readInductivePersonalBests() {
  try {
    const raw = window.localStorage.getItem(INDUCTIVE_BESTS_KEY);
    if (!raw) return { ...DEFAULT_INDUCTIVE_BESTS };
    const parsed = JSON.parse(raw);
    if (!isValidInductiveBests(parsed)) return { ...DEFAULT_INDUCTIVE_BESTS };
    return { ...DEFAULT_INDUCTIVE_BESTS, ...parsed };
  } catch {
    return { ...DEFAULT_INDUCTIVE_BESTS };
  }
}

export function saveInductiveSession(sessionRecord) {
  if (!isValidInductiveSession(sessionRecord)) return null;

  const existing = readInductiveSessions().filter((s) => s.id !== sessionRecord.id);
  const updatedSessions = [sessionRecord, ...existing].slice(0, MAX_STORED_SESSIONS);

  const currentBests = readInductivePersonalBests();
  const { analytics } = sessionRecord;

  const updatedBests = {
    totalSessions: currentBests.totalSessions + 1,
    totalQuestionsAttempted: currentBests.totalQuestionsAttempted + analytics.totalAttempted,
    totalFullyCorrect: currentBests.totalFullyCorrect + analytics.fullyCorrectCount,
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
  };

  try {
    window.localStorage.setItem(INDUCTIVE_SESSIONS_KEY, JSON.stringify(updatedSessions));
    window.localStorage.setItem(INDUCTIVE_BESTS_KEY, JSON.stringify(updatedBests));
  } catch {
    // Ignore restricted/quota storage failures safely
  }

  return { sessions: updatedSessions, personalBests: updatedBests };
}

export function clearInductiveAnalytics() {
  try {
    window.localStorage.removeItem(INDUCTIVE_SESSIONS_KEY);
    window.localStorage.removeItem(INDUCTIVE_BESTS_KEY);
  } catch {
    // Ignore errors
  }
}
