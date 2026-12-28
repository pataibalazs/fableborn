// Max Zipon: a kind and punctual young man who borrows gold and brings back more. Twice he keeps his word, each time with a little
// more, and he pays with what others have given him. Then he asks for a lot and is never seen again. Whoever stops in time has won.
const MACS = 'late-macs';
const MACS_RULES = { // "evenings": 1 is tomorrow evening
  small: [{ takes: 100, brings: 150, evenings: 1 }, { takes: 200, brings: 300, evenings: 1 }],
  large: { takes: 700, from: 1400, share: 0.5, step: 50, evenings: 2, leastGold: 700 }, // "from": who has less gives a share of it
  pause: 2, // days between his payment and his next visit
  restDays: 25,
};

const MACS_WORDS = {
  name: 'Max Zipon',
  visits: [
    { words: 'I want to buy salt and silk and sell it tomorrow, Your Majesty. If you lend me {takes} gold today, I bring you {brings} tomorrow evening. My father taught me to be on time.', thanks: 'Thank you, Your Majesty! Tomorrow evening I am here.', sorry: 'I understand, Your Majesty. Have a nice day!' },
    { words: 'Good morning, Your Majesty! I hope the gold arrived in good order. This time I need {takes} gold, and tomorrow evening you have {brings}. May I count on you?', thanks: 'Thank you for your trust. I will be on time.', sorry: 'Of course, Your Majesty. Thank you for your help so far!' },
    { words: 'You have always been good to me, Your Majesty! Every day more people give me their gold, so I can always pay on time. With {takes} from you I bring {brings} in two days. May I?', thanks: 'Thank you, Your Majesty! I will never forget this.', sorry: 'Of course, Your Majesty. I wish you all the best!' },
  ],
  paid: 'Max Zipon brought you {brings} gold. On time, as he promised.',
  gone: 'Max Zipon did not come. He has run away with your {takes} gold!',
  goneWithoutYours: 'Max Zipon has run away with the gold of half the town. Not with yours!',
};

const isLargeStep = ({ step }) => step >= MACS_RULES.small.length;

// What he asks for on this visit: { takes, brings, evenings }.
function offerOfMacs(own, { gold }) {
  if (!isLargeStep(own)) return MACS_RULES.small[own.step];
  const { takes: most, from, share, step, evenings } = MACS_RULES.large;
  const shareOfGold = Math.floor((gold * share) / step) * step;
  const takes = gold >= from ? most : shareOfGold;
  return { takes, brings: takes * 2, evenings };
}

function answerToMacs({ accepted, day, amounts, own }) {
  const isLarge = isLargeStep(own);
  const { takes, brings, evenings } = offerOfMacs(own, amounts);
  const dueDay = day + evenings;
  if (accepted) return { ...own, takes, brings, dueDay };
  return isLarge ? { ...own, isRefused: true, dueDay } : null;
}

function eveningOfMacs({ day, own }) {
  const { step, takes, brings, dueDay, isRefused } = own;
  const isDue = dueDay !== undefined && day >= dueDay;
  if (!isDue) return null;
  const { paid, gone, goneWithoutYours } = MACS_WORDS;
  const card = { look: MACS, title: MACS_WORDS.name };
  if (isLargeStep(own)) {
    const line = isRefused ? goneWithoutYours : filled(gone, { takes });
    return { ...card, own: { isGone: true }, line, picture: 'macs-bad' }; // he stays away for ever
  }
  const next = { step: step + 1, comesDay: day + MACS_RULES.pause };
  return { ...card, own: next, change: { gold: brings }, line: filled(paid, { brings }), picture: 'macs-good' };
}

addLateVisitor(MACS, { name: MACS_WORDS.name, voice: { voice: 'robin', tone: -1 }, look: lateLook('macs') });
addLateStory({
  id: 'macs',
  face: MACS,
  isQuest: false,
  most: { gold: 450, price: 1000 }, // from the beginning to the end
  restDays: MACS_RULES.restDays,
  words: MACS_WORDS,
  isReady: () => true,
  begin: ({ day }) => ({ step: 0, comesDay: day }),
  visitorsOf({ day, amounts, own }) {
    const isWaiting = own.isGone || own.dueDay !== undefined || day < own.comesDay;
    const isTooPoor = isLargeStep(own) && amounts.gold <= MACS_RULES.large.leastGold; // he has time
    return isWaiting || isTooPoor ? [] : [MACS];
  },
  requestOf({ amounts, own }) {
    const offer = offerOfMacs(own, amounts);
    const { words, thanks, sorry } = MACS_WORDS.visits[own.step];
    return { words: filled(words, offer), thanks, sorry, change: { gold: -offer.takes }, changeIfRefused: {} };
  },
  answer: answerToMacs,
  evening: eveningOfMacs,
});
