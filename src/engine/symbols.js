import { fisherYatesShuffle, sampleDistinct } from '../utils/shuffle.js';

/**
 * Curated accessible color palette with high contrast (>= 4.5:1) in both light and dark modes.
 * Colors supplement shape identity; shapes remain fully distinguishable without color.
 */
export const SYMBOL_COLOR_PALETTE = Object.freeze([
  { id: 'cobalt', hex: '#1D4ED8', cssColor: 'var(--sym-cobalt, #1D4ED8)', name: 'Cobalt Blue' },
  { id: 'crimson', hex: '#B91C1C', cssColor: 'var(--sym-crimson, #B91C1C)', name: 'Crimson Red' },
  { id: 'emerald', hex: '#047857', cssColor: 'var(--sym-emerald, #047857)', name: 'Emerald Green' },
  { id: 'amber', hex: '#B45309', cssColor: 'var(--sym-amber, #B45309)', name: 'Deep Amber' },
  { id: 'violet', hex: '#6D28D9', cssColor: 'var(--sym-violet, #6D28D9)', name: 'Royal Violet' },
  { id: 'teal', hex: '#0F766E', cssColor: 'var(--sym-teal, #0F766E)', name: 'Ocean Teal' },
  { id: 'magenta', hex: '#BE185D', cssColor: 'var(--sym-magenta, #BE185D)', name: 'Berry Magenta' },
  { id: 'slate', hex: '#1E293B', cssColor: 'var(--sym-slate, #1E293B)', name: 'Slate Ink' },
]);

/**
 * Ten visually distinct geometric symbols required for Switch Challenge puzzles.
 */
export const SYMBOL_CATALOG = Object.freeze([
  { type: 'triangle', name: 'Triangle', shortName: 'Tri' },
  { type: 'circle', name: 'Circle', shortName: 'Cir' },
  { type: 'square', name: 'Square', shortName: 'Sqr' },
  { type: 'diamond', name: 'Diamond', shortName: 'Dia' },
  { type: 'star', name: 'Star', shortName: 'Str' },
  { type: 'pentagon', name: 'Pentagon', shortName: 'Pnt' },
  { type: 'hexagon', name: 'Hexagon', shortName: 'Hex' },
  { type: 'cross', name: 'Cross', shortName: 'Crs' },
  { type: 'octagon', name: 'Octagon', shortName: 'Oct' },
  { type: 'crescent', name: 'Crescent', shortName: 'Cre' },
]);

/**
 * Generates a randomized 4-symbol input sequence with distinct geometric shapes
 * and distinct accessible colors.
 *
 * @param {() => number} [rng=Math.random]
 * @returns {Array<{id: string, type: string, name: string, shortName: string, color: string, colorName: string}>}
 */
export function generateRandomInputSequence(rng = Math.random) {
  const chosenShapes = sampleDistinct(SYMBOL_CATALOG, 4, rng);
  const shuffledShapes = fisherYatesShuffle(chosenShapes, rng);
  const chosenColors = sampleDistinct(SYMBOL_COLOR_PALETTE, 4, rng);

  return shuffledShapes.map((shape, index) => ({
    id: `${shape.type}-${index}-${chosenColors[index].id}`,
    type: shape.type,
    name: shape.name,
    shortName: shape.shortName,
    color: chosenColors[index].hex,
    cssColor: chosenColors[index].cssColor,
    colorName: chosenColors[index].name,
  }));
}
