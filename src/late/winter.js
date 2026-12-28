// The quest of the winter: somebody warns the king three days before. On five cold evenings the frost ruins one loaf in five, unless
// the king has paid for a warm storeroom. Whoever always has enough bread for supper has happier people afterwards. When the bread
// runs out only once, a fifth of them move away.
const WINTER_RULES = {
  warnedBefore: 3, // days
  evenings: 5,
  price: { gold: -150, wood: -40 }, // for a warm storeroom
  ruined: 0.2, // of the bread, on every cold evening without it
  good: { happiness: 10 },
  leaving: 0.2, // of the people
  readyFrom: { day: 20, people: 40 },
};
const WINTER = 'winter';

const WINTER_WORDS = {
  words: 'A cold winter comes in three days, Your Majesty! On five evenings the frost ruins one loaf in five. For 150 gold and 40 wood we keep your storeroom warm. Shall we?',
  thanks: 'Good. Then the frost takes nothing. But everybody still has to eat!',
  sorry: 'Then the frost takes its share. I hope that you have enough bread.',
  title: 'The cold winter',
  goal: 'The bread must not run out on the five cold evenings, or one in five people leaves.',
  rows: { begins: 'It begins', left: 'Cold evenings left', ruined: 'Bread ruined by the frost', bread: 'Bread' },
  tonight: 'tonight', tomorrow: 'tomorrow', inDays: 'in {count} days', stores: '{amount} of {needed}',
  begunWarm: 'The winter is here. Your storeroom is warm, so the frost ruins no bread.',
  begunCold: 'The winter is here. Every evening the frost ruins one loaf in five.',
  good: 'The winter is over. There was enough bread for everybody, and the people are proud.',
  bad: 'The winter is over. The bread ran out, and many people left.',
};

function breadRuinedByFrost({ bread }, { isPrepared }) {
  if (isPrepared) return 0;
  const inStore = Math.max(0, bread);
  return Math.ceil(inStore * WINTER_RULES.ruined);
}

// How much bread is enough until the winter is over: counted back from the last supper.
function breadForWinter(amounts, { evenings, isPrepared }) {
  const loaves = loavesFor(amounts);
  const shareThatStays = isPrepared ? 1 : 1 - WINTER_RULES.ruined;
  let needed = loaves; // of the last evening: what the frost ruins after it is no supper any more
  for (let evening = 1; evening < evenings; evening += 1) {
    needed = needed / shareThatStays + loaves;
  }
  return Math.ceil(needed);
}

function peopleAfterHunger({ people }) {
  const wanted = Math.round(people * WINTER_RULES.leaving);
  const mayGo = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  return Math.min(wanted, mayGo);
}

function endOfWinter(wasHungry, amounts) {
  const { title, good, bad } = WINTER_WORDS;
  if (!wasHungry) return { own: null, title, change: { ...WINTER_RULES.good }, line: good, picture: 'winter-good' };
  const leaving = peopleAfterHunger(amounts);
  return { own: null, title, change: { people: -leaving }, line: bad, picture: 'winter-bad' };
}

function whenItBegins(days) {
  const { tonight, tomorrow, inDays } = WINTER_WORDS;
  if (days === 0) return tonight;
  return days === 1 ? tomorrow : filled(inDays, { count: days });
}

addLateVisitor(WINTER, { name: 'Old Frostbeard', voice: { voice: 'ambrose', tone: -3 }, look: lateLook('winter') });
addLateStory({
  id: WINTER,
  face: WINTER,
  isQuest: true,
  restDays: 30,
  words: WINTER_WORDS,

  isReady({ day, amounts }) {
    const { readyFrom } = WINTER_RULES;
    return day >= readyFrom.day && amounts.people >= readyFrom.people;
  },

  begin({ day }) {
    const { warnedBefore, evenings } = WINTER_RULES;
    return { beginDay: day, coldDay: day + warnedBefore, evenings, ruined: 0, wasHungry: false };
  },

  visitorsOf({ day, own }) {
    return day === own.beginDay ? [WINTER] : [];
  },

  requestOf() {
    const { words, thanks, sorry } = WINTER_WORDS;
    return { words, thanks, sorry, change: { ...WINTER_RULES.price } };
  },

  // The cold comes whatever the king says.
  answer: ({ accepted, own }) => ({ ...own, isPrepared: accepted, isKnown: true }),

  // The supper of this evening is over, and bread below 0 means that somebody got none.
  evening({ day, amounts, own }) {
    if (day < own.coldDay) return null;
    const evenings = own.evenings - 1;
    const wasHungry = own.wasHungry || amounts.bread < 0;
    if (evenings === 0) return endOfWinter(wasHungry, amounts);
    const ruined = breadRuinedByFrost(amounts, own);
    const next = { ...own, evenings, wasHungry, ruined: own.ruined + ruined };
    const { title, begunWarm, begunCold } = WINTER_WORDS;
    const isFirst = own.evenings === WINTER_RULES.evenings;
    const begun = own.isPrepared ? begunWarm : begunCold;
    const news = isFirst ? { line: begun } : {};
    return { own: next, title, change: { bread: -ruined }, ...news };
  },

  quest({ day, amounts, own }) {
    if (!own.isKnown) return null;
    const { title, goal, rows: labels, stores } = WINTER_WORDS;
    const amount = Math.round(amounts.bread);
    const needed = breadForWinter(amounts, own);
    const isCold = day >= own.coldDay;
    const time = isCold ? [labels.left, own.evenings] : [labels.begins, whenItBegins(own.coldDay - day)];
    const bar = { label: labels.bread, value: Math.max(0, amount), of: Math.max(1, needed) };
    return {
      title, goal,
      rows: [time, [labels.ruined, own.ruined], [labels.bread, filled(stores, { amount, needed })]],
      bars: [bar],
    };
  },
});
