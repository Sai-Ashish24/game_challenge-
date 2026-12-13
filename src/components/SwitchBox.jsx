import React from 'react';

/**
 * Sleek precision operator box representing a single permutation switch.
 */
export function SwitchBox({
  code,
  switchNumber,
  isUnknown = false,
  revealedCode = null,
  status = 'default',
  totalSwitches = 1,
}) {
  const displayCode = code ?? revealedCode;
  const isSolvedReveal = isUnknown && Boolean(revealedCode);
  const digits = displayCode ? displayCode.split('') : ['?', '?', '?', '?'];

  const stateClass = isSolvedReveal
    ? 'switch-box--revealed'
    : isUnknown
      ? 'switch-box--unknown'
      : 'switch-box--known';

  const activeClass = status === 'active' ? 'switch-box--active' : '';
  const switchLabel = totalSwitches > 1 ? `Switch ${switchNumber}` : 'Switch';

  return (
    <div
      className={`switch-box ${stateClass} ${activeClass}`}
      aria-label={
        displayCode
          ? `${switchLabel}: code ${displayCode}`
          : `${switchLabel}: unknown code`
      }
    >
      <span className="switch-box-tag">
        {totalSwitches > 1 ? `S${switchNumber}` : 'SW'}
      </span>

      <div className="switch-digits" aria-hidden="true">
        {digits.map((digit, idx) => (
          <span key={idx} className="switch-digit">
            {digit}
          </span>
        ))}
      </div>

      <span className="switch-box-state">
        {isSolvedReveal ? 'Solved' : isUnknown ? 'Target' : 'Given'}
      </span>
    </div>
  );
}
