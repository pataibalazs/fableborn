// Al Kemist wants to make gold out of wood. He comes when there is a lot of it, and only smoke comes out. The hints: his coat is full
// of patches, and it has "almost" worked.
const ALCHEMIST = 'late-alchemist';
const ALCHEMIST_RULES = {
  goldShare: 0.15, leastGold: 200, // what he takes
  woodShare: 0.4, leastWood: 100,
  comesFrom: { gold: 700, wood: 150 },
  restDays: 40,
};

const ALCHEMIST_WORDS = {
  name: 'Al Kemist',
  words: 'I make gold out of wood, Your Majesty! {gold} gold and {wood} wood go into my kettle, and this evening your treasury is full. Last time it almost worked. Shall I begin?',
  thanks: 'Then I light the fire. Please open a window!',
  sorry: 'What a pity. Then I go home and mend my coat.',
  smoke: 'The gold and the wood are only smoke now. Al Kemist is gone, too.',
};

function priceOfAlchemist(amounts) {
  const { goldShare, leastGold, woodShare, leastWood } = ALCHEMIST_RULES;
  const shareOfGold = Math.round((amounts.gold * goldShare) / 10) * 10;
  const shareOfWood = Math.round((amounts.wood * woodShare) / 10) * 10;
  return { gold: Math.max(leastGold, shareOfGold), wood: Math.max(leastWood, shareOfWood) };
}

function isWorthAVisit(amounts) {
  const { gold, wood } = ALCHEMIST_RULES.comesFrom;
  return amounts.gold > gold && amounts.wood >= wood;
}

addLateVisitor(ALCHEMIST, { name: ALCHEMIST_WORDS.name, voice: { voice: 'ambrose', tone: 3 }, look: lateLook('alchemist') });
addLateStory({
  id: 'alchemist',
  face: ALCHEMIST,
  isQuest: false,
  most: { price: ALCHEMIST_RULES.leastGold }, // whoever has more gold pays a share of it, so nobody falls deeper into debt by it
  restDays: ALCHEMIST_RULES.restDays,
  words: ALCHEMIST_WORDS,
  isReady: ({ amounts }) => isWorthAVisit(amounts),
  begin: () => ({ isBurning: false }),
  visitorsOf: ({ amounts }) => (isWorthAVisit(amounts) ? [ALCHEMIST] : []),
  requestOf({ amounts }) {
    const { gold, wood } = priceOfAlchemist(amounts);
    const { words, thanks, sorry } = ALCHEMIST_WORDS;
    return { words: filled(words, { gold, wood }), thanks, sorry, change: { gold: -gold, wood: -wood }, changeIfRefused: {} };
  },
  answer: ({ accepted }) => (accepted ? { isBurning: true } : null),
  evening({ own }) {
    if (!own.isBurning) return null;
    return { own: null, look: ALCHEMIST, title: ALCHEMIST_WORDS.name, line: ALCHEMIST_WORDS.smoke, picture: 'alchemist-bad' };
  },
});
