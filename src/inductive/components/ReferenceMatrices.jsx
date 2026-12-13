import React from 'react';
import { Matrix } from './Matrix.jsx';

/**
 * Displays the two 3x3 reference matrices grouped together.
 */
export function ReferenceMatrices({
  references,
  symbolColorMap,
  highlightCells = [],
}) {
  return (
    <section className="inductive-references-panel" aria-label="Reference matrices">
      <div className="inductive-section-header">
        <h2 className="panel-heading">Reference Matrices</h2>
        <span className="inductive-hint-text">Find the rule shared by both</span>
      </div>

      <div className="reference-grid">
        {references.map((matrix, idx) => (
          <div key={idx} className="reference-card">
            <span className="matrix-label">Reference {idx + 1}</span>
            <Matrix
              matrix={matrix}
              symbolColorMap={symbolColorMap}
              highlightCells={highlightCells}
              ariaLabel={`Reference ${idx + 1} 3 by 3 matrix`}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
