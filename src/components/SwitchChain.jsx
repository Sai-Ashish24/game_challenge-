import React from 'react';
import { SymbolRow } from './SymbolRow.jsx';
import { SwitchBox } from './SwitchBox.jsx';

function ChainConnector() {
  return (
    <div className="chain-connector" aria-hidden="true">
      <svg width="20" height="18" viewBox="0 0 20 18" fill="none">
        <line x1="10" y1="0" x2="10" y2="14" stroke="currentColor" strokeWidth="1.75" />
        <polyline
          points="5.5,10 10,15 14.5,10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/**
 * Centered vertical Switch Challenge pipeline:
 * Input Row -> [Switch 1 -> ... -> Switch N] -> Output Row.
 */
export function SwitchChain({
  inputSequence,
  outputSequence,
  visibleSwitches,
  unknownIndices,
  revealedSwitches = null,
  showPositions = true,
}) {
  return (
    <section className="switch-chain-stage" aria-label="Puzzle transformation chain">
      <SymbolRow
        symbols={inputSequence}
        label="Input Sequence"
        showPositions={showPositions}
      />

      <div className="switch-pipeline">
        {visibleSwitches.map((code, idx) => {
          const isUnknown = unknownIndices.includes(idx);
          const revealedCode =
            isUnknown && revealedSwitches ? revealedSwitches[idx] : null;

          return (
            <React.Fragment key={`switch-stage-${idx}`}>
              <ChainConnector />
              <SwitchBox
                code={code}
                switchNumber={idx + 1}
                isUnknown={isUnknown}
                revealedCode={revealedCode}
                totalSwitches={visibleSwitches.length}
              />
            </React.Fragment>
          );
        })}
        <ChainConnector />
      </div>

      <SymbolRow
        symbols={outputSequence}
        label="Output Sequence"
        showPositions={false}
      />
    </section>
  );
}
