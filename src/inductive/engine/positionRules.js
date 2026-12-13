import { pickRandom, sampleDistinct } from '../../utils/shuffle.js';
import { MATRIX_GROUPS, equalAtPositions } from './matrixUtils.js';

/**
 * Positional rule categories for Level 1 (Easy — Approach 1):
 * Rows, Columns, Corners, Main Diagonal, and Anti-Diagonal.
 * Every Level 1 rule checks that all elements in the target group are identical.
 */
export const RULE_CATEGORIES = Object.freeze({
  ROWS: 'Row Elements Same',
  COLUMNS: 'Column Elements Same',
  CORNERS: 'Corner Elements Same',
  DIAGONALS: 'Diagonal Elements Same',
});

function buildUniformGroupRule({
  id,
  name,
  category,
  positions,
  explanation,
}) {
  return Object.freeze({
    id,
    name,
    category,
    highlightCells: Object.freeze([...positions]),
    explanation,
    matches: (matrix) => equalAtPositions(matrix, positions),
    generate: (rng, pool) => {
      const [shared, ...noisePool] = sampleDistinct(pool, 6, rng);
      const grid = Array(9).fill(null);
      for (const idx of positions) {
        grid[idx] = shared;
      }
      return grid.map((cell) => (cell === null ? pickRandom(noisePool, rng) : cell));
    },
  });
}

export const POSITION_RULES = Object.freeze([
  // Rows: all three elements in the row are identical
  buildUniformGroupRule({
    id: 'ROW_0_ALL_SAME',
    name: 'Top Row: Same Elements',
    category: 'ROWS',
    positions: MATRIX_GROUPS.rows[0],
    explanation: 'All three symbols in the top row (cells 1–3) are identical.',
  }),
  buildUniformGroupRule({
    id: 'ROW_1_ALL_SAME',
    name: 'Middle Row: Same Elements',
    category: 'ROWS',
    positions: MATRIX_GROUPS.rows[1],
    explanation: 'All three symbols in the middle row (cells 4–6) are identical.',
  }),
  buildUniformGroupRule({
    id: 'ROW_2_ALL_SAME',
    name: 'Bottom Row: Same Elements',
    category: 'ROWS',
    positions: MATRIX_GROUPS.rows[2],
    explanation: 'All three symbols in the bottom row (cells 7–9) are identical.',
  }),

  // Columns: all three elements in the column are identical
  buildUniformGroupRule({
    id: 'COL_0_ALL_SAME',
    name: 'Left Column: Same Elements',
    category: 'COLUMNS',
    positions: MATRIX_GROUPS.columns[0],
    explanation: 'All three symbols in the left column are identical.',
  }),
  buildUniformGroupRule({
    id: 'COL_1_ALL_SAME',
    name: 'Middle Column: Same Elements',
    category: 'COLUMNS',
    positions: MATRIX_GROUPS.columns[1],
    explanation: 'All three symbols in the middle column are identical.',
  }),
  buildUniformGroupRule({
    id: 'COL_2_ALL_SAME',
    name: 'Right Column: Same Elements',
    category: 'COLUMNS',
    positions: MATRIX_GROUPS.columns[2],
    explanation: 'All three symbols in the right column are identical.',
  }),

  // Corners: all four corner elements are identical
  buildUniformGroupRule({
    id: 'CORNERS_ALL_SAME',
    name: 'Corners: Same Elements',
    category: 'CORNERS',
    positions: MATRIX_GROUPS.corners,
    explanation: 'All four corner symbols are identical.',
  }),

  // Diagonals: all three elements on the main diagonal or anti-diagonal are identical
  buildUniformGroupRule({
    id: 'MAIN_DIAG_ALL_SAME',
    name: 'Main Diagonal: Same Elements',
    category: 'DIAGONALS',
    positions: MATRIX_GROUPS.mainDiagonal,
    explanation: 'All three symbols along the main diagonal (top-left to bottom-right) are identical.',
  }),
  buildUniformGroupRule({
    id: 'ANTI_DIAG_ALL_SAME',
    name: 'Anti-Diagonal: Same Elements',
    category: 'DIAGONALS',
    positions: MATRIX_GROUPS.antiDiagonal,
    explanation: 'All three symbols along the anti-diagonal (top-right to bottom-left) are identical.',
  }),
]);

export function getPositionRuleById(id) {
  return POSITION_RULES.find((rule) => rule.id === id) || null;
}
