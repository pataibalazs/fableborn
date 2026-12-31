// A quest: cockroaches in a storeroom that is full of bread. On the first morning the herald tells the king about it. Every evening one
// loaf in five has to be thrown away. On every other day or so the exterminator comes, and he wants a quarter of the gold: whoever
// pays him is rid of them on the same evening.
const ROACH_RULES = {
  suppers: 5, // they only come when the bread is enough for so many evenings ...
  leastBread: 100, // ... and never for less than this
  thrownAway: 0.2, // of the bread, every evening
  chanceOfVisit: 0.5, // of the exterminator, on every day
  shareOfGold: 0.25, // what he wants
  leastPrice: 20,
  tooLittle: 5, // with less bread than this they move on
};
const EXTERMINATOR = 'exterminator';

const ROACH_WORDS = {
  name: 'Rocco Roachbane',
  begins: 'Trouble, Your Majesty! There are roaches in your storeroom. Every evening we have to throw away one loaf in five, until somebody drives them out!',
  words: {
    exact: 'Roaches eat your bread, Your Majesty! Every evening you throw away one loaf in five. For {price} gold I drive out every single one today. Shall I?',
    cheap: 'Roaches eat your bread, Your Majesty! Every evening you throw away one loaf in five. For a small purse I drive out every single one today. Shall I?',
  },
  thanks: 'Good. Please keep the door of the storeroom closed.',
  sorry: 'Then they stay. I do not come by every day, so think about it.',
  title: 'Roaches in the storeroom',
  goal: 'Rocco Roachbane can drive them out. He comes by on about every second day.',
  found: 'There are roaches in the storeroom! One loaf in five had to be thrown away.',
  gone: 'The last roach is gone. The storeroom is clean again.',
  starved: 'There was hardly any bread left, so the roaches moved on.',
  rows: { thrown: 'Bread thrown away so far', tonight: 'Tonight we throw away' },
};

// Never more than there is, and always at least one loaf.
function breadForTheBin({ bread }) {
  const inStore = Math.max(0, bread);
  return Math.ceil(inStore * ROACH_RULES.thrownAway);
}

function priceOfExterminator({ gold }) {
  const { shareOfGold, leastPrice } = ROACH_RULES;
  const share = gold * shareOfGold;
  const price = Math.floor(share / 10) * 10;
  return Math.max(leastPrice, price);
}

const isExterminatorNear = () => Math.random() < ROACH_RULES.chanceOfVisit;

addLateVisitor(EXTERMINATOR, { name: ROACH_WORDS.name, voice: { voice: 'woody', tone: -2 }, look: lateLook('exterminator') });

addLateStory({
  id: 'roaches',
  isQuest: true,
  restDays: 30,
  face: EXTERMINATOR,
  words: ROACH_WORDS,
  most: { price: 200 }, // whoever has little gold pays little, so nobody falls deeper into debt by it

  isReady({ amounts, audience }) {
    const { suppers, leastBread } = ROACH_RULES;
    const eaten = audience.bakery.loavesFor(amounts) * suppers;
    return amounts.bread >= leastBread && amounts.bread >= eaten;
  },

  begin() {
    return { thrown: 0, isNew: true, isComing: isExterminatorNear() };
  },

  // What the herald says on the first morning.
  announces({ own }) {
    return own.isNew ? ROACH_WORDS.begins : undefined;
  },

  visitorsOf({ own }) {
    return own.isComing ? [EXTERMINATOR] : [];
  },

  requestOf({ amounts }) {
    const price = priceOfExterminator(amounts);
    const { exact, cheap } = ROACH_WORDS.words;
    const words = price < EXACT_PRICE_FROM ? cheap : filled(exact, { price });
    return { words, thanks: ROACH_WORDS.thanks, sorry: ROACH_WORDS.sorry, change: { gold: -price }, changeIfRefused: {} };
  },

  answer({ accepted, own }) {
    return { ...own, isDrivenOut: accepted };
  },

  evening({ amounts, own }) {
    const { title, found, gone, starved } = ROACH_WORDS;
    const card = { title, look: 'roaches' };
    const end = { ...card, own: null, change: {}, picture: 'roaches-good' };
    if (own.isDrivenOut) return { ...end, line: gone };
    if (amounts.bread < ROACH_RULES.tooLittle) return { ...end, line: starved };
    const thrown = breadForTheBin(amounts);
    const next = { thrown: own.thrown + thrown, isComing: isExterminatorNear() };
    const news = own.isNew ? { line: found, picture: 'roaches-bad' } : {};
    return { ...card, own: next, change: { bread: -thrown }, ...news };
  },

  quest({ amounts, own }) {
    const { title, goal, rows: labels } = ROACH_WORDS;
    const tonight = breadForTheBin(amounts);
    const rows = [
      [labels.thrown, String(own.thrown)],
      [labels.tonight, String(tonight)],
    ];
    return { look: 'roaches', title, goal, rows };
  },
});
