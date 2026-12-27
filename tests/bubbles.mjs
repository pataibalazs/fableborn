// What a guest says, bubble by bubble, and how long it may be. In the cast table " // " stands between two bubbles.
import assert from 'node:assert/strict';

const BETWEEN_BUBBLES = ' // ';
const LONGEST = { onlyOne: 168, oneOfSeveral: 106 }; // letters
const MOST_BUBBLES = 3;

// The game keeps the bubbles of a visit as a list, see src/quests/bubbles.js; words without one are a single text.
export const bubblesOf = ({ words, bubbles }) => bubbles ?? words.split(BETWEEN_BUBBLES);

export function assertFits(visit, name) {
  const bubbles = bubblesOf(visit);
  const longest = bubbles.length > 1 ? LONGEST.oneOfSeveral : LONGEST.onlyOne;
  assert.ok(bubbles.length <= MOST_BUBBLES, `${name}: ${bubbles.length} bubbles`);
  bubbles.forEach((bubble) => assert.ok(bubble.length <= longest, `${name}: ${bubble.length} letters: ${bubble}`));
}
