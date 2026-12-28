// The big bridge: five days in a row it costs gold and wood, and the whole price is said at the start. A finished one brings gold
// every evening and new people every week, for ever. Whoever stops halfway loses what he has paid.
const BRIDGE = 'late-bridge';
const BRIDGE_RULES = { days: 5, price: { gold: 120, wood: 25 }, everyEvening: { gold: 45 }, everyWeek: { people: 5 }, week: 7, least: { gold: 750, wood: 40 }, restDays: 20 };

const BRIDGE_WORDS = {
  name: 'Archie Span',
  title: 'The Bridge',
  words: {
    first: [
      'The traders need two days to get around our river, Your Majesty. Over a bridge they come straight to you, with gold every evening, and new people stay here, too!',
      'I need {days} days, and each day {gold} gold and {wood} wood. That is {allGold} gold and {allWood} wood in all. If we stop halfway, it falls down. Do we build it?',
    ],
    next: [
      'The first pillar stands, Your Majesty! Today I need {gold} gold and {wood} wood again. Four more days, then the traders come. Do we go on?',
      'Look out of the window, Your Majesty, the bridge is half over the river! {gold} gold and {wood} wood for today. Do we go on?',
      'The traders are already asking when they can cross, Your Majesty! {gold} gold and {wood} wood for today, and once more tomorrow. Do we go on?',
      'The last day, Your Majesty! With {gold} gold and {wood} wood the bridge is ready this evening. Do we finish it?',
    ],
  },
  thanks: 'To work! You will see, it is worth it.',
  sorry: 'What a pity. Then the traders walk around the river.',
  stopped: 'Oh no! Then the river takes what we have built.',
  fallen: 'The bridge was never finished. It fell into the river.',
  ready: 'The bridge is ready! From now on the traders bring gold every evening.',
  soFar: 'The bridge has brought you {gold} gold and {people} new people so far.',
};

function bridgeRequest({ own }) {
  const { days, price } = BRIDGE_RULES;
  const { gold, wood } = price;
  const { words, thanks, sorry, stopped } = BRIDGE_WORDS;
  const isFirst = own.paidDays === 0;
  const said = isFirst ? words.first : [words.next[own.paidDays - 1]];
  const numbers = { days, gold, wood, allGold: days * gold, allWood: days * wood };
  const bubbles = said.map((bubble) => filled(bubble, numbers));
  return { words: bubbles.join(' '), bubbles, thanks, sorry: isFirst ? sorry : stopped, change: { gold: -gold, wood: -wood }, changeIfRefused: {} };
}

function answerAboutBridge({ accepted, day, own }) {
  if (accepted) return { paidDays: own.paidDays + 1, comesDay: day + 1 };
  return own.paidDays === 0 ? null : { ...own, isStopped: true };
}

function eveningOfBridge({ day, own }) {
  const card = { look: BRIDGE, title: BRIDGE_WORDS.title };
  if (own.isStopped) return { ...card, own: null, line: BRIDGE_WORDS.fallen, picture: 'bridge-bad' };
  if (own.builtDay !== undefined) return eveningOfTraders({ day, own, card });
  const isReady = own.paidDays === BRIDGE_RULES.days;
  if (!isReady) return null;
  return { ...card, own: { builtDay: day, soFar: { gold: 0, people: 0 } }, line: BRIDGE_WORDS.ready, picture: 'bridge-good' };
}

// Once a week a card tells what it has brought until now. On the other evenings it stands in the list.
function eveningOfTraders({ day, own, card }) {
  const { everyEvening, everyWeek, week } = BRIDGE_RULES;
  const isEndOfWeek = (day - own.builtDay) % week === 0;
  const change = isEndOfWeek ? sumOfChanges(everyEvening, everyWeek) : everyEvening;
  const soFar = sumOfChanges(own.soFar, change);
  const gift = { ...card, own: { ...own, soFar }, change, isLasting: true };
  return isEndOfWeek ? { ...gift, line: filled(BRIDGE_WORDS.soFar, soFar), picture: 'bridge-good' } : gift;
}

addLateVisitor(BRIDGE, { name: BRIDGE_WORDS.name, voice: { voice: 'ben', tone: -2 }, look: lateLook('bridge') });
addLateStory({
  id: 'bridge',
  face: BRIDGE,
  isQuest: false,
  most: { people: 500, price: BRIDGE_RULES.days * BRIDGE_RULES.price.gold, goldEveryEvening: BRIDGE_RULES.everyEvening.gold }, // people of about two years
  restDays: BRIDGE_RULES.restDays,
  words: BRIDGE_WORDS,
  isReady: ({ amounts }) => amounts.gold >= BRIDGE_RULES.least.gold && amounts.wood >= BRIDGE_RULES.least.wood,
  begin: ({ day }) => ({ paidDays: 0, comesDay: day }),
  visitorsOf({ day, own }) {
    const isAtWork = own.builtDay === undefined && !own.isStopped;
    return isAtWork && day >= own.comesDay ? [BRIDGE] : [];
  },
  requestOf: bridgeRequest,
  answer: answerAboutBridge,
  evening: eveningOfBridge,
});
