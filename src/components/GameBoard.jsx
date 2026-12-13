import React, { useEffect, useState } from 'react';
import { SwitchChain } from './SwitchChain.jsx';
import { AnswerOptions } from './AnswerOptions.jsx';
import { SolutionViewer } from './SolutionViewer.jsx';
import { formatResponseTime } from '../utils/statistics.js';

/**
 * Centered unified Switch Challenge assessment stage.
 * Expands cleanly into a side-by-side workspace when Step-by-Step Solution is opened in Practice Mode.
 */
export function GameBoard({
  mode,
  question,
  feedback,
  isExpired = false,
  onSelectOption,
  onNextQuestion,
  onRetryQuestion,
}) {
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    setShowSolution(false);
  }, [question.id]);

  const isPractice = mode === 'practice';
  const isAnswered = Boolean(feedback);
  const optionsDisabled = isExpired || (isPractice && isAnswered);

  const revealedSwitches =
    isPractice && isAnswered ? question.solution.fullSwitches : null;

  const handleNext = () => {
    setShowSolution(false);
    onNextQuestion();
  };

  const handleRetry = () => {
    setShowSolution(false);
    onRetryQuestion();
  };

  const solutionOpen = isPractice && isAnswered && showSolution;

  return (
    <div className={`game-workspace ${solutionOpen ? 'game-workspace--split' : ''}`}>
      <div className="puzzle-stage-card">
        <SwitchChain
          inputSequence={question.inputSequence}
          outputSequence={question.outputSequence}
          visibleSwitches={question.visibleSwitches}
          unknownIndices={question.unknownIndices}
          revealedSwitches={revealedSwitches}
          showPositions
        />

        <div className="stage-divider" aria-hidden="true" />

        <AnswerOptions
          questionId={question.id}
          options={question.options}
          isPaired={question.levelMeta.isPaired}
          selectedOptionId={feedback?.selectedOptionId ?? null}
          correctOptionId={question.correctOptionId}
          showFeedback={isPractice && isAnswered}
          disabled={optionsDisabled}
          onSelect={onSelectOption}
        />

        {isPractice && isAnswered && (
          <div
            className={`feedback-banner ${
              feedback.isCorrect
                ? 'feedback-banner--correct'
                : 'feedback-banner--incorrect'
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="feedback-summary">
              <strong className="feedback-heading">
                {feedback.timedOut
                  ? 'Time Expired'
                  : feedback.isCorrect
                    ? 'Correct!'
                    : `Incorrect — Correct Answer is Option ${feedback.correctOptionId}`}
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
                className="btn btn--outline btn--sm"
                onClick={handleRetry}
              >
                Retry
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                aria-expanded={showSolution}
                onClick={() => setShowSolution((prev) => !prev)}
              >
                {showSolution ? 'Hide Solution' : 'Step-by-Step Solution'}
              </button>
            </div>
          </div>
        )}
      </div>

      {solutionOpen && (
        <aside className="solution-drawer" aria-label="Detailed solution explanation">
          <SolutionViewer question={question} />
        </aside>
      )}
    </div>
  );
}
