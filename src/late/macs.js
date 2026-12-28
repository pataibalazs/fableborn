// Max Iznop: a polite and punctual young man who borrows gold and brings back more on the same evening. Twice he keeps his word, and
// he pays with what others have given him. Then he asks for most of the gold and is never seen again. Whoever stops in time has won.
const MACS = 'late-macs';
const MACS_RULES = {
  small: [{ takes: 100, brings: 150 }, { takes: 150, brings: 200 }],
  large: { share: 0.7, times: 2, step: 10, leastGold: 700 }, // the share of the gold that he wants, and what he promises for it
  pause: 2, // days between his payment and his next visit
  restDays: 25,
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
  goneWithoutYours: 'Max Iznop has run away with the gold of half the town. Not with yours!',
};

const isLargeStep = ({ step }) => step >= MACS_RULES.small.length;

// What he asks for on this visit: { takes, brings }.
function offerOfMacs(own, { gold }) {
  if (!isLargeStep(own)) return MACS_RULES.small[own.step];
  const { share, times, step } = MACS_RULES.large;
  const takes = Math.floor((gold * share) / step) * step;
  return { takes, brings: takes * times };
}

function answerToMacs({ accepted, amounts, own }) {
  const { takes, brings } = offerOfMacs(own, amounts);
  if (accepted) return { ...own, takes, brings, isAnswered: true };
  return isLargeStep(own) ? { ...own, isRefused: true, isAnswered: true } : null;
}

function eveningOfMacs({ day, own }) {
  const { step, takes, brings, isAnswered, isRefused } = own;
  if (!isAnswered) return null;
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
  most: { gold: 350, price: 1000 }, // from the beginning to the end
  restDays: MACS_RULES.restDays,
  words: MACS_WORDS,
  isReady: () => true,
  begin: ({ day }) => ({ step: 0, comesDay: day }),
  visitorsOf({ day, amounts, own }) {
    const isWaiting = own.isGone || day < own.comesDay;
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
