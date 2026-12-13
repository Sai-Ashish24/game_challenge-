import React, { useCallback, useState } from 'react';
import { Home } from './pages/Home.jsx';
import { Practice } from './pages/Practice.jsx';
import { Assessment } from './pages/Assessment.jsx';
import { Results } from './pages/Results.jsx';
import { InductivePractice } from './inductive/pages/InductivePractice.jsx';
import { InductiveAssessment } from './inductive/pages/InductiveAssessment.jsx';
import { InductiveResults } from './inductive/pages/InductiveResults.jsx';
import {
  clearStoredAnalytics,
  readPersonalBests,
  readStoredSessions,
  saveCompletedSession,
} from './utils/storage.js';
import {
  clearInductiveAnalytics,
  readInductivePersonalBests,
  readInductiveSessions,
  saveInductiveSession,
} from './inductive/utils/inductiveStorage.js';
import { useTheme } from './hooks/useTheme.js';

export default function App() {
  const { resolvedScheme, toggleTheme } = useTheme();
  const [activeGame, setActiveGame] = useState('switch'); // 'switch' | 'inductive'
  const [view, setView] = useState('home');
  const [sessionSeed, setSessionSeed] = useState(1);

  // Switch Challenge state
  const [practiceStartLevel, setPracticeStartLevel] = useState(1);
  const [assessmentConfig, setAssessmentConfig] = useState({
    durationMinutes: 9,
    progressionThreshold: 3,
  });
  const [lastResult, setLastResult] = useState(null);
  const [personalBests, setPersonalBests] = useState(() => readPersonalBests());
  const [sessionHistory, setSessionHistory] = useState(() => readStoredSessions());

  // Inductive Challenge state (isolated from Switch Challenge)
  const [inductiveStartLevel, setInductiveStartLevel] = useState(1);
  const [inductiveAssessmentConfig, setInductiveAssessmentConfig] = useState({
    durationMinutes: 9,
    progressionThreshold: 3,
  });
  const [lastInductiveResult, setLastInductiveResult] = useState(null);
  const [inductiveBests, setInductiveBests] = useState(() => readInductivePersonalBests());
  const [inductiveHistory, setInductiveHistory] = useState(() => readInductiveSessions());

  // Switch Challenge handlers
  const startPractice = useCallback((level = 1) => {
    setActiveGame('switch');
    setPracticeStartLevel(level);
    setSessionSeed((s) => s + 1);
    setView('practice');
  }, []);

  const startAssessment = useCallback((config) => {
    setActiveGame('switch');
    setAssessmentConfig(config);
    setSessionSeed((s) => s + 1);
    setView('assessment');
  }, []);

  const handleSessionComplete = useCallback((result) => {
    const record = {
      id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode: result.mode,
      timestamp: Date.now(),
      endedByTimeout: Boolean(result.endedByTimeout),
      analytics: result.analytics,
    };

    if (result.analytics.totalAttempted > 0 || result.mode === 'assessment') {
      const saved = saveCompletedSession(record);
      if (saved) {
        setSessionHistory(saved.sessions);
        setPersonalBests(saved.personalBests);
      }
    }

    setLastResult(result);
    setView('results');
  }, []);

  const handleRestartFromResults = useCallback(() => {
    if (lastResult?.mode === 'assessment') {
      startAssessment(assessmentConfig);
    } else {
      startPractice(practiceStartLevel);
    }
  }, [lastResult, assessmentConfig, practiceStartLevel, startAssessment, startPractice]);

  const handleClearHistory = useCallback(() => {
    clearStoredAnalytics();
    setSessionHistory(readStoredSessions());
    setPersonalBests(readPersonalBests());
  }, []);

  // Inductive Challenge handlers
  const startInductivePractice = useCallback((level = 1) => {
    setActiveGame('inductive');
    setInductiveStartLevel(level);
    setSessionSeed((s) => s + 1);
    setView('inductive-practice');
  }, []);

  const startInductiveAssessment = useCallback((config) => {
    setActiveGame('inductive');
    setInductiveAssessmentConfig(config);
    setSessionSeed((s) => s + 1);
    setView('inductive-assessment');
  }, []);

  const handleInductiveComplete = useCallback((result) => {
    const record = {
      id: `ind-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode: result.mode,
      timestamp: Date.now(),
      endedByTimeout: Boolean(result.endedByTimeout),
      analytics: result.analytics,
    };

    if (result.analytics.totalAttempted > 0 || result.mode === 'assessment') {
      const saved = saveInductiveSession(record);
      if (saved) {
        setInductiveHistory(saved.sessions);
        setInductiveBests(saved.personalBests);
      }
    }

    setLastInductiveResult(result);
    setView('inductive-results');
  }, []);

  const handleRestartInductiveResults = useCallback(() => {
    if (lastInductiveResult?.mode === 'assessment') {
      startInductiveAssessment(inductiveAssessmentConfig);
    } else {
      startInductivePractice(inductiveStartLevel);
    }
  }, [
    lastInductiveResult,
    inductiveAssessmentConfig,
    inductiveStartLevel,
    startInductiveAssessment,
    startInductivePractice,
  ]);

  const handleClearInductiveHistory = useCallback(() => {
    clearInductiveAnalytics();
    setInductiveHistory(readInductiveSessions());
    setInductiveBests(readInductivePersonalBests());
  }, []);

  return (
    <div className="app-shell">
      {view === 'home' && (
        <Home
          activeGame={activeGame}
          onSelectGame={setActiveGame}
          personalBests={personalBests}
          inductiveBests={inductiveBests}
          resolvedScheme={resolvedScheme}
          onToggleTheme={toggleTheme}
          onStartPractice={startPractice}
          onStartAssessment={startAssessment}
          onViewHistory={() => {
            setLastResult(null);
            setView('results');
          }}
          onStartInductivePractice={startInductivePractice}
          onStartInductiveAssessment={startInductiveAssessment}
          onViewInductiveHistory={() => {
            setLastInductiveResult(null);
            setView('inductive-results');
          }}
        />
      )}

      {view === 'practice' && (
        <Practice
          key={`practice-${sessionSeed}`}
          initialLevel={practiceStartLevel}
          resolvedScheme={resolvedScheme}
          onToggleTheme={toggleTheme}
          onFinishPractice={handleSessionComplete}
        />
      )}

      {view === 'assessment' && (
        <Assessment
          key={`assessment-${sessionSeed}`}
          durationMinutes={assessmentConfig.durationMinutes}
          progressionThreshold={assessmentConfig.progressionThreshold}
          resolvedScheme={resolvedScheme}
          onToggleTheme={toggleTheme}
          onFinishAssessment={handleSessionComplete}
        />
      )}

      {view === 'results' && (
        <Results
          sessionResult={lastResult}
          personalBests={personalBests}
          sessionHistory={sessionHistory}
          resolvedScheme={resolvedScheme}
          onToggleTheme={toggleTheme}
          onRestart={lastResult ? handleRestartFromResults : null}
          onPracticeWeakLevel={(lvl) => startPractice(lvl)}
          onBackHome={() => setView('home')}
          onClearHistory={handleClearHistory}
        />
      )}

      {view === 'inductive-practice' && (
        <InductivePractice
          key={`ind-practice-${sessionSeed}`}
          initialLevel={inductiveStartLevel}
          resolvedScheme={resolvedScheme}
          onToggleTheme={toggleTheme}
          onFinishPractice={handleInductiveComplete}
        />
      )}

      {view === 'inductive-assessment' && (
        <InductiveAssessment
          key={`ind-assessment-${sessionSeed}`}
          durationMinutes={inductiveAssessmentConfig.durationMinutes}
          progressionThreshold={inductiveAssessmentConfig.progressionThreshold}
          resolvedScheme={resolvedScheme}
          onToggleTheme={toggleTheme}
          onFinishAssessment={handleInductiveComplete}
        />
      )}

      {view === 'inductive-results' && (
        <InductiveResults
          sessionResult={lastInductiveResult}
          personalBests={inductiveBests}
          sessionHistory={inductiveHistory}
          resolvedScheme={resolvedScheme}
          onToggleTheme={toggleTheme}
          onRestart={lastInductiveResult ? handleRestartInductiveResults : null}
          onPracticeWeakLevel={(lvl) => startInductivePractice(lvl)}
          onBackHome={() => setView('home')}
          onClearHistory={handleClearInductiveHistory}
        />
      )}
    </div>
  );
}
