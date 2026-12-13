import React from 'react';
import { formatCountdown } from '../utils/statistics.js';

/**
 * Displays the countdown timer with visual urgency tiers (normal, warning, critical).
 */
export function Timer({ remainingMs, isActive = true, label = 'Time Left' }) {
  const formatted = formatCountdown(remainingMs);
  const isWarning = isActive && remainingMs > 0 && remainingMs <= 60000;
  const isCritical = isActive && remainingMs > 0 && remainingMs <= 15000;

  let urgencyClass = '';
  if (!isActive) urgencyClass = 'timer-badge--idle';
  else if (isCritical) urgencyClass = 'timer-badge--critical';
  else if (isWarning) urgencyClass = 'timer-badge--warning';

  return (
    <div
      className={`timer-badge ${urgencyClass}`}
      aria-label={`${label}: ${formatted}`}
    >
      <span className="timer-label">{label}</span>
      <span className="timer-value">{isActive ? formatted : 'Off'}</span>
    </div>
  );
}
