import React from 'react';
import { LEVEL_CONFIGS } from '../engine/questionGenerator.js';
import { ThemeToggle } from './ThemeToggle.jsx';
import { formatResponseTime } from '../utils/statistics.js';

/**
 * Displays complete session performance metrics, per-level analytics table,
 * personal best records, and historical session log from Local Storage.
 */
export function ResultsDashboard({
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
  const analytics = sessionResult?.analytics;
  const weakestLevel = analytics?.weakestLevel ?? 1;

  return (
    <div className="results-dashboard">
      <div className="results-top-bar">
        <div>
          <h1 className="page-title" tabIndex={-1}>
            {sessionResult
              ? `${sessionResult.mode === 'assessment' ? 'Assessment' : 'Practice'} Performance Report`
              : 'Analytics & Historical Performance'}
          </h1>
          {sessionResult && (
            <p className="results-subtitle">
              {sessionResult.endedByTimeout
                ? 'Assessment completed automatically when countdown expired.'
                : 'Session summary and cognitive response breakdown.'}
            </p>
          )}
        </div>

        <div className="results-actions">
          {onToggleTheme && (
            <ThemeToggle resolvedScheme={resolvedScheme} onToggle={onToggleTheme} />
          )}
          {onRestart && (
            <button type="button" className="btn btn--primary" onClick={onRestart}>
              {sessionResult?.mode === 'assessment' ? 'Restart Assessment' : 'Restart Practice'}
            </button>
          )}
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => onPracticeWeakLevel(weakestLevel)}
          >
            Practice Level {weakestLevel} ({LEVEL_CONFIGS[weakestLevel].name})
          </button>
          <button type="button" className="btn btn--outline" onClick={onBackHome}>
            Home
          </button>
        </div>
      </div>

      {analytics && (
        <>
          {/* Primary Session Metrics */}
          <section className="metrics-grid" aria-label="Session summary metrics">
            <div className="metric-card">
              <span className="metric-label">Attempted</span>
              <strong className="metric-value">{analytics.totalAttempted}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Correct / Incorrect</span>
              <strong className="metric-value">
                {analytics.correctCount} / {analytics.incorrectCount}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Accuracy</span>
              <strong className="metric-value">{analytics.accuracy.toFixed(1)}%</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Avg Response Time</span>
              <strong className="metric-value">
                {formatResponseTime(analytics.averageResponseTimeMs)}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Median Response Time</span>
              <strong className="metric-value">
                {formatResponseTime(analytics.medianResponseTimeMs)}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Fastest Correct</span>
              <strong className="metric-value">
                {formatResponseTime(analytics.fastestCorrectMs)}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Highest Level Reached</span>
              <strong className="metric-value">Level {analytics.highestLevelReached}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Current / Best Streak</span>
              <strong className="metric-value">
                {analytics.currentStreak} / {analytics.bestStreak}
              </strong>
            </div>
          </section>

          {/* Per-Level Breakdown Table */}
          <section className="panel-card" aria-label="Per-level performance breakdown">
            <h2 className="section-heading">Level-by-Level Breakdown</h2>
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Per-level metrics table">
              <table className="analytics-table">
                <caption>Questions attempted, accuracy, and average response time by difficulty level</caption>
                <thead>
                  <tr>
                    <th scope="col">Difficulty Level</th>
                    <th scope="col">Attempted</th>
                    <th scope="col">Correct</th>
                    <th scope="col">Accuracy</th>
                    <th scope="col">Avg Response Time</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5].map((lvl) => {
                    const row = analytics.perLevel[lvl];
                    const meta = LEVEL_CONFIGS[lvl];
                    return (
                      <tr key={lvl} className={lvl === weakestLevel && row.attempted > 0 ? 'row-highlight' : ''}>
                        <th scope="row">
                          Level {lvl} — {meta.name} ({meta.title})
                        </th>
                        <td>{row.attempted}</td>
                        <td>{row.correct}</td>
                        <td>{row.attempted > 0 ? `${row.accuracy.toFixed(1)}%` : '—'}</td>
                        <td>{row.attempted > 0 ? formatResponseTime(row.averageTimeMs) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Personal Bests & Session History */}
      <div className="results-bottom-grid">
        <section className="panel-card" aria-label="Personal best records">
          <h2 className="section-heading">Personal Best Records</h2>
          <dl className="bests-list">
            <div className="bests-item">
              <dt>Total Sessions</dt>
              <dd>{personalBests.totalSessions}</dd>
            </div>
            <div className="bests-item">
              <dt>All-Time Questions</dt>
              <dd>{personalBests.totalQuestionsAttempted}</dd>
            </div>
            <div className="bests-item">
              <dt>Best Session Accuracy</dt>
              <dd>{personalBests.bestAccuracy.toFixed(1)}%</dd>
            </div>
            <div className="bests-item">
              <dt>Best Correct Streak</dt>
              <dd>{personalBests.bestStreak}</dd>
            </div>
            <div className="bests-item">
              <dt>Fastest Correct Response</dt>
              <dd>{formatResponseTime(personalBests.fastestCorrectMs)}</dd>
            </div>
            <div className="bests-item">
              <dt>Highest Level Reached</dt>
              <dd>Level {personalBests.highestLevelReached}</dd>
            </div>
          </dl>
        </section>

        <section className="panel-card" aria-label="Historical sessions">
          <div className="section-header-row">
            <h2 className="section-heading">Recent Sessions</h2>
            {sessionHistory.length > 0 && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClearHistory}>
                Clear History
              </button>
            )}
          </div>

          {sessionHistory.length === 0 ? (
            <p className="empty-state-text">No completed sessions saved yet.</p>
          ) : (
            <ul className="history-list">
              {sessionHistory.slice(0, 8).map((item) => (
                <li key={item.id} className="history-item">
                  <div>
                    <strong className="history-mode">
                      {item.mode === 'assessment' ? 'Assessment' : 'Practice'}
                    </strong>
                    <span className="history-date">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="history-stats">
                    <span>
                      {item.analytics.correctCount}/{item.analytics.totalAttempted} (
                      {item.analytics.accuracy.toFixed(0)}%)
                    </span>
                    <span className="history-level">L{item.analytics.highestLevelReached}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
