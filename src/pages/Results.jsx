import React from 'react';
import { ResultsDashboard } from '../components/ResultsDashboard.jsx';

export function Results({
  sessionResult,
  personalBests,
  sessionHistory,
  resolvedScheme = 'light',
  onToggleTheme,
  onRestart,
  onPracticeWeakLevel,
  onBackHome,
  onClearHistory,
}) {
  return (
    <main className="results-page">
      <ResultsDashboard
        sessionResult={sessionResult}
        personalBests={personalBests}
        sessionHistory={sessionHistory}
        resolvedScheme={resolvedScheme}
        onToggleTheme={onToggleTheme}
        onRestart={onRestart}
        onPracticeWeakLevel={onPracticeWeakLevel}
        onBackHome={onBackHome}
        onClearHistory={onClearHistory}
      />
    </main>
  );
}
