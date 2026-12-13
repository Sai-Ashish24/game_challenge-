import React, { useCallback, useEffect, useState } from 'react';
import { GameHeader } from '../components/GameHeader.jsx';
import { LevelSelector } from '../components/LevelSelector.jsx';
import { GameBoard } from '../components/GameBoard.jsx';
import { useGame } from '../hooks/useGame.js';
import { useTimer } from '../hooks/useTimer.js';
import { formatResponseTime } from '../utils/statistics.js';

export function Practice({
  initialLevel = 1,
  resolvedScheme = 'light',
  onToggleTheme,
  onFinishPractice,
}) {
  const [practiceTimerSeconds, setPracticeTimerSeconds] = useState(0);

  const game = useGame({
    mode: 'practice',
    initialLevel,
  });

  const handleTimerExpire = useCallback(() => {
    game.markTimeExpiredOnPracticeQuestion();
  }, [game]);

  const timer = useTimer({ onExpire: handleTimerExpire });

  // Start/reset per-question optional timer whenever question or timer duration changes
  useEffect(() => {
    if (practiceTimerSeconds > 0 && !game.feedback) {
      timer.start(practiceTimerSeconds * 1000);
    } else if (practiceTimerSeconds === 0) {
      timer.reset(0);
    } else if (game.feedback) {
      timer.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.question.id, practiceTimerSeconds, Boolean(game.feedback)]);

  const handleSelectOption = useCallback(
    (optionId) => {
      if (practiceTimerSeconds > 0 && timer.hasWallClockExpired()) {
        return;
      }
      timer.stop();
      game.submitAnswer(optionId, {
        isExpired: practiceTimerSeconds > 0 && timer.isExpired,
      });
    },
    [practiceTimerSeconds, timer, game],
  );

  // Keyboard shortcuts: A, B, C to answer; N for Next Question when feedback visible
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

      const key = event.key.toUpperCase();
      if (['A', 'B', 'C'].includes(key) && !game.feedback) {
        event.preventDefault();
        handleSelectOption(key);
      } else if (key === 'N' && game.feedback) {
        event.preventDefault();
        game.nextQuestion();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [game, handleSelectOption]);

  const handleEndPractice = () => {
    timer.stop();
    game.endSession();
    onFinishPractice({
      mode: 'practice',
      analytics: game.analytics,
      attempts: game.attempts,
      endedByTimeout: false,
    });
  };

  return (
    <div className="game-page">
      <GameHeader
        mode="practice"
        level={game.level}
        questionNumber={game.questionNumber}
        timerRemainingMs={timer.remainingMs}
        timerActive={practiceTimerSeconds > 0}
        practiceTimerSeconds={practiceTimerSeconds}
        resolvedScheme={resolvedScheme}
        onToggleTheme={onToggleTheme}
        onPracticeTimerChange={setPracticeTimerSeconds}
        onRestart={() => game.restart(game.level)}
        onEndSession={handleEndPractice}
      />

      <div className="practice-toolbar">
        <LevelSelector currentLevel={game.level} onSelectLevel={game.selectLevel} />

        <div className="session-mini-stats" aria-label="Current practice session statistics">
          <span>
            <strong>{game.analytics.correctCount}</strong>/{game.analytics.totalAttempted} Correct
          </span>
          <span>
            Accuracy: <strong>{game.analytics.accuracy.toFixed(0)}%</strong>
          </span>
          <span>
            Streak: <strong>{game.analytics.currentStreak}</strong>
          </span>
          <span>
            Avg: <strong>{formatResponseTime(game.analytics.averageResponseTimeMs)}</strong>
          </span>
        </div>
      </div>

      <main className="game-main">
        <h1 className="visually-hidden">
          Switch Challenge Practice — Level {game.level}
        </h1>
        <GameBoard
          mode="practice"
          question={game.question}
          feedback={game.feedback}
          isExpired={practiceTimerSeconds > 0 && timer.isExpired}
          onSelectOption={handleSelectOption}
          onNextQuestion={game.nextQuestion}
          onRetryQuestion={game.retryQuestion}
        />
      </main>
    </div>
  );
}
