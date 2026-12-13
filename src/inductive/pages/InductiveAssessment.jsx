import React, { useCallback, useEffect, useRef } from 'react';
import { GameHeader } from '../../components/GameHeader.jsx';
import { useTimer } from '../../hooks/useTimer.js';
import { INDUCTIVE_LEVEL_CONFIGS } from '../engine/ruleRegistry.js';
import { useInductiveGame } from '../hooks/useInductiveGame.js';
import { InductiveGameBoard } from '../components/InductiveGameBoard.jsx';

export function InductiveAssessment({
  durationMinutes = 9,
  progressionThreshold = 3,
  resolvedScheme = 'light',
  onToggleTheme,
  onFinishAssessment,
}) {
  const game = useInductiveGame({
    mode: 'assessment',
    initialLevel: 1,
    progressionThreshold,
  });

  const finishedRef = useRef(false);
  const latestAnalyticsRef = useRef(game.analytics);
  const latestAttemptsRef = useRef(game.attempts);

  useEffect(() => {
    latestAnalyticsRef.current = game.analytics;
    latestAttemptsRef.current = game.attempts;
  }, [game.analytics, game.attempts]);

  const completeAssessment = useCallback(
    (endedByTimeout) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      game.endSession();
      onFinishAssessment({
        mode: 'assessment',
        analytics: latestAnalyticsRef.current,
        attempts: latestAttemptsRef.current,
        endedByTimeout,
        durationMinutes,
        progressionThreshold,
      });
    },
    [game, onFinishAssessment, durationMinutes, progressionThreshold],
  );

  const handleExpire = useCallback(() => {
    completeAssessment(true);
  }, [completeAssessment]);

  const timer = useTimer({ onExpire: handleExpire });

  useEffect(() => {
    timer.start(durationMinutes * 60 * 1000);
    return () => {
      timer.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMinutes]);

  const handleToggleCandidate = useCallback(
    (candidateId) => {
      if (finishedRef.current || timer.hasWallClockExpired() || timer.isExpired) return;
      game.toggleCandidate(candidateId, { isExpired: false });
    },
    [game, timer],
  );

  const handleSubmit = useCallback(() => {
    if (finishedRef.current || timer.hasWallClockExpired() || timer.isExpired) return;
    game.submitSelection({ isExpired: false });
  }, [game, timer]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

      const key = event.key.toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(key)) {
        event.preventDefault();
        handleToggleCandidate(key);
      } else if (event.key === 'Enter' && game.selectedIds.length === 2 && tag !== 'button') {
        event.preventDefault();
        handleSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [game.selectedIds.length, handleToggleCandidate, handleSubmit]);

  const handleManualFinish = () => {
    timer.stop();
    completeAssessment(false);
  };

  return (
    <div className="game-page">
      <GameHeader
        mode="assessment"
        level={game.level}
        questionNumber={game.questionNumber}
        timerRemainingMs={timer.remainingMs}
        timerActive
        consecutiveCorrectAtLevel={game.consecutiveCorrectAtLevel}
        progressionThreshold={progressionThreshold}
        resolvedScheme={resolvedScheme}
        levelConfigMap={INDUCTIVE_LEVEL_CONFIGS}
        onToggleTheme={onToggleTheme}
        onEndSession={handleManualFinish}
      />

      <main className="game-main">
        <h1 className="visually-hidden">
          Inductive Logical Thinking Timed Assessment — Level {game.level}
        </h1>
        <InductiveGameBoard
          mode="assessment"
          question={game.question}
          selectedIds={game.selectedIds}
          feedback={null}
          isExpired={timer.isExpired}
          onToggleCandidate={handleToggleCandidate}
          onSubmitSelection={handleSubmit}
        />
      </main>
    </div>
  );
}
