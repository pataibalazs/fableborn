// Lord Ferdinand the Grand buys a piece of the king's power. What he pays is worth a little more than what he collects afterwards,
// but only for a king who makes something of the gold today. Whoever sells him too much and does not buy it back loses much more.
const NOBLE = 'late-noble';
const NOBLE_RULES = {
  share: 1 / 3, // of the tax, for every right that he has bought
  evenings: 20,
  dailyRate: 0.03, // what gold earns in a good deal: it has doubled after about 24 days
  gain: 50, // so much more than its worth today he pays for a right
  wait: 5, // days until his next visit
  stolenShare: 1 / 3, // of the gold, when he has both rights and the king does not buy them back
  leastPeople: 10,
  restDays: 40,
};

const NOBLE_WORDS = {
  name: 'Lord Ferdinand the Grand',
  tax: {
    words: 'Every king needs gold, Your Majesty. I give you {gold} now. For it I collect a third of your taxes on the next twenty evenings. Do we agree?',
    thanks: 'A pleasure, Your Majesty. My people start tonight.', sorry: 'Then keep everything, Your Majesty. And your worries, too.',
  },
  gate: {
    words: 'Here I am again, Your Majesty! Another {gold} gold, and for twenty evenings I also take the toll at your gate. Do we agree?',
    thanks: 'The key of the gate suits me, Your Majesty.', sorry: 'You are careful, Your Majesty. That is a pity.',
  },
  back: {
    words: 'The taxes and the gate are mine, Your Majesty. Your throne looks comfortable, too. Or do you buy both back for {gold} gold?',
    thanks: 'As you wish, Your Majesty. Here are your keys.', sorry: 'Then I stay, Your Majesty. I like it here.',
  },
  title: 'For Lord Ferdinand',
  over: 'The time of Lord Ferdinand is over. The whole tax is yours again.',
  stolen: 'Lord Ferdinand sat on your throne and took a third of your gold.',
};

// What he gets on one evening for one right.
function partOfNoble(amounts) {
  const tax = taxOf(amounts);
  return Math.round(tax * NOBLE_RULES.share);
}

// What the same sum on each of the next evenings is worth today.
function worthToday(sum, evenings) {
  const { dailyRate } = NOBLE_RULES;
  const nights = Array.from({ length: evenings }, (_, index) => index + 1);
  return nights.reduce((worth, night) => worth + sum / (1 + dailyRate) ** night, 0);
}

const roundToTen = (gold) => Math.round(gold / 10) * 10;

function priceOfRight(amounts) {
  const { evenings, gain } = NOBLE_RULES;
  const part = partOfNoble(amounts);
  const worth = worthToday(part, evenings);
  return roundToTen(worth + gain);
}

// Exactly what the evenings are worth that are still his.
function priceOfAllRights(amounts, { rights }) {
  const part = partOfNoble(amounts);
  const worth = rights.reduce((sum, evenings) => sum + worthToday(part, evenings), 0);
  return roundToTen(worth);
}

// "rights" says for each right how many evenings it is still his: at first the tax, then the gate.
function nobleRequest({ amounts, own }) {
  const isBuyingBack = own.rights.length === 2;
  if (isBuyingBack) {
    const price = priceOfAllRights(amounts, own);
    const { words, thanks, sorry } = NOBLE_WORDS.back;
    return { words: filled(words, { gold: price }), thanks, sorry, change: { gold: -price }, changeIfRefused: {} };
  }
  const { words, thanks, sorry } = own.rights.length === 0 ? NOBLE_WORDS.tax : NOBLE_WORDS.gate;
  const gold = priceOfRight(amounts);
  return { words: filled(words, { gold }), thanks, sorry, change: { gold }, changeIfRefused: {} };
}

function answerToNoble({ accepted, day, own }) {
  const { evenings, wait } = NOBLE_RULES;
  const isBuyingBack = own.rights.length === 2;
  if (isBuyingBack) return accepted ? null : { rights: own.rights, isTaking: true };
  if (accepted) return { rights: [...own.rights, evenings], comesDay: day + wait };
  return own.rights.length === 0 ? null : { rights: own.rights };
}

// A third of the gold when he has sat down on the throne, and his part of the tax on every evening that is still his.
function eveningOfNoble({ amounts, own }) {
  const { title, stolen, over } = NOBLE_WORDS;
  if (own.rights.length === 0) return null; // he has not been here yet
  const part = partOfNoble(amounts);
  const collected = part * own.rights.length;
  const rights = own.rights.map((evenings) => evenings - 1).filter((evenings) => evenings > 0);
  if (own.isTaking) {
    const taken = Math.floor(Math.max(0, amounts.gold) * NOBLE_RULES.stolenShare);
    return { own: { rights }, title, change: { gold: -taken - collected }, line: stolen, picture: 'noble-bad' };
  }
  const change = { gold: -collected };
  if (rights.length === 0) return { own: null, title, change, line: over, picture: 'noble-good' };
  return { own: { ...own, rights }, title, change };
}

addLateVisitor(NOBLE, { name: NOBLE_WORDS.name, rank: 'noble', voice: { voice: 'basil', tone: -3 }, look: lateLook('noble') });
addLateStory({
  id: 'noble',
  face: NOBLE,
  isForEverybody: true,
  most: { gold: 610 }, // both rights
  restDays: NOBLE_RULES.restDays,
  words: NOBLE_WORDS,
  isReady: ({ amounts }) => amounts.people >= NOBLE_RULES.leastPeople,
  begin: ({ day }) => ({ rights: [], comesDay: day }),
  visitorsOf: ({ day, own }) => (own.comesDay !== undefined && day >= own.comesDay ? [NOBLE] : []),
  requestOf: nobleRequest,
  answer: answerToNoble,
  evening: eveningOfNoble,
});
