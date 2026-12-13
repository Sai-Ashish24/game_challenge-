import React, { useEffect, useState } from 'react';
import { SymbolRow } from './SymbolRow.jsx';

/**
 * Interactive step-by-step solution viewer for Practice Mode.
 * Shows forward symbol flow, and for Levels 2 & 4 explains reverse positioning using inverse codes.
 */
export function SolutionViewer({ question }) {
  const { level, solution } = question;
  const {
    methodology,
    fullSwitches,
    stepSequences,
    reverseSteps,
    preUnknownSequence,
    postUnknownSequence,
    correctCodes,
  } = solution;

  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setActiveStepIndex(0);
    setIsPlaying(true);
  }, [question.id]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    if (activeStepIndex >= stepSequences.length - 1) {
      setIsPlaying(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setActiveStepIndex((prev) => Math.min(stepSequences.length - 1, prev + 1));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isPlaying, activeStepIndex, stepSequences.length]);

  const isReverseLevel = level === 2 || level === 4;

  return (
    <section className="solution-viewer" aria-label="Step-by-step solution">
      <div className="solution-header">
        <div>
          <h3 className="solution-title">Step-by-Step Solution</h3>
          <p className="solution-method">Methodology: {methodology}</p>
        </div>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => {
            setActiveStepIndex(0);
            setIsPlaying(true);
          }}
        >
          Replay Flow
        </button>
      </div>

      {/* Interactive animated step progression */}
      <div className="solution-stepper" role="tablist" aria-label="Transformation stages">
        {stepSequences.map((_, idx) => (
          <button
            key={idx}
            type="button"
            role="tab"
            aria-selected={activeStepIndex === idx}
            className={`step-tab ${activeStepIndex === idx ? 'step-tab--active' : ''}`}
            onClick={() => {
              setIsPlaying(false);
              setActiveStepIndex(idx);
            }}
          >
            {idx === 0
              ? 'Input'
              : idx === stepSequences.length - 1
                ? `Output (After S${idx})`
                : `After Switch ${idx}`}
          </button>
        ))}
      </div>

      <div className="solution-stage-preview">
        <div className="solution-stage-meta">
          {activeStepIndex === 0 ? (
            <span>Starting Input Sequence (positions 1–4)</span>
          ) : (
            <span>
              Applied Switch {activeStepIndex}:{' '}
              <strong className="mono-code">{fullSwitches[activeStepIndex - 1]}</strong>
            </span>
          )}
        </div>
        <div key={`${question.id}-step-${activeStepIndex}`} className="solution-animated-row">
          <SymbolRow symbols={stepSequences[activeStepIndex]} showPositions compact />
        </div>
      </div>

      {/* Explicit methodology breakdown */}
      <div className="solution-breakdown">
        {level === 1 && (
          <p className="solution-explanation">
            Number the input symbols 1 to 4 ({preUnknownSequence.map((s, i) => `${i + 1}=${s.name}`).join(', ')}).
            Reading the output order ({postUnknownSequence.map((s) => s.name).join(', ')}) gives code{' '}
            <strong className="mono-code">{correctCodes[0]}</strong>.
          </p>
        )}

        {isReverseLevel && (
          <div className="solution-reverse-box">
            <p className="solution-explanation">
              <strong>Reverse Positioning:</strong> Undo the known bottom switch{reverseSteps.length > 1 ? 'es' : ''} from the Output backward using inverse permutations:
            </p>
            <ul className="reverse-steps-list">
              {reverseSteps.map((step, idx) => (
                <li key={idx}>
                  Reverse switch <strong className="mono-code">{step.code}</strong> (inverse{' '}
                  <strong className="mono-code">{step.inverseCode}</strong>):{' '}
                  {step.before.map((s) => s.name).join(' · ')} →{' '}
                  <strong>{step.after.map((s) => s.name).join(' · ')}</strong>
                </li>
              ))}
            </ul>
            <p className="solution-explanation">
              Comparing Input ({preUnknownSequence.map((s) => s.name).join(' · ')}) to the reconstructed pre-switch sequence ({postUnknownSequence.map((s) => s.name).join(' · ')}) yields{' '}
              <strong className="mono-code">{correctCodes[0]}</strong>.
            </p>
          </div>
        )}

        {level === 3 && (
          <p className="solution-explanation">
            <strong>Forward Positioning:</strong> Apply Switch 1 (
            <strong className="mono-code">{fullSwitches[0]}</strong>) then Switch 2 (
            <strong className="mono-code">{fullSwitches[1]}</strong>) to obtain intermediate sequence{' '}
            <strong>{preUnknownSequence.map((s) => s.name).join(' · ')}</strong>. Transforming that into the Output ({postUnknownSequence.map((s) => s.name).join(' · ')}) requires{' '}
            <strong className="mono-code">{correctCodes[0]}</strong>.
          </p>
        )}

        {level === 5 && (
          <p className="solution-explanation">
            <strong>Combined Deduction:</strong> Switch 1 (<strong className="mono-code">{correctCodes[0]}</strong>) maps Input to{' '}
            <strong>{stepSequences[1].map((s) => s.name).join(' · ')}</strong>, and Switch 2 (
            <strong className="mono-code">{correctCodes[1]}</strong>) maps that intermediate sequence to the final Output.
          </p>
        )}
      </div>
    </section>
  );
}
