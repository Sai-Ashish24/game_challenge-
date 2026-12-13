import React from 'react';
import { LEVEL_CONFIGS } from '../engine/questionGenerator.js';
import { Timer } from './Timer.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';

/**
 * Sleek full-width top assessment bar displaying mode, difficulty tier,
 * question counter, streak progress, timer, and session controls.
 */
export function GameHeader({
  mode,
  level,
  questionNumber,
  timerRemainingMs,
  timerActive,
  consecutiveCorrectAtLevel = 0,
  progressionThreshold = 3,
  practiceTimerSeconds = 0,
  resolvedScheme = 'light',
  levelConfigMap = LEVEL_CONFIGS,
  onToggleTheme,
  onPracticeTimerChange,
  onEndSession,
  onRestart,
}) {
  const levelMeta = levelConfigMap[level];

  return (
    <header className="game-header">
      <div className="game-header-left">
        <span className={`mode-badge mode-badge--${mode}`}>
          {mode === 'assessment' ? 'Assessment Mode' : 'Practice Mode'}
        </span>
        <div className="level-indicator">
          <span className="level-chip">Level {level}: {levelMeta.name}</span>
          <span className="level-divider" aria-hidden="true">·</span>
          <span className="level-subtitle">{levelMeta.title}</span>
        </div>
      </div>

      <div className="game-header-right">
        <div className="stat-pill" aria-label={`Question ${questionNumber}`}>
          <span className="stat-pill-label">Q</span>
          <span className="stat-pill-value">#{questionNumber}</span>
        </div>

        {mode === 'assessment' && level < 5 && (
          <div
            className="stat-pill stat-pill--progress"
            aria-label={`Level progression streak: ${consecutiveCorrectAtLevel} of ${progressionThreshold}`}
          >
            <span className="stat-pill-label">Next Level</span>
            <span className="stat-pill-value">
              {consecutiveCorrectAtLevel}/{progressionThreshold}
            </span>
          </div>
        )}

        {mode === 'practice' && onPracticeTimerChange && (
          <label className="timer-select-group">
            <span className="timer-select-label">Timer</span>
            <select
              className="timer-select"
              value={practiceTimerSeconds}
              onChange={(e) => onPracticeTimerChange(Number(e.target.value))}
            >
              <option value={0}>Off</option>
              <option value={20}>20s</option>
              <option value={30}>30s</option>
              <option value={45}>45s</option>
              <option value={60}>60s</option>
            </select>
          </label>
        )}

        <Timer
          remainingMs={timerRemainingMs}
          isActive={timerActive}
          label={mode === 'assessment' ? 'Time' : 'Timer'}
        />

        {mode === 'practice' && onRestart && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onRestart}>
            Restart
          </button>
        )}

        {onToggleTheme && (
          <ThemeToggle resolvedScheme={resolvedScheme} onToggle={onToggleTheme} />
        )}

        <button type="button" className="btn btn--outline btn--sm" onClick={onEndSession}>
          {mode === 'assessment' ? 'Finish & Submit' : 'End Practice'}
        </button>
      </div>
    </header>
  );
}
