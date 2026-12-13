import React from 'react';

/**
 * Renders one of the 10 crisp, high-contrast geometric SVG symbols.
 * Proportions and stroke weights are calibrated for rapid visual recognition.
 */
export function SymbolIcon({ type, color = '#1D4ED8', name, size = 38, decorative = false }) {
  const ariaProps = decorative
    ? { 'aria-hidden': true }
    : { role: 'img', 'aria-label': name || type };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="symbol-svg"
      {...ariaProps}
    >
      {!decorative && <title>{name || type}</title>}
      {renderGeometry(type, color)}
    </svg>
  );
}

function renderGeometry(type, color) {
  switch (type) {
    case 'triangle':
      return (
        <polygon
          points="32,10 55,51 9,51"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    case 'circle':
      return (
        <circle
          cx="32"
          cy="32"
          r="21"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
        />
      );

    case 'square':
      return (
        <rect
          x="12"
          y="12"
          width="40"
          height="40"
          rx="5"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
        />
      );

    case 'diamond':
      return (
        <polygon
          points="32,8 56,32 32,56 8,32"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    case 'star':
      return (
        <polygon
          points="32,8 39,22.8 55.5,25 43.4,36.5 46.4,53 32,45 17.6,53 20.6,36.5 8.5,25 25,22.8"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    case 'pentagon':
      return (
        <polygon
          points="32,9 54.5,25.5 46,52 18,52 9.5,25.5"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    case 'hexagon':
      return (
        <polygon
          points="32,8 53,20 53,44 32,56 11,44 11,20"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    case 'cross':
      return (
        <path
          d="M25 10 H39 V25 H54 V39 H39 V54 H25 V39 H10 V25 H25 Z"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    case 'octagon':
      return (
        <polygon
          points="22,10 42,10 54,22 54,42 42,54 22,54 10,42 10,22"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    case 'crescent':
      return (
        <path
          d="M39 11 C25 11 14 20.5 14 32 C14 43.5 25 53 39 53 C43.5 53 47.6 51.8 51 49.6 C42 48.2 35 40.8 35 32 C35 23.2 42 15.8 51 14.4 C47.6 12.2 43.5 11 39 11 Z"
          fill={color}
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );

    default:
      return <circle cx="32" cy="32" r="20" fill={color} />;
  }
}
