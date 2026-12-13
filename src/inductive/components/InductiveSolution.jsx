import React from 'react';
import { Matrix } from './Matrix.jsx';
import { getFrequencySignature, getSymbolCounts } from '../engine/matrixUtils.js';
import { SYMBOL_CATALOG } from '../../engine/symbols.js';

const SYMBOL_NAME_MAP = Object.fromEntries(SYMBOL_CATALOG.map((s) => [s.type, s.name]));

/**
 * Detailed post-submission Practice Mode explanation derived from the validated rule
 * and actual matrix contents.
 */
export function InductiveSolution({ question }) {
  const { approach, explanation, references, candidates, highlightCells, symbolColorMap } = question;
  const correctCandidates = candidates.filter((c) => c.isCorrect);
  const incorrectCandidates = candidates.filter((c) => !c.isCorrect);

  return (
    <section className="solution-viewer inductive-solution" aria-label="Inductive puzzle explanation">
      <div className="solution-header">
        <div>
          <h3 className="solution-title">{explanation.ruleTitle}</h3>
          <p className="solution-method">{explanation.approachLabel}</p>
        </div>
      </div>

      <p className="solution-explanation">{explanation.summary}</p>

      {approach === 'positional' && (
        <>
          <div className="inductive-highlight-preview">
            <span className="inductive-sublabel">Highlighted Pattern in References</span>
            <div className="inductive-mini-refs">
              {references.map((refMatrix, idx) => (
                <div key={idx} className="inductive-mini-ref-card">
                  <span className="matrix-label">Ref {idx + 1}</span>
                  <Matrix
                    matrix={refMatrix}
                    symbolColorMap={symbolColorMap}
                    highlightCells={highlightCells}
                    size="sm"
                    ariaLabel={`Reference ${idx + 1} highlighted cells`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="inductive-failures-box">
            <strong className="inductive-sublabel">Why the Correct Matrices Match:</strong>
            <ul className="reverse-steps-list">
              {correctCandidates.map((cand) => (
                <li key={cand.id}>
                  <strong>Candidate {cand.label}:</strong>{' '}
                  {explanation.candidateAnalyses?.[cand.id] || 'Matches the positional rule.'}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {approach === 'frequency' && (
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Symbol frequency comparison">
          <table className="analytics-table">
            <caption>Sorted shape frequency signatures per matrix</caption>
            <thead>
              <tr>
                <th scope="col">Matrix</th>
                <th scope="col">Sorted Signature</th>
                <th scope="col">Symbol Counts</th>
              </tr>
            </thead>
            <tbody>
              {references.map((m, idx) => {
                const counts = getSymbolCounts(m);
                const sig = getFrequencySignature(m).join(', ');
                return (
                  <tr key={`ref-${idx}`}>
                    <th scope="row">Reference {idx + 1}</th>
                    <td className="mono-code">({sig})</td>
                    <td>{counts.map((c) => `${c.count}× ${SYMBOL_NAME_MAP[c.symbol] || c.symbol}`).join(', ')}</td>
                  </tr>
                );
              })}
              {candidates.map((cand) => {
                const counts = getSymbolCounts(cand.matrix);
                const sig = getFrequencySignature(cand.matrix).join(', ');
                return (
                  <tr key={cand.id} className={cand.isCorrect ? 'row-highlight' : ''}>
                    <th scope="row">
                      Candidate {cand.label} ({cand.isCorrect ? 'Exact Match' : 'Mismatch'})
                    </th>
                    <td className="mono-code">({sig})</td>
                    <td>{counts.map((c) => `${c.count}× ${SYMBOL_NAME_MAP[c.symbol] || c.symbol}`).join(', ')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="inductive-failures-box">
        <strong className="inductive-sublabel">Why the Other Candidates Fail:</strong>
        <ul className="reverse-steps-list">
          {incorrectCandidates.map((cand) => (
            <li key={cand.id}>
              <strong>Candidate {cand.label}:</strong>{' '}
              {explanation.candidateAnalyses?.[cand.id] || cand.failureReason}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
