import { useCallback, useMemo, useRef, useState } from 'react';
import { generateInductiveQuestion } from '../engine/questionGenerator.js';
import { evaluateInductiveAnswer } from '../engine/answerValidator.js';
import { computeInductiveAnalytics } from '../utils/inductiveStatistics.js';

/**
 * State machine for Inductive Logical Thinking Challenge (Practice & Assessment modes).
 * Handles 0/2 -> 2/2 multi-selection, rapid-click protection, expiration lock, and streak progression.
 */
export function useInductiveGame({
  mode,
  initialLevel = 1,
  progressionThreshold = 3,
}) {
  const [level, setLevel] = useState(initialLevel);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [question, setQuestion] = useState(() => generateInductiveQuestion({ level: initialLevel }));
  const [selectedIds, setSelectedIds] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [consecutiveCorrectAtLevel, setConsecutiveCorrectAtLevel] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [isComplete, setIsComplete] = useState(false);

  const questionStartMsRef = useRef(Date.now());
  const lockedQuestionIdRef = useRef(null);
  const isSessionEndedRef = useRef(false);

  const loadNewQuestion = useCallback((targetLevel, nextNumber) => {
    const nextQ = generateInductiveQuestion({ level: targetLevel });
    lockedQuestionIdRef.current = null;
    setQuestion(nextQ);
    setSelectedIds([]);
    setFeedback(null);
    if (typeof nextNumber === 'number') {
      setQuestionNumber(nextNumber);
    }
    questionStartMsRef.current = Date.now();
    return nextQ;
  }, []);

  const selectLevel = useCallback(
    (newLevel) => {
      if (mode !== 'practice' || isSessionEndedRef.current) return;
      const clamped = Math.min(2, Math.max(1, Number(newLevel) || 1));
      setLevel(clamped);
      setConsecutiveCorrectAtLevel(0);
      loadNewQuestion(clamped, questionNumber + 1);
    },
    [mode, loadNewQuestion, questionNumber],
  );

  const toggleCandidate = useCallback(
    (candidateId, { isExpired = false } = {}) => {
      if (isExpired || isSessionEndedRef.current || isComplete) return;
      if (!question || lockedQuestionIdRef.current === question.id) return;
      if (mode === 'practice' && feedback) return;

      setSelectedIds((prev) => {
        if (prev.includes(candidateId)) {
          return prev.filter((id) => id !== candidateId);
        }
        if (prev.length >= 2) {
          return prev;
        }
        return [...prev, candidateId];
      });
    },
    [isComplete, question, mode, feedback],
  );

  const submitSelection = useCallback(
    ({ isExpired = false } = {}) => {
      if (isExpired || isSessionEndedRef.current || isComplete) return null;
      if (!question || lockedQuestionIdRef.current === question.id) return null;
      if (selectedIds.length !== 2) return null;

      // Synchronous duplicate-submission lock
      lockedQuestionIdRef.current = question.id;

      const responseTimeMs = Math.max(1, Date.now() - questionStartMsRef.current);
      const evaluation = evaluateInductiveAnswer(question, selectedIds);

      const attemptRecord = {
        questionId: question.id,
        level: question.level,
        approach: question.approach,
        category: question.category,
        ruleId: question.ruleId ?? question.frequencyId,
        selectedIds: evaluation.selectedIds,
        correctIds: evaluation.correctIds,
        matchedCount: evaluation.matchedCount,
        isCorrect: evaluation.isCorrect,
        isPartial: evaluation.isPartial,
        responseTimeMs,
        timestamp: Date.now(),
      };

      setAttempts((prev) => [...prev, attemptRecord]);

      if (mode === 'practice') {
        setFeedback({
          ...evaluation,
          responseTimeMs,
          timedOut: false,
        });
        return attemptRecord;
      }

      // Assessment mode: immediate progression & next question
      let nextLevel = level;
      let nextStreak = 0;

      if (evaluation.isCorrect) {
        const updatedStreak = consecutiveCorrectAtLevel + 1;
        if (level < 2 && updatedStreak >= progressionThreshold) {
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
      selectedIds,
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

  const markTimeExpiredOnPracticeQuestion = useCallback(() => {
    if (mode !== 'practice' || !question) return;
    if (lockedQuestionIdRef.current === question.id) return;
    lockedQuestionIdRef.current = question.id;
    setFeedback({
      selectedIds: [...selectedIds],
      correctIds: [...question.correctIds],
      matchedCount: 0,
      isCorrect: false,
      isPartial: false,
      timedOut: true,
      responseTimeMs: Math.max(1, Date.now() - questionStartMsRef.current),
    });
  }, [mode, question, selectedIds]);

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
    () => computeInductiveAnalytics(attempts, level),
    [attempts, level],
  );

  return {
    level,
    questionNumber,
    question,
    selectedIds,
    attempts,
    consecutiveCorrectAtLevel,
    feedback,
    isComplete,
    analytics,
    selectLevel,
    toggleCandidate,
    submitSelection,
    nextQuestion,
    markTimeExpiredOnPracticeQuestion,
    endSession,
    restart,
  };
}
