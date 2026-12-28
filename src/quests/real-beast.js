// The Horrible Beast is two children behind a painted board. Whoever has sent them away twice meets the real one once: it says the
// same, but nobody whispers behind it, and it looks alive: heavy, on its fists, and with no wood around it. It really eats people when it gets
// no gold.
const REAL_BEAST = {
  isWaiting: true, // finished, but for a later version, like WAITING_STORIES in late/late-stories.js
  guest: 'horrible-beast',
  comesAfter: 2, // refusals
  leastPeople: 30, // a small village never meets it, and neither does a king who could not pay
  carries: 'real', // the name of its look, see lookOf() in guest-book.js
  eats: { share: 0.2, least: 2 },
  sadness: { happiness: -5 }, // in a small town, see sadnessOfAttack()
  thanks: 'GOOD. Then nobody gets eaten today.',
  sorry: 'You thought that I was made of wood? Now *I am going to eat*!',
  restDays: 12, // before the children dare to come again
};

const isRealBeast = ({ id, carries }) => id === REAL_BEAST.guest && carries === REAL_BEAST.carries;

// "past" is what the planner remembers about the guest. "beast" is not there at first, then 'comes', and at last 'was here'.
// "price" is what it would cost him today.
function isTimeForRealBeast(past, { people = 0, gold = 0 }, price) {
  const { comesAfter, leastPeople, isWaiting } = REAL_BEAST;
  if (isWaiting) return false;
  const { refused = 0, beast } = past;
  return beast === undefined && refused >= comesAfter && people >= leastPeople && gold >= price;
}

// The children always whisper something at the end, in brackets.
const WHISPER = / \([^()]*\)$/;
const withoutWhisper = (words) => words.replace(WHISPER, '');

// The visit of the children, said by the real one.
function asRealBeast(visit) {
  const { carries, eats, sadness, thanks, sorry } = REAL_BEAST;
  const words = withoutWhisper(visit.words);
  const said = visit.bubbles ? { words, bubbles: visit.bubbles.map(withoutWhisper) } : { words };
  return { ...visit, ...said, carries, eats, thanks, sorry, changeIfRefused: { ...sadness } };
}
