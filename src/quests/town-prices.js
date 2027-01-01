// Below so much gold somebody may say "a few coins", and from here on he says the number.
const EXACT_PRICE_FROM = 30;

// ---- a bubble that is said in another way in this town. How it was made: new bubble -> { english, note }. The server sends it along with a
// guest, and the page makes the same bubble again with retell(), because only then it can be translated there.
const retoldBubbles = new Map();

// All the steps to this bubble, the first one first. None when it is said as it is written.
function stepsTo(bubble) {
  const step = retoldBubbles.get(bubble);
  if (!step) return [];
  const earlier = stepsTo(step.english);
  return [...earlier, step];
}

const retell = ({ english, note }) => withNote(english, note);

function withNote(bubble, note) {
  const change = (text, translate) => `${text} ${translate(note)}`;
  const retold = sayDifferently(bubble, change);
  retoldBubbles.set(retold, { english: bubble, note });
  return retold;
}
