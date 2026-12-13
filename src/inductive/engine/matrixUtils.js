/**
 * Reusable 3x3 matrix cell groups and relational predicates.
 * Matrix indexes:
 * 0 1 2
 * 3 4 5
 * 6 7 8
 */
export const MATRIX_GROUPS = Object.freeze({
  rows: Object.freeze([
    Object.freeze([0, 1, 2]),
    Object.freeze([3, 4, 5]),
    Object.freeze([6, 7, 8]),
  ]),
  columns: Object.freeze([
    Object.freeze([0, 3, 6]),
    Object.freeze([1, 4, 7]),
    Object.freeze([2, 5, 8]),
  ]),
  corners: Object.freeze([0, 2, 6, 8]),
  mainDiagonal: Object.freeze([0, 4, 8]),
  antiDiagonal: Object.freeze([2, 4, 6]),
});

export function assertValidMatrix(matrix, context = 'matrix') {
  if (!Array.isArray(matrix) || matrix.length !== 9) {
    throw new Error(`Invalid matrix size (${context}): expected 9 cells.`);
  }
}

/**
 * Picks values from a matrix at the specified cell indexes.
 *
 * @param {readonly string[]} matrix
 * @param {readonly number[]} positions
 * @returns {string[]}
 */
export function getValuesAt(matrix, positions) {
  assertValidMatrix(matrix);
  return positions.map((idx) => matrix[idx]);
}

/**
 * Returns true if all provided values are identical (and non-empty).
 *
 * @param {readonly unknown[]} values
 * @returns {boolean}
 */
export function allSame(values) {
  if (!Array.isArray(values) || values.length === 0) return false;
  const first = values[0];
  return values.every((val) => val === first);
}

/**
 * Returns true if all provided values are mutually distinct.
 *
 * @param {readonly unknown[]} values
 * @returns {boolean}
 */
export function allDifferent(values) {
  if (!Array.isArray(values) || values.length === 0) return false;
  return new Set(values).size === values.length;
}

/**
 * Counts distinct items in an array.
 *
 * @param {readonly unknown[]} values
 * @returns {number}
 */
export function countDistinct(values) {
  return new Set(values).size;
}

/**
 * Returns true if all cells at `positions` inside `matrix` hold the same symbol.
 *
 * @param {readonly string[]} matrix
 * @param {readonly number[]} positions
 * @returns {boolean}
 */
export function equalAtPositions(matrix, positions) {
  return allSame(getValuesAt(matrix, positions));
}

/**
 * Normalizes shape identities according to first occurrence:
 * e.g. ['circle', 'triangle', 'circle'] -> '0,1,0'
 *
 * @param {readonly unknown[]} values
 * @returns {string}
 */
export function getEqualitySignature(values) {
  const indexMap = new Map();
  let nextId = 0;
  const encoded = [];

  for (const val of values) {
    if (!indexMap.has(val)) {
      indexMap.set(val, nextId);
      nextId += 1;
    }
    encoded.push(indexMap.get(val));
  }

  return encoded.join(',');
}

/**
 * Compares two rows (0..2) in a 3x3 matrix by symbolic equality signature
 * or exact symbol identity.
 *
 * @param {readonly string[]} matrix
 * @param {number} rowA
 * @param {number} rowB
 * @param {'signature' | 'exact'} [mode='signature']
 * @returns {boolean}
 */
export function compareRows(matrix, rowA, rowB, mode = 'signature') {
  const valsA = getValuesAt(matrix, MATRIX_GROUPS.rows[rowA]);
  const valsB = getValuesAt(matrix, MATRIX_GROUPS.rows[rowB]);
  if (mode === 'exact') {
    return valsA.every((val, idx) => val === valsB[idx]);
  }
  return getEqualitySignature(valsA) === getEqualitySignature(valsB);
}

/**
 * Compares two columns (0..2) in a 3x3 matrix by symbolic equality signature
 * or exact symbol identity.
 *
 * @param {readonly string[]} matrix
 * @param {number} colA
 * @param {number} colB
 * @param {'signature' | 'exact'} [mode='signature']
 * @returns {boolean}
 */
export function compareColumns(matrix, colA, colB, mode = 'signature') {
  const valsA = getValuesAt(matrix, MATRIX_GROUPS.columns[colA]);
  const valsB = getValuesAt(matrix, MATRIX_GROUPS.columns[colB]);
  if (mode === 'exact') {
    return valsA.every((val, idx) => val === valsB[idx]);
  }
  return getEqualitySignature(valsA) === getEqualitySignature(valsB);
}

/**
 * Computes the sorted frequency distribution of symbols in a 9-cell matrix,
 * independent of specific symbol identities.
 * Throws if matrix size !== 9.
 *
 * @param {readonly string[]} matrix
 * @returns {number[]}
 */
export function getFrequencySignature(matrix) {
  if (!Array.isArray(matrix) || matrix.length !== 9) {
    throw new Error('Invalid matrix size');
  }

  const counts = new Map();
  for (const symbol of matrix) {
    counts.set(symbol, (counts.get(symbol) || 0) + 1);
  }

  return [...counts.values()].sort((a, b) => a - b);
}

/**
 * Compares two sorted frequency signature arrays using exact array equality.
 *
 * @param {readonly number[]} sigA
 * @param {readonly number[]} sigB
 * @returns {boolean}
 */
export function frequencySignaturesEqual(sigA, sigB) {
  if (!Array.isArray(sigA) || !Array.isArray(sigB) || sigA.length !== sigB.length) {
    return false;
  }
  for (let i = 0; i < sigA.length; i += 1) {
    if (sigA[i] !== sigB[i]) return false;
  }
  return true;
}

/**
 * Computes per-symbol counts sorted descending by count for explanation tables.
 *
 * @param {readonly string[]} matrix
 * @returns {Array<{ symbol: string, count: number }>}
 */
export function getSymbolCounts(matrix) {
  assertValidMatrix(matrix);
  const counts = new Map();
  for (const symbol of matrix) {
    counts.set(symbol, (counts.get(symbol) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([symbol, count]) => ({ symbol, count }))
    .sort((a, b) => b.count - a.count || a.symbol.localeCompare(b.symbol));
}

/**
 * Checks whether two 3x3 matrices are cell-for-cell identical.
 *
 * @param {readonly string[]} a
 * @param {readonly string[]} b
 * @returns {boolean}
 */
export function matricesEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== 9 || b.length !== 9) {
    return false;
  }
  for (let i = 0; i < 9; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
