import React from 'react';
import { LEVEL_CONFIGS } from '../engine/questionGenerator.js';

/**
 * Manual difficulty level selector (Levels 1-5) for Practice Mode.
 */
export function LevelSelector({
  currentLevel,
  onSelectLevel,
  levelConfigMap = LEVEL_CONFIGS,
}) {
  const levels = Object.keys(levelConfigMap).map(Number);

  return (
    <nav className="level-selector" aria-label="Practice difficulty levels">
      {levels.map((lvl) => {
        const meta = levelConfigMap[lvl];
        const isActive = currentLevel === lvl;
        return (
          <button
            key={lvl}
            type="button"
            className={`level-pill ${isActive ? 'level-pill--active' : ''}`}
            aria-pressed={isActive}
            onClick={() => onSelectLevel(lvl)}
          >
            <span className="level-pill-num">L{lvl}</span>
            <span className="level-pill-name">{meta.name}</span>
          </button>
        );
      })}
    </nav>
  );
}
