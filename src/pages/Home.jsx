import React, { useState } from 'react';
import { LEVEL_CONFIGS } from '../engine/questionGenerator.js';
import { INDUCTIVE_LEVEL_CONFIGS } from '../inductive/engine/ruleRegistry.js';
import { SymbolIcon } from '../components/Symbol.jsx';
import { ThemeToggle } from '../components/ThemeToggle.jsx';
import { formatResponseTime } from '../utils/statistics.js';

const PREVIEW_SYMBOLS = [
  { type: 'triangle', color: 'var(--sym-cobalt, #1D4ED8)', name: 'Triangle' },
  { type: 'circle', color: 'var(--sym-crimson, #B91C1C)', name: 'Circle' },
  { type: 'square', color: 'var(--sym-emerald, #047857)', name: 'Square' },
  { type: 'diamond', color: 'var(--sym-amber, #B45309)', name: 'Diamond' },
];

const MINI_MATRIX_PREVIEW = [
  { type: 'star', color: 'var(--sym-cobalt, #1D4ED8)' },
  { type: 'star', color: 'var(--sym-cobalt, #1D4ED8)' },
  { type: 'star', color: 'var(--sym-cobalt, #1D4ED8)' },
  { type: 'circle', color: 'var(--sym-crimson, #B91C1C)' },
  { type: 'square', color: 'var(--sym-emerald, #047857)' },
  { type: 'diamond', color: 'var(--sym-amber, #B45309)' },
  { type: 'hexagon', color: 'var(--sym-violet, #6D28D9)' },
  { type: 'cross', color: 'var(--sym-teal, #0F766E)' },
  { type: 'circle', color: 'var(--sym-crimson, #B91C1C)' },
];

export function Home({
  activeGame = 'switch',
  onSelectGame,
  personalBests,
  inductiveBests,
  resolvedScheme = 'light',
  onToggleTheme,
  onStartPractice,
  onStartAssessment,
  onViewHistory,
  onStartInductivePractice,
  onStartInductiveAssessment,
  onViewInductiveHistory,
}) {
  const [practiceLevel, setPracticeLevel] = useState(1);
  const [durationMinutes, setDurationMinutes] = useState(9);
  const [progressionThreshold, setProgressionThreshold] = useState(3);

  const [indLevel, setIndLevel] = useState(1);
  const [indDuration, setIndDuration] = useState(9);
  const [indThreshold, setIndThreshold] = useState(3);

  const isInductive = activeGame === 'inductive';
  const activeBests = isInductive ? inductiveBests : personalBests;

  return (
    <div className="home-page">
      <nav className="top-brand-bar" aria-label="Primary">
        <div className="brand-mark">
          <span className="brand-emblem" aria-hidden="true">
            <SymbolIcon
              type={isInductive ? 'hexagon' : 'diamond'}
              color="var(--accent-primary, #2563EB)"
              size={20}
              decorative
            />
          </span>
          <span className="brand-name">CognitivePrep</span>
          <span className="brand-tag">Assessment Studio</span>
        </div>

        <div className="game-switcher" role="tablist" aria-label="Select assessment game">
          <button
            type="button"
            role="tab"
            aria-selected={!isInductive}
            className={`game-tab ${!isInductive ? 'game-tab--active' : ''}`}
            onClick={() => onSelectGame?.('switch')}
          >
            Switch Challenge
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isInductive}
            className={`game-tab ${isInductive ? 'game-tab--active' : ''}`}
            onClick={() => onSelectGame?.('inductive')}
          >
            Inductive Challenge
          </button>
        </div>

        <div className="brand-actions">
          {onToggleTheme && (
            <ThemeToggle resolvedScheme={resolvedScheme} onToggle={onToggleTheme} />
          )}
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={isInductive ? onViewInductiveHistory : onViewHistory}
          >
            Analytics &amp; History
          </button>
        </div>
      </nav>

      {!isInductive ? (
        <>
          <header className="home-hero">
            <div className="hero-content">
              <span className="hero-eyebrow">Placement Cognitive Assessment Platform</span>
              <h1 className="hero-title">Switch Challenge</h1>
              <p className="hero-description">
                Train sequential symbol permutation and forward/reverse logical deduction across
                five progressive tiers with procedurally generated puzzles.
              </p>
            </div>

            <div className="hero-demo-card" aria-label="Example switch mechanics">
              <div className="demo-caption">Example Permutation</div>
              <div className="demo-row">
                {PREVIEW_SYMBOLS.map((sym, idx) => (
                  <div key={sym.type} className="demo-tile-wrap">
                    <span className="demo-pos">{idx + 1}</span>
                    <div className="demo-tile">
                      <SymbolIcon type={sym.type} color={sym.color} name={sym.name} size={24} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="demo-arrow" aria-hidden="true">↓</div>
              <div className="demo-switch-pill">3 · 1 · 4 · 2</div>
              <div className="demo-arrow" aria-hidden="true">↓</div>
              <div className="demo-row">
                {[PREVIEW_SYMBOLS[2], PREVIEW_SYMBOLS[0], PREVIEW_SYMBOLS[3], PREVIEW_SYMBOLS[1]].map(
                  (sym) => (
                    <div key={sym.type} className="demo-tile">
                      <SymbolIcon type={sym.type} color={sym.color} name={sym.name} size={24} />
                    </div>
                  ),
                )}
              </div>
            </div>
          </header>

          <div className="mode-cards-grid">
            <section className="mode-card" aria-labelledby="practice-heading">
              <div className="mode-card-header">
                <span className="mode-badge mode-badge--practice">Guided Drill</span>
                <h2 id="practice-heading" className="mode-card-title">Practice Mode</h2>
                <p className="mode-card-desc">
                  Select any level freely with optional question timers, instant verification, retry
                  controls, and step-by-step transformation walkthroughs.
                </p>
              </div>

              <div className="config-group">
                <label htmlFor="practice-level-select" className="config-label">
                  Starting Difficulty Level
                </label>
                <select
                  id="practice-level-select"
                  className="config-select"
                  value={practiceLevel}
                  onChange={(e) => setPracticeLevel(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Level {lvl} — {LEVEL_CONFIGS[lvl].name}: {LEVEL_CONFIGS[lvl].title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="btn btn--secondary btn--lg btn--full"
                onClick={() => onStartPractice(practiceLevel)}
              >
                Start Practice Mode
              </button>
            </section>

            <section className="mode-card mode-card--featured" aria-labelledby="assessment-heading">
              <div className="mode-card-header">
                <span className="mode-badge mode-badge--assessment">Timed Simulation</span>
                <h2 id="assessment-heading" className="mode-card-title">Assessment Mode</h2>
                <p className="mode-card-desc">
                  Adaptive progression from Level 1 through Level 5 under a continuous wall-clock
                  countdown with zero hints and full post-session analytics.
                </p>
              </div>

              <div className="config-row-two">
                <div className="config-group">
                  <label htmlFor="assessment-duration" className="config-label">
                    Duration (Minutes)
                  </label>
                  <select
                    id="assessment-duration"
                    className="config-select"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  >
                    <option value={3}>3 minutes (Sprint)</option>
                    <option value={5}>5 minutes</option>
                    <option value={9}>9 minutes (Default)</option>
                    <option value={12}>12 minutes</option>
                    <option value={15}>15 minutes</option>
                  </select>
                </div>

                <div className="config-group">
                  <label htmlFor="assessment-threshold" className="config-label">
                    Advance After Streak
                  </label>
                  <select
                    id="assessment-threshold"
                    className="config-select"
                    value={progressionThreshold}
                    onChange={(e) => setProgressionThreshold(Number(e.target.value))}
                  >
                    <option value={2}>2 correct</option>
                    <option value={3}>3 correct (Default)</option>
                    <option value={4}>4 correct</option>
                    <option value={5}>5 correct</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="btn btn--primary btn--lg btn--full"
                onClick={() => onStartAssessment({ durationMinutes, progressionThreshold })}
              >
                Start Timed Assessment
              </button>
            </section>
          </div>

          <section className="levels-strip" aria-label="Difficulty levels overview">
            {[1, 2, 3, 4, 5].map((lvl) => {
              const meta = LEVEL_CONFIGS[lvl];
              return (
                <div key={lvl} className="level-overview-card">
                  <span className="level-overview-tag">L{lvl} · {meta.name}</span>
                  <strong className="level-overview-title">{meta.title}</strong>
                  <span className="level-overview-method">{meta.methodology}</span>
                </div>
              );
            })}
          </section>
        </>
      ) : (
        <>
          <header className="home-hero">
            <div className="hero-content">
              <span className="hero-eyebrow">3×3 Matrix Pattern &amp; Frequency Reasoning</span>
              <h1 className="hero-title">Inductive Logical Thinking</h1>
              <p className="hero-description">
                Analyze two 3×3 reference matrices to uncover their shared positional rule or symbol
                frequency distribution, then select the two matching candidate matrices out of four.
              </p>
            </div>

            <div className="hero-demo-card" aria-label="Example 3x3 inductive matrix">
              <div className="demo-caption">Sample 3×3 Pattern</div>
              <div className="hero-mini-matrix">
                {MINI_MATRIX_PREVIEW.map((cell, idx) => (
                  <div key={idx} className={`hero-mini-cell ${idx < 3 ? 'hero-mini-cell--hi' : ''}`}>
                    <SymbolIcon type={cell.type} color={cell.color} size={18} decorative />
                  </div>
                ))}
              </div>
              <div className="demo-caption">Top Row Uniform · Select 2 of 4</div>
            </div>
          </header>

          <div className="mode-cards-grid">
            <section className="mode-card" aria-labelledby="ind-practice-heading">
              <div className="mode-card-header">
                <span className="mode-badge mode-badge--practice">Guided Drill</span>
                <h2 id="ind-practice-heading" className="mode-card-title">
                  Inductive Practice Mode
                </h2>
                <p className="mode-card-desc">
                  Practice positional similarity (Easy) and shape frequency analysis (Hard) with
                  highlighted cell explanations and symbol frequency tables.
                </p>
              </div>

              <div className="config-group">
                <label htmlFor="ind-practice-level-select" className="config-label">
                  Starting Training Level
                </label>
                <select
                  id="ind-practice-level-select"
                  className="config-select"
                  value={indLevel}
                  onChange={(e) => setIndLevel(Number(e.target.value))}
                >
                  {[1, 2].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Level {lvl} — {INDUCTIVE_LEVEL_CONFIGS[lvl].name}: {INDUCTIVE_LEVEL_CONFIGS[lvl].title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="btn btn--secondary btn--lg btn--full"
                onClick={() => onStartInductivePractice(indLevel)}
              >
                Start Inductive Practice
              </button>
            </section>

            <section className="mode-card mode-card--featured" aria-labelledby="ind-assessment-heading">
              <div className="mode-card-header">
                <span className="mode-badge mode-badge--assessment">Timed Simulation</span>
                <h2 id="ind-assessment-heading" className="mode-card-title">
                  Inductive Assessment Mode
                </h2>
                <p className="mode-card-desc">
                  Customizable 9-minute training assessment with automatic difficulty progression,
                  no hints, and post-session positional vs. frequency analytics.
                </p>
              </div>

              <div className="config-row-two">
                <div className="config-group">
                  <label htmlFor="ind-assessment-duration" className="config-label">
                    Duration (Minutes)
                  </label>
                  <select
                    id="ind-assessment-duration"
                    className="config-select"
                    value={indDuration}
                    onChange={(e) => setIndDuration(Number(e.target.value))}
                  >
                    <option value={3}>3 minutes (Sprint)</option>
                    <option value={5}>5 minutes</option>
                    <option value={9}>9 minutes (Default)</option>
                    <option value={12}>12 minutes</option>
                    <option value={15}>15 minutes</option>
                  </select>
                </div>

                <div className="config-group">
                  <label htmlFor="ind-assessment-threshold" className="config-label">
                    Advance After Streak
                  </label>
                  <select
                    id="ind-assessment-threshold"
                    className="config-select"
                    value={indThreshold}
                    onChange={(e) => setIndThreshold(Number(e.target.value))}
                  >
                    <option value={2}>2 correct</option>
                    <option value={3}>3 correct (Default)</option>
                    <option value={4}>4 correct</option>
                    <option value={5}>5 correct</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="btn btn--primary btn--lg btn--full"
                onClick={() =>
                  onStartInductiveAssessment({
                    durationMinutes: indDuration,
                    progressionThreshold: indThreshold,
                  })
                }
              >
                Start Inductive Assessment
              </button>
            </section>
          </div>

          <section className="levels-strip" aria-label="Inductive training levels overview">
            {[1, 2].map((lvl) => {
              const meta = INDUCTIVE_LEVEL_CONFIGS[lvl];
              return (
                <div key={lvl} className="level-overview-card">
                  <span className="level-overview-tag">L{lvl} · {meta.name}</span>
                  <strong className="level-overview-title">{meta.title}</strong>
                  <span className="level-overview-method">{meta.description}</span>
                </div>
              );
            })}
          </section>
        </>
      )}

      <section className="home-summary-bar" aria-label="Saved performance summary">
        <div className="summary-stats">
          <div>
            <span className="summary-label">Sessions</span>
            <strong className="summary-val">{activeBests.totalSessions}</strong>
          </div>
          <div>
            <span className="summary-label">Best Accuracy</span>
            <strong className="summary-val">{activeBests.bestAccuracy.toFixed(1)}%</strong>
          </div>
          <div>
            <span className="summary-label">Best Streak</span>
            <strong className="summary-val">{activeBests.bestStreak}</strong>
          </div>
          <div>
            <span className="summary-label">Fastest Correct</span>
            <strong className="summary-val">
              {formatResponseTime(activeBests.fastestCorrectMs)}
            </strong>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--outline btn--sm"
          onClick={isInductive ? onViewInductiveHistory : onViewHistory}
        >
          View Performance Dashboard
        </button>
      </section>
    </div>
  );
}
