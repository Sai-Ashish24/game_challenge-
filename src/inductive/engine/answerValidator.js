/**
 * Evaluates a player's two-candidate selection for an Inductive Logical Thinking question.
 * Selection order does not matter. Both correct candidates are required for full credit.
 *
 * @param {object} question
 * @param {readonly string[]} selectedIds
 */
export function evaluateInductiveAnswer(question, selectedIds) {
  if (!question || !Array.isArray(selectedIds) || selectedIds.length !== 2) {
    throw new Error('Exactly two candidate selections are required for evaluation.');
  }

  const uniqueSelected = Array.from(new Set(selectedIds));
  if (uniqueSelected.length !== 2) {
    throw new Error('Selected candidate IDs must be distinct.');
  }

  const correctSet = new Set(question.correctIds);
  let matchedCount = 0;
  for (const id of uniqueSelected) {
    if (correctSet.has(id)) {
      matchedCount += 1;
    }
  }

  const isCorrect = matchedCount === 2;
  const isPartial = matchedCount === 1;
  const isIncorrect = matchedCount === 0;

  return {
    selectedIds: uniqueSelected,
    correctIds: [...question.correctIds],
    matchedCount,
    isCorrect,
    isPartial,
    isIncorrect,
  };
}
