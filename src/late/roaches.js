// A quest: cockroaches in the storeroom. The herald tells the king about it in the morning, and on the same day the exterminator comes.
// Whoever pays him is rid of them on the same evening. Otherwise they eat of the bread every evening, until they move on by themselves.
const ROACH_RULES = {
  peopleFrom: 200,
  price: 'g-20%g(80:80:120:160:200)', // see quests/amounts.js
  eaten: 'b-4%s(2)', // every evening: a part of what the people eat at their supper
  evenings: { least: 2, most: 8 },
  suppers: 2, // they only come when the bread is enough for so many evenings
};
const EXTERMINATOR = 'exterminator';

const ROACH_WORDS = {
  name: 'Rocco Roachbane',
  begins: 'Trouble, Your Majesty! There are roaches in your storeroom. They will eat some of your bread every evening, until somebody drives them out!',
  words: 'Roaches eat {bread} loaves of your bread every evening, Your Majesty! They stay for some days. For {gold} gold I drive out every single one today. Shall I?',
  thanks: 'Good. Please keep the door of the storeroom closed.',
  sorry: 'Then they stay. They like it here.',
  title: 'Roaches in the storeroom',
  goal: 'They eat your bread every evening. In some days they move on.',
  found: 'There are roaches in the storeroom! They have eaten some of the bread.',
  gone: 'The last roach is gone. The storeroom is clean again.',
  movedOn: 'The roaches have moved on. They said the bread was good.',
  rows: { eaten: 'Bread eaten so far', tonight: 'Tonight they eat' },
};

// Never more than there is.
function breadOfRoaches(amounts) {
  const { bread } = changeOfText(`${ROACH_RULES.eaten}!`, amounts);
  return -bread;
}

addLateVisitor(EXTERMINATOR, { name: ROACH_WORDS.name, voice: { voice: 'woody', tone: -2 }, look: lateLook('exterminator') });

addLateStory({
  id: 'roaches',
  isQuest: true,
  comesFirst: true, // the herald has just told about them
  restDays: restOfStory('roaches'),
  face: EXTERMINATOR,
  words: ROACH_WORDS,
  most: { price: 200 }, // whoever has little gold pays little, so nobody falls deeper into debt by it

  isReady({ amounts, audience }) {
    const { peopleFrom, price, suppers } = ROACH_RULES;
    const eaten = audience.bakery.loavesFor(amounts) * suppers;
    const canPay = hasEnoughFor(changeOfText(price, amounts), amounts);
    return amounts.people >= peopleFrom && amounts.bread >= eaten && canPay;
  },

  begin() {
    return { eaten: 0, isNew: true, evenings: wholeBetween(ROACH_RULES.evenings) };
  },

  // What the herald says on the first morning.
  announces({ own }) {
    return own.isNew ? ROACH_WORDS.begins : undefined;
  },

  visitorsOf({ own }) {
    return own.isAnswered ? [] : [`${COMES_FIRST}${EXTERMINATOR}`];
  },

  requestOf({ amounts }) {
    const { words, thanks, sorry } = ROACH_WORDS;
    const change = changeOfText(ROACH_RULES.price, amounts);
    const numbers = { gold: -change.gold, bread: breadOfRoaches(amounts) };
    return { words: filled(words, numbers), thanks, sorry, change, changeIfRefused: {} };
  },

  answer({ accepted, own }) {
    return { ...own, isAnswered: true, isDrivenOut: accepted };
  },

  evening({ amounts, own }) {
    const { title, found, gone, movedOn } = ROACH_WORDS;
    const { evenings = ROACH_RULES.evenings.least, isNew, isAnswered, isDrivenOut } = own;
    const card = { title, look: 'roaches' };
    const end = { ...card, own: null, change: {}, picture: 'roaches-good' };
    if (isDrivenOut) return { ...end, line: gone };
    if (evenings === 0) return { ...end, line: movedOn };
    const bread = breadOfRoaches(amounts);
    const next = { eaten: (own.eaten ?? 0) + bread, evenings: evenings - 1, isAnswered };
    const news = isNew ? { line: found, picture: 'roaches-bad' } : {};
    return { ...card, own: next, change: { bread: -bread }, ...news };
  },

  quest({ amounts, own }) {
    const { title, goal, rows: labels } = ROACH_WORDS;
    const tonight = breadOfRoaches(amounts);
    const rows = [
      [labels.eaten, String(own.eaten ?? 0)],
      [labels.tonight, String(tonight)],
    ];
    return { look: 'roaches', title, goal, rows };
  },
});
