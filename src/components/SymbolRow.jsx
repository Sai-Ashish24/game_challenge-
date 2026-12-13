import React from 'react';
import { SymbolIcon } from './Symbol.jsx';

/**
 * Displays a crisp horizontal row of 4 geometric symbols.
 * Position numbers (1-4) render cleanly in an aligned header strip above the tiles.
 */
export function SymbolRow({
  symbols,
  label,
  showPositions = false,
  compact = false,
  highlightedIndex = null,
}) {
  return (
    <div className={`symbol-row-wrapper ${compact ? 'symbol-row-wrapper--compact' : ''}`}>
      {label && <span className="symbol-row-label">{label}</span>}

      {showPositions && (
        <div
          className={`symbol-pos-strip ${compact ? 'symbol-pos-strip--compact' : ''}`}
          aria-hidden="true"
        >
          {[1, 2, 3, 4].map((num) => (
            <span key={num} className="symbol-pos-num">
              {num}
            </span>
          ))}
        </div>
      )}

      <div
        className={`symbol-row ${compact ? 'symbol-row--compact' : ''}`}
        role="group"
        aria-label={label ? `${label}: ${symbols.map((s) => s.name).join(', ')}` : 'Symbol sequence'}
      >
        {symbols.map((symbol, index) => (
          <div
            key={`${symbol.id}-${index}`}
            className={`symbol-tile ${compact ? 'symbol-tile--compact' : ''} ${
              highlightedIndex === index ? 'symbol-tile--highlighted' : ''
            }`}
            title={symbol.name}
          >
            <SymbolIcon
              type={symbol.type}
              color={symbol.cssColor ?? symbol.color}
              name={`${symbol.name} at position ${index + 1}`}
              size={compact ? 30 : 38}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
