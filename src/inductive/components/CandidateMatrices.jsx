import React from 'react';
import { Matrix } from './Matrix.jsx';

/**
 * Displays the four 3x3 candidate matrices in a 2x2 interactive selection grid.
 */
export function CandidateMatrices({
  questionId,
  candidates,
  symbolColorMap,
  selectedIds,
  showFeedback = false,
  highlightCells = [],
  disabled = false,
  onToggleCandidate,
}) {
  return (
    <section className="inductive-candidates-panel" aria-label="Candidate matrices">
      <div className="inductive-section-header">
        <h2 className="panel-heading">Select 2 Matching Matrices</h2>
        <span className="keyboard-hint">Keys A · B · C · D</span>
      </div>

      <div className="candidates-grid-2x2" role="group" aria-label="Candidate choices">
        {candidates.map((candidate) => {
          const isSelected = selectedIds.includes(candidate.id);
          const isMaxedOut = !isSelected && selectedIds.length >= 2;
          const isCorrectChoice = showFeedback && candidate.isCorrect;
          const isWrongSelected = showFeedback && isSelected && !candidate.isCorrect;
          const isMissedCorrect = showFeedback && !isSelected && candidate.isCorrect;

          let stateClass = '';
          if (isCorrectChoice && isSelected) stateClass = 'candidate-card--correct';
          else if (isMissedCorrect) stateClass = 'candidate-card--missed';
          else if (isWrongSelected) stateClass = 'candidate-card--incorrect';
          else if (isSelected) stateClass = 'candidate-card--selected';

          return (
            <button
              key={`${questionId}-${candidate.id}`}
              type="button"
              className={`candidate-card ${stateClass}`}
              disabled={disabled || (isMaxedOut && !showFeedback)}
              aria-pressed={isSelected}
              aria-label={`Candidate ${candidate.label}${isSelected ? ' (selected)' : ''}`}
              onClick={() => onToggleCandidate(candidate.id)}
            >
              <div className="candidate-card-header">
                <span className="answer-key-badge" aria-hidden="true">
                  {candidate.label}
                </span>

                {showFeedback && isCorrectChoice && isSelected && (
                  <span className="answer-status-tag answer-status-tag--correct">Correct</span>
                )}
                {showFeedback && isMissedCorrect && (
                  <span className="answer-status-tag answer-status-tag--missed">Missed</span>
                )}
                {showFeedback && isWrongSelected && (
                  <span className="answer-status-tag answer-status-tag--incorrect">Incorrect</span>
                )}
                {!showFeedback && isSelected && (
                  <span className="candidate-selected-pill">Selected</span>
                )}
              </div>

              <Matrix
                matrix={candidate.matrix}
                symbolColorMap={symbolColorMap}
                highlightCells={showFeedback && candidate.isCorrect ? highlightCells : []}
                ariaLabel={`Candidate ${candidate.label} matrix`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
