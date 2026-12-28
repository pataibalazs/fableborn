// The quest of the winter: somebody warns the king three days before. On five cold evenings the people eat twice as much, and they
// need wood for their fires. A town with full stores is happier afterwards, and from a town without them people move away.
const WINTER_RULES = {
  warnedBefore: 3, // days
  evenings: 5,
  price: 100, // gold, for sending for bakers and woodcutters
  peoplePerLog: 25, // so many need one piece of wood on an evening ...
  logs: { least: 3, most: 12 }, // ... but never less or more than this
  cold: { happiness: -4 }, // every evening on which something is missing
  good: { happiness: 20 }, // when nothing was missing on any evening
  bad: { happiness: -10, leaving: 0.25 }, // when everything was missing; with a part of it so much less
  readyFrom: { day: 20, people: 40 },
  sellers: ['crumbs', 'timber-tom'], // of bread and wood by the piece; whoever is sent for has a full cart
};
const WINTER = 'winter';

const WINTER_WORDS = {
  words: 'A cold winter comes in three days, Your Majesty! For five evenings we need about {bread} bread and {wood} wood. For 100 gold I send for bakers and woodcutters. Shall I?',
  thanks: 'Good. They come tomorrow. Fill your stores!',
  sorry: 'Then I hope that your stores are full. The cold comes anyway.',
  title: 'The cold winter',
  goalBefore: 'Fill your stores. Five cold evenings are coming.',
  goalNow: 'On cold evenings the people eat twice as much and need wood for their fires.',
  rows: { begins: 'It begins', left: 'Cold evenings left', bread: 'Bread', wood: 'Wood' },
  tonight: 'tonight', tomorrow: 'tomorrow', inDays: 'in {count} days', stores: '{amount} of {needed}',
  begun: 'The winter is here. The people need more bread, and wood for their fires.',
  good: 'The winter is over. Nobody was cold or hungry, and the people are proud.',
  bad: 'The winter is over. It was cold and there was too little to eat. Some left.',
};

function logsFor({ people }) {
  const { peoplePerLog, logs } = WINTER_RULES;
  const wanted = Math.ceil(people / peoplePerLog);
  return clamp(wanted, logs.least, logs.most);
}

// What so many cold evenings need: with the bread that is eaten on any evening.
function winterNeeds(amounts, evenings) {
  const loaves = loavesFor(amounts);
  return { bread: loaves * 2 * evenings, wood: logsFor(amounts) * evenings };
}

// What the cold takes this evening, after the usual supper. "missing" is the share of it that nobody had.
function coldEvening(amounts) {
  const wanted = { bread: loavesFor(amounts), wood: logsFor(amounts) };
  const taken = {
    bread: Math.min(wanted.bread, Math.max(0, amounts.bread)),
    wood: Math.min(wanted.wood, Math.max(0, amounts.wood)),
  };
  const breadMissing = wanted.bread > 0 ? 1 - taken.bread / wanted.bread : 0;
  const woodMissing = 1 - taken.wood / wanted.wood;
  return { change: { bread: -taken.bread, wood: -taken.wood }, missing: (breadMissing + woodMissing) / 2 };
}

function endOfWinter(missingInAll, change, { people }) {
  const { evenings, good, bad } = WINTER_RULES;
  const { title } = WINTER_WORDS;
  if (missingInAll === 0) return { own: null, title, change: sumOfChanges(change, good), line: WINTER_WORDS.good, picture: 'winter-good' };
  const share = missingInAll / evenings;
  const leaving = Math.max(1, Math.round(people * bad.leaving * share));
  const sadness = Math.round(bad.happiness * share);
  const harm = sumOfChanges(change, { happiness: sadness, people: -leaving });
  return { own: null, title, change: harm, line: WINTER_WORDS.bad, picture: 'winter-bad' };
}

const areSellersComing = ({ isPrepared, beginDay, coldDay }, day) => isPrepared === true && day > beginDay && day < coldDay;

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

  begin: ({ day }) => ({ beginDay: day, coldDay: day + WINTER_RULES.warnedBefore, evenings: WINTER_RULES.evenings, missing: 0 }),

  // Whoever has sent for them finds the baker and the woodcutter in the hall on every day before the cold.
  visitorsOf({ day, own }) {
    if (day === own.beginDay) return [WINTER];
    return areSellersComing(own, day) ? WINTER_RULES.sellers : [];
  },

  // Then they always sell by the piece, and they have as much with them as for a large town.
  guestAsks({ request, day, own, audience }) {
    const isSentFor = areSellersComing(own, day) && WINTER_RULES.sellers.includes(request.id);
    if (!isSentFor) return request;
    const { visits } = audience.guestBook.guests.get(request.id);
    const { words, bubbles, thanks, sorry, change, sells } = visits.find((visit) => visit.sells);
    const { inLargeTown, ...usual } = sells;
    const fullCart = inLargeTown ? { ...usual, most: inLargeTown.most, ask: inLargeTown.ask } : usual;
    return { ...request, words, bubbles, thanks, sorry, change, sells: fullCart };
  },

  requestOf({ amounts }) {
    const { words, thanks, sorry } = WINTER_WORDS;
    const needs = winterNeeds(amounts, WINTER_RULES.evenings);
    return { words: filled(words, needs), thanks, sorry, change: { gold: -WINTER_RULES.price } };
  },

  // The cold comes whatever the king says.
  answer: ({ accepted, own }) => ({ ...own, isPrepared: accepted, isKnown: true }),

  evening({ day, amounts, own }) {
    if (day < own.coldDay) return null;
    const { change, missing } = coldEvening(amounts);
    const evenings = own.evenings - 1;
    const missingInAll = own.missing + missing;
    if (evenings === 0) return endOfWinter(missingInAll, change, amounts);
    const next = { ...own, evenings, missing: missingInAll };
    const tonight = missing > 0 ? sumOfChanges(change, WINTER_RULES.cold) : change;
    const { title, begun } = WINTER_WORDS;
    const isFirst = own.evenings === WINTER_RULES.evenings;
    return isFirst ? { own: next, title, change: tonight, line: begun } : { own: next, title, change: tonight };
  },

  quest({ day, amounts, own }) {
    if (!own.isKnown) return null;
    const { title, goalBefore, goalNow, rows, stores } = WINTER_WORDS;
    const needs = winterNeeds(amounts, own.evenings);
    const isCold = day >= own.coldDay;
    const time = isCold ? [rows.left, own.evenings] : [rows.begins, whenItBegins(own.coldDay - day)];
    const storeOf = (good) => filled(stores, { amount: Math.round(amounts[good]), needed: needs[good] });
    const barOf = (good) => ({ label: rows[good], value: Math.max(0, amounts[good]), of: Math.max(1, needs[good]) });
    return {
      title, goal: isCold ? goalNow : goalBefore,
      rows: [time, [rows.bread, storeOf('bread')], [rows.wood, storeOf('wood')]],
      bars: [barOf('bread'), barOf('wood')],
    };
  },
});
