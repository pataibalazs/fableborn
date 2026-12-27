// What a guest says, bubble by bubble, and how long it may be. In the cast table " // " stands between two bubbles.
import assert from 'node:assert/strict';

const BETWEEN_BUBBLES = ' // ';
const LONGEST = { onlyOne: 168, oneOfSeveral: 106 }; // letters
const MOST_BUBBLES = 3;

export const bubblesOf = (words) => words.split(BETWEEN_BUBBLES);

export function assertFits(words, name) {
  const bubbles = bubblesOf(words);
  const longest = bubbles.length > 1 ? LONGEST.oneOfSeveral : LONGEST.onlyOne;
  assert.ok(bubbles.length <= MOST_BUBBLES, `${name}: ${bubbles.length} bubbles`);
  bubbles.forEach((bubble) => assert.ok(bubble.length <= longest, `${name}: ${bubble.length} letters: ${bubble}`));
}
