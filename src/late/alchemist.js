// Al Kemist wants to make gold out of wood. Only smoke comes out. The hints: his coat is full
// of patches, and it has "almost" worked.
const ALCHEMIST = 'late-alchemist';
const ALCHEMIST_RULES = {
  peopleFrom: 200,
  takes: 'g-15%g(50:50:100:150:200) w-40:40:60:80:100', // see quests/amounts.js
};

const ALCHEMIST_WORDS = {
  name: 'Al Kemist',
  words: 'I make gold out of wood, Your Majesty! {gold} gold and {wood} wood go into my kettle, and this evening your treasury is full. Last time it almost worked. Shall I begin?',
  thanks: 'Then I light the fire. Please open a window!',
  sorry: 'What a pity. Then I go home and mend my coat.',
  smoke: 'The gold and the wood are only smoke now. Al Kemist is gone, too.',
};

const priceOfAlchemist = (amounts) => changeOfText(ALCHEMIST_RULES.takes, amounts);

function isWorthAVisit(amounts) {
  const price = priceOfAlchemist(amounts);
  return amounts.people >= ALCHEMIST_RULES.peopleFrom && hasEnoughFor(price, amounts);
}

addLateVisitor(ALCHEMIST, { name: ALCHEMIST_WORDS.name, voice: { voice: 'ambrose', tone: 3 }, look: lateLook('alchemist') });
addLateStory({
  id: 'alchemist',
  face: ALCHEMIST,
  isQuest: false,
  most: { price: 200 }, // whoever has more gold pays a share of it, so nobody falls deeper into debt by it
  restDays: restOfStory('alchemist'),
  words: ALCHEMIST_WORDS,
  isReady: ({ amounts }) => isWorthAVisit(amounts),
  begin: () => ({ isBurning: false }),
  visitorsOf: ({ amounts }) => (isWorthAVisit(amounts) ? [ALCHEMIST] : []),
  requestOf({ amounts }) {
    const change = priceOfAlchemist(amounts);
    const { words, thanks, sorry } = ALCHEMIST_WORDS;
    return { words: filled(words, numbersOf(change)), thanks, sorry, change, changeIfRefused: {} };
  },
  answer: ({ accepted }) => (accepted ? { isBurning: true } : null),
  evening({ own }) {
    if (!own.isBurning) return null;
    return { own: null, look: ALCHEMIST, title: ALCHEMIST_WORDS.name, line: ALCHEMIST_WORDS.smoke, picture: 'alchemist-bad' };
  },
});
