import React, { useCallback, useEffect, useRef } from 'react';
import { GameHeader } from '../components/GameHeader.jsx';
import { GameBoard } from '../components/GameBoard.jsx';
import { useGame } from '../hooks/useGame.js';
import { useTimer } from '../hooks/useTimer.js';

export function Assessment({
  durationMinutes = 9,
  progressionThreshold = 3,
  resolvedScheme = 'light',
  onToggleTheme,
  onFinishAssessment,
}) {
  const game = useGame({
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

  // Start the continuous countdown once on mount
  useEffect(() => {
    timer.start(durationMinutes * 60 * 1000);
    return () => {
      timer.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMinutes]);

  const handleSelectOption = useCallback(
    (optionId) => {
      if (finishedRef.current || timer.hasWallClockExpired() || timer.isExpired) {
        return;
      }
      game.submitAnswer(optionId, { isExpired: false });
    },
    [game, timer],
  );

  // Keyboard shortcuts: A, B, C
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

      const key = event.key.toUpperCase();
      if (['A', 'B', 'C'].includes(key)) {
        event.preventDefault();
        handleSelectOption(key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelectOption]);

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
        onToggleTheme={onToggleTheme}
        onEndSession={handleManualFinish}
      />

      <main className="game-main">
        <h1 className="visually-hidden">
          Switch Challenge Timed Assessment — Level {game.level}
        </h1>
        <GameBoard
          mode="assessment"
          question={game.question}
          feedback={null}
          isExpired={timer.isExpired}
          onSelectOption={handleSelectOption}
        />
      </main>
    </div>
  );
}
