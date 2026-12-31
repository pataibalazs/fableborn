// In the beginning the town has neither a lumber yard nor a bakery. The woodcutter and the baker come as businessmen and want to open
// them, and whoever gets a no comes back: after two days, after four more, and then every tenth day. With the yes the place is there,
// with a button of its own at the foot of the hall.
const FOUNDER_VISIT = 'founder-';
const FOUNDER_RULES = {
  comesBack: [2, 4, 10], // days after the first no, the second one, and every later one
  takesPlaceOf: 'funny',
};
const FOUNDERS = {
  yard: {
    name: 'Woodcutter', voice: { voice: 'gus', tone: -1 }, first: 1, price: { gold: 50, wood: 10, people: 1 },
    visits: [
      { words: 'Your Majesty, I want to open a lumber yard in the forest. I am my own master, but I cut wood for you. It costs 50 gold and {wood} wood, and I need one man. Deal?' },
      { words: 'I know that you said no the first time, Your Majesty. But a lumber yard would be so good! It costs 50 gold and {wood} wood. Do we have a deal?' },
      { words: 'It is me again, Your Majesty! You said no in the beginning, but a lumber yard is good for both of us. It costs 50 gold and {wood} wood. Yes?' },
      { words: 'I do not give up, Your Majesty! You said no, but a lumber yard would be so good. It costs 50 gold and {wood} wood. Yes?' },
    ],
  },
  bakery: {
    name: 'Baker', voice: { voice: 'ambrose', tone: 2 }, first: 2, price: { gold: 50, wood: 10, people: 2 },
    visits: [
      { words: 'Your Majesty, I want to open a bakery. It is my own shop, but I bake for your town. It costs 50 gold and {wood} wood, and I need two people. Do we have a deal?' },
      { words: 'I know that you said no the first time, Your Majesty. But a bakery would be so good! It costs 50 gold and {wood} wood. Do we have a deal?' },
      { words: 'It is me again, Your Majesty! You said no in the beginning, but a bakery is good for both of us. It costs 50 gold and {wood} wood. Yes?' },
      { words: 'I do not give up, Your Majesty! You said no, but a bakery would be so good. It costs 50 gold and {wood} wood. Yes?' },
    ],
  },
};
const FOUNDER_ANSWERS = { thanks: 'Thank you, Your Majesty. We open right now!', sorry: 'I understand, Your Majesty. But I will come back!' };
// Without wood to give nobody could ever open the yard, so he takes what there is.
const FOUNDER_WORDS_WITHOUT_WOOD = { yard: 'Your Majesty, I open a lumber yard for 50 gold. You have no wood, so I bring my own. Do we have a deal?', bakery: 'Your Majesty, I open a bakery for 50 gold. You have no wood, so I bring my own. Do we have a deal?' };

const isFounder = ({ id }) => id.startsWith(FOUNDER_VISIT);
const placeOfFounder = ({ id }) => id.replace(FOUNDER_VISIT, '');

const createFounderPlans = () => Object.fromEntries(Object.entries(FOUNDERS).map(([place, { first }]) => [place, { refused: 0, day: first }]));

// Whoever may come on this day: [{ id }]. "isOpen" says it of a place.
function foundersOf(plans, day, isOpen) {
  const places = Object.keys(FOUNDERS).filter((place) => !isOpen(place) && plans[place].day <= day);
  return places.map((place) => ({ id: `${FOUNDER_VISIT}${place}` }));
}

// The people who come along with him live in the town already: the king sends them to the new place.
function founderRequest(request, amounts, plans) {
  const place = placeOfFounder(request);
  const { price, visits } = FOUNDERS[place];
  const { refused } = plans[place];
  const visit = visits[Math.min(refused, visits.length - 1)];
  const wood = Math.max(0, Math.min(price.wood, amounts.wood));
  const text = wood > 0 ? visit.words : FOUNDER_WORDS_WITHOUT_WOOD[place];
  const said = saidWithNumbers({ ...FOUNDER_ANSWERS, ...spokenWords(text) }, { wood });
  const change = { gold: -price.gold, people: -price.people };
  if (wood > 0) change.wood = -wood;
  return { ...request, ...said, change, changeIfRefused: {}, opens: place };
}

function planAfterNo({ refused }, day) {
  const { comesBack } = FOUNDER_RULES;
  const rest = comesBack[Math.min(refused, comesBack.length - 1)];
  return { refused: refused + 1, day: day + rest };
}

// They stand beside the tax collector: nobody plans them.
Object.entries(FOUNDERS).forEach(([place, { name, voice, visits }]) => {
  const id = `${FOUNDER_VISIT}${place}`;
  const allWords = [...visits.map(({ words }) => words), FOUNDER_WORDS_WITHOUT_WOOD[place]];
  const saidOnes = allWords.map((words) => ({ words, ...FOUNDER_ANSWERS, ...spokenWords(words) }));
  REALM_VISITORS.push({ id, name, rank: 'common', voice, visits: saidOnes });
  REALM_LOOKS[id] = REALM_LOOKS[place];
  IDS_OF_THE_REALM.add(id);
});
