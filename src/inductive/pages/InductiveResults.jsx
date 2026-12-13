import React from 'react';
import { InductiveResultsDashboard } from '../components/InductiveResultsDashboard.jsx';

export function InductiveResults({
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
      <InductiveResultsDashboard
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
