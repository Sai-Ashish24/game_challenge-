import React from 'react';

/**
 * Symmetrical 3-column horizontal answer selection dock (Options A, B, C).
 */
export function AnswerOptions({
  questionId,
  options,
  isPaired,
  selectedOptionId = null,
  correctOptionId = null,
  showFeedback = false,
  disabled = false,
  onSelect,
}) {
  return (
    <div className="answer-options-panel">
      <div className="answer-options-header">
        <span className="panel-heading">
          Choose the Missing Switch{isPaired ? ' Combination' : ' Code'}
        </span>
        <span className="keyboard-hint">Keys A · B · C</span>
      </div>

      <div
        className={`answer-options-grid ${isPaired ? 'answer-options-grid--paired' : ''}`}
        role="group"
        aria-label="Answer choices"
      >
        {options.map((option) => {
          const isSelected = selectedOptionId === option.id;
          const isCorrectChoice = showFeedback && option.id === correctOptionId;
          const isWrongSelection = showFeedback && isSelected && option.id !== correctOptionId;

          let stateClass = '';
          if (isCorrectChoice) stateClass = 'answer-btn--correct';
          else if (isWrongSelection) stateClass = 'answer-btn--incorrect';
          else if (isSelected) stateClass = 'answer-btn--selected';

          const accessibleCodeText = isPaired
            ? `Switch 1 ${option.codes[0]}, then Switch 2 ${option.codes[1]}`
            : option.codes[0];

          return (
            <button
              key={`${questionId || 'q'}-${option.id}`}
              type="button"
              className={`answer-btn ${isPaired ? 'answer-btn--paired' : ''} ${stateClass}`}
              disabled={disabled}
              aria-pressed={isSelected}
              aria-label={`Option ${option.label}: ${accessibleCodeText}`}
              onClick={() => onSelect(option.id)}
            >
              <div className="answer-btn-top">
                <span className="answer-key-badge" aria-hidden="true">
                  {option.label}
                </span>
                {showFeedback && isCorrectChoice && (
                  <span className="answer-status-tag answer-status-tag--correct">Correct</span>
                )}
                {showFeedback && isWrongSelection && (
                  <span className="answer-status-tag answer-status-tag--incorrect">Incorrect</span>
                )}
              </div>

              {!isPaired ? (
                <div className="answer-code-single" aria-hidden="true">
                  {option.codes[0].split('').map((digit, i) => (
                    <span key={i} className="answer-digit-pill">
                      {digit}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="answer-code-pair" aria-hidden="true">
                  <div className="pair-row">
                    <span className="pair-step-label">1st</span>
                    <span className="pair-digits">
                      {option.codes[0].split('').map((digit, i) => (
                        <span key={i} className="answer-digit-pill answer-digit-pill--sm">
                          {digit}
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="pair-row">
                    <span className="pair-step-label">2nd</span>
                    <span className="pair-digits">
                      {option.codes[1].split('').map((digit, i) => (
                        <span key={i} className="answer-digit-pill answer-digit-pill--sm">
                          {digit}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
