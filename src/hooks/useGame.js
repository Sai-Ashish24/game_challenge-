import { useCallback, useMemo, useRef, useState } from 'react';
import { generateQuestion } from '../engine/questionGenerator.js';
import { computeSessionAnalytics } from '../utils/statistics.js';

/**
 * Shared game state machine for Practice and Assessment modes.
 * Enforces synchronous double-click / expired-submission locking and accurate response timing.
 */
export function useGame({
  mode,
  initialLevel = 1,
  progressionThreshold = 3,
}) {
  const [level, setLevel] = useState(initialLevel);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [question, setQuestion] = useState(() => generateQuestion({ level: initialLevel }));
  const [attempts, setAttempts] = useState([]);
  const [consecutiveCorrectAtLevel, setConsecutiveCorrectAtLevel] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [isComplete, setIsComplete] = useState(false);

  const questionStartMsRef = useRef(Date.now());
  const lockedQuestionIdRef = useRef(null);
  const isSessionEndedRef = useRef(false);

  const resetQuestionTimer = useCallback(() => {
    questionStartMsRef.current = Date.now();
  }, []);

  const loadNewQuestion = useCallback(
    (targetLevel, nextNumber) => {
      const nextQ = generateQuestion({ level: targetLevel });
      lockedQuestionIdRef.current = null;
      setQuestion(nextQ);
      setFeedback(null);
      if (typeof nextNumber === 'number') {
        setQuestionNumber(nextNumber);
      }
      questionStartMsRef.current = Date.now();
      return nextQ;
    },
    [],
  );

  const selectLevel = useCallback(
    (newLevel) => {
      if (mode !== 'practice' || isSessionEndedRef.current) return;
      const clamped = Math.min(5, Math.max(1, Number(newLevel) || 1));
      setLevel(clamped);
      setConsecutiveCorrectAtLevel(0);
      loadNewQuestion(clamped, questionNumber + 1);
    },
    [mode, loadNewQuestion, questionNumber],
  );

  /**
   * Submits an answer option ('A', 'B', or 'C').
   * Returns null if ignored (rapid duplicate click, already answered, or session expired).
   */
  const submitAnswer = useCallback(
    (optionId, { isExpired = false } = {}) => {
      if (isExpired || isSessionEndedRef.current || isComplete) {
        return null;
      }
      if (!question || lockedQuestionIdRef.current === question.id) {
        return null;
      }

      const selectedOption = question.options.find((opt) => opt.id === optionId);
      if (!selectedOption) {
        return null;
      }

      // Lock immediately to prevent rapid multi-click duplicate submissions
      lockedQuestionIdRef.current = question.id;

      const responseTimeMs = Math.max(1, Date.now() - questionStartMsRef.current);
      const isCorrect = selectedOption.isCorrect;

      const attemptRecord = {
        questionId: question.id,
        level: question.level,
        selectedOptionId: optionId,
        correctOptionId: question.correctOptionId,
        isCorrect,
        responseTimeMs,
        timestamp: Date.now(),
      };

      setAttempts((prev) => [...prev, attemptRecord]);

      if (mode === 'practice') {
        setFeedback({
          selectedOptionId: optionId,
          correctOptionId: question.correctOptionId,
          isCorrect,
          responseTimeMs,
        });
        return attemptRecord;
      }

      // Assessment mode: immediate progression & zero artificial delay to next question
      let nextLevel = level;
      let nextStreak = 0;

      if (isCorrect) {
        const updatedStreak = consecutiveCorrectAtLevel + 1;
        if (level < 5 && updatedStreak >= progressionThreshold) {
          nextLevel = level + 1;
          nextStreak = 0;
        } else {
          nextStreak = updatedStreak;
        }
      } else {
        nextStreak = 0;
      }

      setLevel(nextLevel);
      setConsecutiveCorrectAtLevel(nextStreak);
      loadNewQuestion(nextLevel, questionNumber + 1);
      return attemptRecord;
    },
    [
      isComplete,
      question,
      mode,
      level,
      consecutiveCorrectAtLevel,
      progressionThreshold,
      loadNewQuestion,
      questionNumber,
    ],
  );

  const nextQuestion = useCallback(() => {
    if (isSessionEndedRef.current || isComplete) return;
    loadNewQuestion(level, questionNumber + 1);
  }, [isComplete, level, loadNewQuestion, questionNumber]);

  const retryQuestion = useCallback(() => {
    if (mode !== 'practice' || isSessionEndedRef.current || isComplete) return;
    lockedQuestionIdRef.current = null;
    setFeedback(null);
    questionStartMsRef.current = Date.now();
  }, [mode, isComplete]);

  const markTimeExpiredOnPracticeQuestion = useCallback(() => {
    if (mode !== 'practice' || !question) return;
    if (lockedQuestionIdRef.current === question.id) return;
    lockedQuestionIdRef.current = question.id;
    setFeedback({
      selectedOptionId: null,
      correctOptionId: question.correctOptionId,
      isCorrect: false,
      timedOut: true,
      responseTimeMs: Math.max(1, Date.now() - questionStartMsRef.current),
    });
  }, [mode, question]);

  const endSession = useCallback(() => {
    isSessionEndedRef.current = true;
    setIsComplete(true);
  }, []);

  const restart = useCallback(
    (startLevel = initialLevel) => {
      isSessionEndedRef.current = false;
      setIsComplete(false);
      setAttempts([]);
      setConsecutiveCorrectAtLevel(0);
      setLevel(startLevel);
      loadNewQuestion(startLevel, 1);
    },
    [initialLevel, loadNewQuestion],
  );

  const analytics = useMemo(
    () => computeSessionAnalytics(attempts, level),
    [attempts, level],
  );

  return {
    level,
    questionNumber,
    question,
    attempts,
    consecutiveCorrectAtLevel,
    feedback,
    isComplete,
    analytics,
    selectLevel,
    submitAnswer,
    nextQuestion,
    retryQuestion,
    markTimeExpiredOnPracticeQuestion,
    endSession,
    restart,
    resetQuestionTimer,
  };
}
