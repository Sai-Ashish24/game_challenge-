import React from 'react';
import { SymbolIcon } from '../../components/Symbol.jsx';
import { SYMBOL_CATALOG } from '../../engine/symbols.js';

const SYMBOL_NAME_MAP = Object.fromEntries(SYMBOL_CATALOG.map((s) => [s.type, s.name]));

/**
 * Renders a 3x3 matrix of 9 crisp, unstretched geometric SVG symbols.
 * Supports highlighting specific cell indexes (0..8) during Practice explanations.
 */
export function Matrix({
  matrix,
  symbolColorMap,
  highlightCells = [],
  size = 'md', // 'sm' | 'md'
  ariaLabel,
}) {
  const highlightSet = new Set(highlightCells);
  const iconSize = size === 'sm' ? 20 : 28;

  return (
    <div
      className={`inductive-matrix inductive-matrix--${size}`}
      role="img"
      aria-label={ariaLabel || `3 by 3 matrix containing ${matrix.map((s) => SYMBOL_NAME_MAP[s] || s).join(', ')}`}
    >
      {matrix.map((symbolType, idx) => {
        const colorEntry = symbolColorMap?.[symbolType];
        const color = colorEntry?.cssColor ?? colorEntry?.hex ?? 'var(--sym-cobalt)';
        const isHighlighted = highlightSet.has(idx);

        return (
          <div
            key={idx}
            className={`matrix-cell ${isHighlighted ? 'matrix-cell--highlighted' : ''}`}
            title={SYMBOL_NAME_MAP[symbolType] || symbolType}
          >
            <SymbolIcon
              type={symbolType}
              color={color}
              name={SYMBOL_NAME_MAP[symbolType] || symbolType}
              size={iconSize}
              decorative
            />
          </div>
        );
      })}
    </div>
  );
}
