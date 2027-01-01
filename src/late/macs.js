// Max Iznop: a polite and punctual young man who borrows gold and brings back more on the same evening. Once he keeps his word, and he
// pays with what others have given him. From the second time on it can happen that he is never seen again. Whoever stops in time has won.
const MACS = 'late-macs';
const MACS_RULES = {
  takes: 'g-10~25%g(30:60:100:125:150)', // see quests/amounts.js
  profit: 'g10%t(15:30:40:65:85)',
  safeVisits: 1,
  runsAway: 1 / 3, // the chance, on every evening after those
};

const MACS_WORDS = {
  name: 'Max Iznop',
  visits: [
    { words: 'I want to buy salt and silk and sell it today, Your Majesty. If you lend me {takes} gold now, I bring you {brings} this evening. My father taught me to be on time.', thanks: 'Thank you, Your Majesty! This evening I am here.', sorry: 'I understand, Your Majesty. Have a nice day!' },
    { words: 'Good morning, Your Majesty! I hope the gold arrived in good order. This time I need {takes} gold, and this evening you have {brings}. May I count on you?', thanks: 'Thank you for your trust. I will be on time.', sorry: 'Of course, Your Majesty. Thank you for your help so far!' },
    { words: 'You have always been good to me, Your Majesty! Every day more people give me their gold, so I can always pay on time. With {takes} from you I bring {brings} this evening. May I?', thanks: 'Thank you, Your Majesty! I will never forget this.', sorry: 'Of course, Your Majesty. I wish you all the best!' },
  ],
  paid: 'Max Iznop brought you {brings} gold. On time, as he promised.',
  gone: 'Max Iznop did not come. He has run away with your {takes} gold!',
};

// What he asks for on this visit: { takes, brings }. "chance" is that of the moment when he began to speak.
function offerOfMacs(amounts) {
  const loan = changeOfText(MACS_RULES.takes, amounts, amounts.chance);
  const profit = changeOfText(MACS_RULES.profit, amounts);
  const takes = -loan.gold;
  return { takes, brings: takes + profit.gold };
}

// Only when he would not have to borrow it himself.
function canLendToMacs(amounts) {
  const { takes } = offerOfMacs(amounts);
  return amounts.gold >= takes;
}

const nextDayOfMacs = (day) => day + GUEST_SETTINGS.daysOfStories.macs;

// On his later visits he says the other two things in turn.
function visitOfMacs({ step }) {
  const [first, ...others] = MACS_WORDS.visits;
  return step === 0 ? first : inTurn(others, step - 1);
}

function answerToMacs({ request, accepted, day, own }) {
  if (!accepted) return { step: own.step, comesDay: nextDayOfMacs(day) };
  return { ...own, ...request.loan, isAnswered: true };
}

function eveningOfMacs({ day, own }) {
  const { step, takes, brings, isAnswered } = own;
  if (!isAnswered) return null;
  const { paid, gone } = MACS_WORDS;
  const card = { look: MACS, title: MACS_WORDS.name };
  const { safeVisits, runsAway } = MACS_RULES;
  const isGone = step >= safeVisits && Math.random() < runsAway;
  if (isGone) return { ...card, own: { isGone: true }, line: filled(gone, { takes }), picture: 'macs-bad' }; // he stays away for ever
  const next = { step: step + 1, comesDay: nextDayOfMacs(day) };
  return { ...card, own: next, change: { gold: brings }, line: filled(paid, { brings }), picture: 'macs-good' };
}

addLateVisitor(MACS, { name: MACS_WORDS.name, voice: { voice: 'robin', tone: -1 }, look: lateLook('macs') });
addLateStory({
  id: 'macs',
  face: MACS,
  isQuest: false,
  most: { gold: 100, price: 500 }, // on one visit
  restDays: restOfStory('macs'),
  words: MACS_WORDS,
  isReady: ({ amounts }) => canLendToMacs(amounts),
  begin: ({ day }) => ({ step: 0, comesDay: day }),
  visitorsOf({ day, amounts, own }) {
    const isWaiting = own.isGone || day < own.comesDay;
    return isWaiting || !canLendToMacs(amounts) ? [] : [MACS];
  },
  requestOf({ amounts, own }) {
    const loan = offerOfMacs(amounts);
    const { words, thanks, sorry } = visitOfMacs(own);
    return { words: filled(words, loan), thanks, sorry, change: { gold: -loan.takes }, changeIfRefused: {}, loan };
  },
  answer: answerToMacs,
  evening: eveningOfMacs,
});
