import React, { useEffect, useState } from 'react';
import { ReferenceMatrices } from './ReferenceMatrices.jsx';
import { CandidateMatrices } from './CandidateMatrices.jsx';
import { InductiveSolution } from './InductiveSolution.jsx';
import { formatResponseTime } from '../../utils/statistics.js';

/**
 * Responsive desktop-first Inductive Logical Thinking workspace.
 * Groups two 3x3 reference matrices alongside a 2x2 grid of four 3x3 candidates.
 */
export function InductiveGameBoard({
  mode,
  question,
  selectedIds,
  feedback,
  isExpired = false,
  onToggleCandidate,
  onSubmitSelection,
  onNextQuestion,
}) {
  const [showExplanation, setShowExplanation] = useState(false);

  useEffect(() => {
    setShowExplanation(false);
  }, [question.id]);

  const isPractice = mode === 'practice';
  const isAnswered = Boolean(feedback);
  const canSubmit = !isExpired && !(isPractice && isAnswered) && selectedIds.length === 2;

  const highlightCells =
    isPractice && isAnswered && showExplanation && question.approach === 'positional'
      ? question.highlightCells
      : [];

  const handleNext = () => {
    setShowExplanation(false);
    onNextQuestion();
  };

  return (
    <div className="inductive-board-wrap">
      <div className="inductive-board-grid">
        <div className="inductive-left-col">
          <ReferenceMatrices
            references={question.references}
            symbolColorMap={question.symbolColorMap}
            highlightCells={highlightCells}
          />

          <div className="inductive-submit-bar">
            <div className="selection-counter" aria-live="polite">
              <span className="selection-counter-label">Selected:</span>
              <strong className="selection-counter-value">{selectedIds.length}/2</strong>
              {selectedIds.length > 0 && (
                <span className="selection-badges">({selectedIds.join(', ')})</span>
              )}
            </div>

            <button
              type="button"
              className="btn btn--primary"
              disabled={!canSubmit}
              onClick={onSubmitSelection}
            >
              Submit Answer
            </button>
          </div>

          {isPractice && isAnswered && (
            <div
              className={`feedback-banner ${
                feedback.isCorrect
                  ? 'feedback-banner--correct'
                  : feedback.isPartial
                    ? 'feedback-banner--partial'
                    : 'feedback-banner--incorrect'
              }`}
              role="status"
              aria-live="polite"
            >
              <div className="feedback-summary">
                <strong className="feedback-heading">
                  {feedback.timedOut
                    ? `Time Expired — Correct Pair: ${feedback.correctIds.join(' & ')}`
                    : feedback.isCorrect
                      ? 'Correct! Both matching matrices identified.'
                      : feedback.isPartial
                        ? `Partially Correct (1/2) — Counted as Incorrect. Correct Pair: ${feedback.correctIds.join(' & ')}`
                        : `Incorrect (0/2) — Correct Pair: ${feedback.correctIds.join(' & ')}`}
                </strong>
                <span className="feedback-time">
                  {formatResponseTime(feedback.responseTimeMs)}
                </span>
              </div>

              <div className="feedback-actions">
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={handleNext}
                >
                  Next Question
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  aria-expanded={showExplanation}
                  onClick={() => setShowExplanation((prev) => !prev)}
                >
                  {showExplanation ? 'Hide Explanation' : 'Show Explanation'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="inductive-right-col">
          <CandidateMatrices
            questionId={question.id}
            candidates={question.candidates}
            symbolColorMap={question.symbolColorMap}
            selectedIds={selectedIds}
            showFeedback={isPractice && isAnswered}
            highlightCells={highlightCells}
            disabled={isExpired || (isPractice && isAnswered)}
            onToggleCandidate={onToggleCandidate}
          />
        </div>
      </div>

      {isPractice && isAnswered && showExplanation && (
        <InductiveSolution question={question} />
      )}
    </div>
  );
}
