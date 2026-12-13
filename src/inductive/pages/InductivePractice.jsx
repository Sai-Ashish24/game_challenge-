import React, { useCallback, useEffect, useState } from 'react';
import { GameHeader } from '../../components/GameHeader.jsx';
import { LevelSelector } from '../../components/LevelSelector.jsx';
import { useTimer } from '../../hooks/useTimer.js';
import { formatResponseTime } from '../../utils/statistics.js';
import { INDUCTIVE_LEVEL_CONFIGS } from '../engine/ruleRegistry.js';
import { useInductiveGame } from '../hooks/useInductiveGame.js';
import { InductiveGameBoard } from '../components/InductiveGameBoard.jsx';

export function InductivePractice({
  initialLevel = 1,
  resolvedScheme = 'light',
  onToggleTheme,
  onFinishPractice,
}) {
  const [practiceTimerSeconds, setPracticeTimerSeconds] = useState(0);

  const game = useInductiveGame({
    mode: 'practice',
    initialLevel,
  });

  const handleTimerExpire = useCallback(() => {
    game.markTimeExpiredOnPracticeQuestion();
  }, [game]);

  const timer = useTimer({ onExpire: handleTimerExpire });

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

  const handleToggleCandidate = useCallback(
    (candidateId) => {
      if (practiceTimerSeconds > 0 && timer.hasWallClockExpired()) return;
      game.toggleCandidate(candidateId, {
        isExpired: practiceTimerSeconds > 0 && timer.isExpired,
      });
    },
    [practiceTimerSeconds, timer, game],
  );

  const handleSubmit = useCallback(() => {
    if (practiceTimerSeconds > 0 && timer.hasWallClockExpired()) return;
    timer.stop();
    game.submitSelection({
      isExpired: practiceTimerSeconds > 0 && timer.isExpired,
    });
  }, [practiceTimerSeconds, timer, game]);

  // Keyboard shortcuts: A, B, C, D to toggle candidates; Enter to submit (when 2 selected); N for next
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

      const key = event.key.toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(key) && !game.feedback) {
        event.preventDefault();
        handleToggleCandidate(key);
      } else if (key === 'N' && game.feedback) {
        event.preventDefault();
        game.nextQuestion();
      } else if (
        event.key === 'Enter' &&
        !game.feedback &&
        game.selectedIds.length === 2 &&
        tag !== 'button'
      ) {
        event.preventDefault();
        handleSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [game, handleToggleCandidate, handleSubmit]);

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
        levelConfigMap={INDUCTIVE_LEVEL_CONFIGS}
        onToggleTheme={onToggleTheme}
        onPracticeTimerChange={setPracticeTimerSeconds}
        onRestart={() => game.restart(game.level)}
        onEndSession={handleEndPractice}
      />

      <div className="practice-toolbar">
        <LevelSelector
          currentLevel={game.level}
          onSelectLevel={game.selectLevel}
          levelConfigMap={INDUCTIVE_LEVEL_CONFIGS}
        />

        <div className="session-mini-stats" aria-label="Current inductive practice statistics">
          <span>
            <strong>{game.analytics.fullyCorrectCount}</strong>/{game.analytics.totalAttempted} Full (2/2)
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
          Inductive Logical Thinking Practice — Level {game.level}
        </h1>
        <InductiveGameBoard
          mode="practice"
          question={game.question}
          selectedIds={game.selectedIds}
          feedback={game.feedback}
          isExpired={practiceTimerSeconds > 0 && timer.isExpired}
          onToggleCandidate={handleToggleCandidate}
          onSubmitSelection={handleSubmit}
          onNextQuestion={game.nextQuestion}
        />
      </main>
    </div>
  );
}
