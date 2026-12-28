// Al Kemist wants to make gold out of wood. He comes when there is a lot of it, and only smoke comes out. The hints: his coat is full
// of patches, and it has "almost" worked.
const ALCHEMIST = 'late-alchemist';
const ALCHEMIST_RULES = { price: { gold: 200, wood: 60 }, least: { gold: 700, wood: 90 }, restDays: 40 };

const ALCHEMIST_WORDS = {
  name: 'Al Kemist',
  words: 'I make gold out of wood, Your Majesty! {gold} gold and {wood} wood go into my kettle, and this evening your treasury is full. Last time it almost worked. Shall I begin?',
  thanks: 'Then I light the fire. Please open a window!',
  sorry: 'What a pity. Then I go home and mend my coat.',
  smoke: 'The gold and the wood are only smoke now. Al Kemist is gone, too.',
};

addLateVisitor(ALCHEMIST, { name: ALCHEMIST_WORDS.name, voice: { voice: 'ambrose', tone: 3 }, look: lateLook('alchemist') });
addLateStory({
  id: 'alchemist',
  face: ALCHEMIST,
  isQuest: false,
  most: { price: ALCHEMIST_RULES.price.gold },
  restDays: ALCHEMIST_RULES.restDays,
  words: ALCHEMIST_WORDS,
  isReady({ amounts }) {
    const { gold, wood } = ALCHEMIST_RULES.least;
    return amounts.gold > gold && amounts.wood >= wood;
  },
  begin: () => ({ isBurning: false }),
  visitorsOf: () => [ALCHEMIST],
  requestOf() {
    const { gold, wood } = ALCHEMIST_RULES.price;
    const { words, thanks, sorry } = ALCHEMIST_WORDS;
    return { words: filled(words, { gold, wood }), thanks, sorry, change: { gold: -gold, wood: -wood }, changeIfRefused: {} };
  },
  answer: ({ accepted }) => (accepted ? { isBurning: true } : null),
  evening({ own }) {
    if (!own.isBurning) return null;
    return { own: null, look: ALCHEMIST, title: ALCHEMIST_WORDS.name, line: ALCHEMIST_WORDS.smoke, picture: 'alchemist-bad' };
  },
});
