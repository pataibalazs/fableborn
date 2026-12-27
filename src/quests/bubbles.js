// What a guest says before the king decides. It can be several speech bubbles, one after the other: in the tables of the guests
// " // " stands between them. Each table is read once with spokenWords(), and nobody else ever sees that sign.
const NEXT_BUBBLE = ' // ';

// bubbles: each one is shown alone, and has a translation of its own; words: all of them in one line, for everybody who only
// wants to know what is asked
function spokenWords(text) {
  const bubbles = text.split(NEXT_BUBBLE).map((bubble) => bubble.trim());
  const words = bubbles.join(' ');
  return { words, bubbles };
}

// Whoever does not come from a table, like a villager of an older kingdom, has only his words.
const bubblesOf = ({ words, bubbles }) => bubbles ?? spokenWords(words).bubbles;
