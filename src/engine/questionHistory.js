const DEFAULT_STORAGE_KEY = 'switch_challenge_question_history_v1';
const DEFAULT_MAX_HISTORY = 500;

/**
 * Builds a canonical puzzle signature independent of answer option shuffling.
 *
 * @param {{
 *   level: number,
 *   inputSequence: ReadonlyArray<{ type: string }>,
 *   outputSequence: ReadonlyArray<{ type: string }>,
 *   visibleSwitches: ReadonlyArray<string | null>,
 *   unknownIndices: readonly number[],
 *   netCode: string
 * }} params
 * @returns {string}
 */
export function buildQuestionSignature({
  level,
  inputSequence,
  outputSequence,
  visibleSwitches,
  unknownIndices,
  netCode,
}) {
  const normInput = inputSequence.map((s) => s.type).join(',');
  const normOutput = outputSequence.map((s) => s.type).join(',');
  const switchCount = visibleSwitches.length;
  const visibleRepr = visibleSwitches.map((c) => (c === null ? '?' : c)).join('|');
  const missingRepr = unknownIndices.join(',');

  return `L${level}|N${switchCount}|IN:${normInput}|OUT:${normOutput}|SW:${visibleRepr}|UNK:${missingRepr}|NET:${netCode}`;
}

function getSafeStorage(customStorage) {
  if (customStorage !== undefined) {
    return customStorage;
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Bounded Set + Local Storage question history to avoid recent repetitions across sessions.
 * Safely ignores corrupted or invalid storage payloads.
 */
export class QuestionHistoryManager {
  /**
   * @param {{ storageKey?: string, maxSize?: number, storage?: Storage | null }} [options]
   */
  constructor(options = {}) {
    this.storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
    this.maxSize = Number.isInteger(options.maxSize) && options.maxSize > 0
      ? options.maxSize
      : DEFAULT_MAX_HISTORY;
    this.storage = getSafeStorage(options.storage);
    this.queue = [];
    this.seen = new Set();
    this.loadFromStorage();
  }

  loadFromStorage() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;

      const validEntries = parsed
        .filter((item) => typeof item === 'string' && item.length > 0)
        .slice(-this.maxSize);

      this.queue = validEntries;
      this.seen = new Set(validEntries);
    } catch {
      // Safely recover from corrupted Local Storage JSON
      this.queue = [];
      this.seen = new Set();
    }
  }

  saveToStorage() {
    if (!this.storage) return;
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(this.queue));
    } catch {
      // Ignore quota exceeded or restricted storage environments
    }
  }

  /**
   * @param {string} signature
   * @returns {boolean}
   */
  has(signature) {
    return this.seen.has(signature);
  }

  /**
   * @param {string} signature
   */
  add(signature) {
    if (typeof signature !== 'string' || !signature) return;
    if (this.seen.has(signature)) {
      // Move to most-recent position
      this.queue = this.queue.filter((item) => item !== signature);
    }
    this.queue.push(signature);
    this.seen.add(signature);

    while (this.queue.length > this.maxSize) {
      const oldest = this.queue.shift();
      if (oldest !== undefined) {
        this.seen.delete(oldest);
      }
    }
    this.saveToStorage();
  }

  clear() {
    this.queue = [];
    this.seen.clear();
    if (this.storage) {
      try {
        this.storage.removeItem(this.storageKey);
      } catch {
        // Ignore storage errors
      }
    }
  }

  get size() {
    return this.seen.size;
  }
}
