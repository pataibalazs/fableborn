// The Horrible Beast is two children behind a painted board. But one time in three it is the real one: it says the same, only nobody
// whispers behind it, and it looks alive: heavy, on its fists, and with no wood around it. It really eats people when it gets no gold.
const REAL_BEAST = {
  guest: 'horrible-beast',
  chance: 1 / 3,
  leastPeople: 30, // a small village never meets it
  carries: 'real', // the name of its look, see lookOf() in guest-book.js
  ifRefused: 'p-10%p h-5:10', // see amounts.js
  thanks: 'GOOD. Then nobody gets eaten today.',
  sorry: 'You thought that I was made of wood? Now *I am going to eat*!',
};

const isRealBeast = ({ id, carries }) => id === REAL_BEAST.guest && carries === REAL_BEAST.carries;

const isTimeForRealBeast = ({ people = 0 }) => people >= REAL_BEAST.leastPeople && Math.random() < REAL_BEAST.chance;

// The children always whisper something at the end, in brackets.
const WHISPER = / \([^()]*\)$/;
const withoutWhisper = (words) => words.replace(WHISPER, '');

// The visit of the children, said by the real one.
function asRealBeast(visit) {
  const { carries, ifRefused, thanks, sorry } = REAL_BEAST;
  const words = withoutWhisper(visit.said.words);
  const bubbles = visit.said.bubbles.map(withoutWhisper);
  const said = { words, bubbles, thanks, sorry };
  const plan = { ...visit.plan, changeIfRefused: readAmounts(ifRefused) };
  const numbers = visitNow({ plan, said }, USUAL_VILLAGE, MIDDLE_CHANCE);
  return { ...visit, plan, said, ...numbers, carries };
}
