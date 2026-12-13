import React from 'react';
import { INDUCTIVE_LEVEL_CONFIGS } from '../engine/ruleRegistry.js';
import { ThemeToggle } from '../../components/ThemeToggle.jsx';
import { formatResponseTime } from '../../utils/statistics.js';

/**
 * Analytics dashboard exclusively for the Inductive Logical Thinking Challenge.
 * Never mixes metrics with Switch Challenge.
 */
export function InductiveResultsDashboard({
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
              ? `Inductive Challenge ${sessionResult.mode === 'assessment' ? 'Assessment' : 'Practice'} Report`
              : 'Inductive Analytics & History'}
          </h1>
          {sessionResult && (
            <p className="results-subtitle">
              {sessionResult.endedByTimeout
                ? 'Assessment submitted automatically when the countdown expired.'
                : 'Inductive logical reasoning performance and rule-category breakdown.'}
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
            Practice Level {weakestLevel} ({INDUCTIVE_LEVEL_CONFIGS[weakestLevel].name})
          </button>
          <button type="button" className="btn btn--outline" onClick={onBackHome}>
            Home
          </button>
        </div>
      </div>

      {analytics && (
        <>
          <section className="metrics-grid" aria-label="Inductive session metrics">
            <div className="metric-card">
              <span className="metric-label">Attempted</span>
              <strong className="metric-value">{analytics.totalAttempted}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Fully Correct (2/2)</span>
              <strong className="metric-value">{analytics.fullyCorrectCount}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Partial (1/2) / Wrong (0/2)</span>
              <strong className="metric-value">
                {analytics.partiallyCorrectCount} / {analytics.zeroMatchCount}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Accuracy</span>
              <strong className="metric-value">{analytics.accuracy.toFixed(1)}%</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Avg / Median Time</span>
              <strong className="metric-value">
                {formatResponseTime(analytics.averageResponseTimeMs)} /{' '}
                {formatResponseTime(analytics.medianResponseTimeMs)}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Highest Level</span>
              <strong className="metric-value">Level {analytics.highestLevelReached}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Positional Accuracy</span>
              <strong className="metric-value">
                {analytics.positionalAccuracy !== null
                  ? `${analytics.positionalAccuracy.toFixed(1)}%`
                  : '—'}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Frequency Accuracy</span>
              <strong className="metric-value">
                {analytics.frequencyAccuracy !== null
                  ? `${analytics.frequencyAccuracy.toFixed(1)}%`
                  : '—'}
              </strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Best Streak</span>
              <strong className="metric-value">{analytics.bestStreak}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Weakest Positional Category</span>
              <strong className="metric-value">
                {analytics.weakestPositionalCategory
                  ? `${analytics.weakestPositionalCategory.name} (${analytics.weakestPositionalCategory.accuracy.toFixed(0)}%)`
                  : '—'}
              </strong>
            </div>
          </section>

          <div className="results-bottom-grid">
            <section className="panel-card" aria-label="Accuracy by difficulty level">
              <h2 className="section-heading">Accuracy by Difficulty Level</h2>
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Level breakdown">
                <table className="analytics-table">
                  <caption>Inductive difficulty level performance</caption>
                  <thead>
                    <tr>
                      <th scope="col">Level</th>
                      <th scope="col">Attempted</th>
                      <th scope="col">Full (2/2)</th>
                      <th scope="col">Partial</th>
                      <th scope="col">Accuracy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2].map((lvl) => {
                      const row = analytics.perLevel[lvl];
                      const meta = INDUCTIVE_LEVEL_CONFIGS[lvl];
                      return (
                        <tr key={lvl}>
                          <th scope="row">L{lvl} — {meta.name}</th>
                          <td>{row.attempted}</td>
                          <td>{row.fullyCorrect}</td>
                          <td>{row.partiallyCorrect}</td>
                          <td>{row.attempted > 0 ? `${row.accuracy.toFixed(1)}%` : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel-card" aria-label="Accuracy by rule category">
              <h2 className="section-heading">Accuracy by Rule Category</h2>
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Rule category breakdown">
                <table className="analytics-table">
                  <caption>Positional categories (Rows, Columns, Corners, Diagonals) and Frequency analysis</caption>
                  <thead>
                    <tr>
                      <th scope="col">Category</th>
                      <th scope="col">Attempted</th>
                      <th scope="col">Full (2/2)</th>
                      <th scope="col">Accuracy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.values(analytics.perCategory).map((cat) => (
                      <tr key={cat.category}>
                        <th scope="row">{cat.name}</th>
                        <td>{cat.attempted}</td>
                        <td>{cat.fullyCorrect}</td>
                        <td>{cat.attempted > 0 ? `${cat.accuracy.toFixed(1)}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}

      <div className="results-bottom-grid">
        <section className="panel-card" aria-label="Inductive personal bests">
          <h2 className="section-heading">Inductive Personal Best Records</h2>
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
              <dt>Best Accuracy</dt>
              <dd>{personalBests.bestAccuracy.toFixed(1)}%</dd>
            </div>
            <div className="bests-item">
              <dt>Best Streak</dt>
              <dd>{personalBests.bestStreak}</dd>
            </div>
            <div className="bests-item">
              <dt>Fastest Correct</dt>
              <dd>{formatResponseTime(personalBests.fastestCorrectMs)}</dd>
            </div>
            <div className="bests-item">
              <dt>Highest Level</dt>
              <dd>Level {personalBests.highestLevelReached}</dd>
            </div>
          </dl>
        </section>

        <section className="panel-card" aria-label="Inductive historical sessions">
          <div className="section-header-row">
            <h2 className="section-heading">Recent Inductive Sessions</h2>
            {sessionHistory.length > 0 && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClearHistory}>
                Clear History
              </button>
            )}
          </div>

          {sessionHistory.length === 0 ? (
            <p className="empty-state-text">No completed Inductive sessions saved yet.</p>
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
                      {item.analytics.fullyCorrectCount}/{item.analytics.totalAttempted} (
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
