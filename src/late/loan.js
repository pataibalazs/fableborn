// Sam Straw needs money for his trade. When he leaves something of value with the king, he comes back and pays more. When he only
// gives his word, he is gone for ever. Chance decides which of the two he is this time, and his sentence always tells it.
const LOAN = 'late-loan';
const LOAN_RULES = { takes: 400, brings: 550, evenings: 4, honestShare: 0.55, leastGold: 800, restDays: 18 };

const LOAN_WORDS = {
  name: 'Sam Straw',
  honest: [
    { words: 'Lend me {takes} gold for new goods, Your Majesty! In {evenings} days I bring you {brings}. My best horse stays in your stable until then.', line: 'Sam Straw brought you {brings} gold and took his horse home.' },
    { words: 'I need {takes} gold for a cart full of cloth, Your Majesty. In {evenings} days you get {brings}. Here is my gold ring, keep it until I am back.', line: 'Sam Straw brought you {brings} gold and got his ring back.' },
    { words: 'The market is good this week, Your Majesty! For {takes} gold today you get {brings} in {evenings} days. My house key stays with you until then.', line: 'Sam Straw brought you {brings} gold and got his key back.' },
  ],
  dishonest: [
    { words: 'Lend me {takes} gold for new goods, Your Majesty! In {evenings} days I bring you {brings}. You have my word of honour!' },
    { words: 'I need {takes} gold for a cart full of cloth, Your Majesty. In {evenings} days you get {brings}. Just trust me, everybody does!' },
    { words: 'The market is good this week, Your Majesty! For {takes} gold today you get {brings} in {evenings} days. Would I ever cheat a king?' },
  ],
  thanks: 'Thank you, Your Majesty! I must hurry to the market.',
  sorry: 'Then I will ask somebody else, Your Majesty.',
  gone: 'Sam Straw did not come back. Your {takes} gold is gone.',
};

const visitsOfLoan = ({ isHonest }) => (isHonest ? LOAN_WORDS.honest : LOAN_WORDS.dishonest);

function beginLoan({ day }) {
  const isHonest = Math.random() < LOAN_RULES.honestShare;
  const visits = visitsOfLoan({ isHonest });
  const visit = Math.floor(Math.random() * visits.length);
  return { isHonest, visit, comesDay: day };
}

function eveningOfLoan({ day, own }) {
  const isDue = own.dueDay !== undefined && day >= own.dueDay;
  if (!isDue) return null;
  const card = { look: LOAN, title: LOAN_WORDS.name };
  if (!own.isHonest) return { ...card, own: { isGone: true }, line: filled(LOAN_WORDS.gone, LOAN_RULES), picture: 'loan-bad' };
  const { line } = LOAN_WORDS.honest[own.visit];
  return { ...card, own: null, change: { gold: LOAN_RULES.brings }, line: filled(line, LOAN_RULES), picture: 'loan-good' };
}

addLateVisitor(LOAN, { name: LOAN_WORDS.name, voice: { voice: 'gus', tone: 2 }, look: lateLook('loan') });
addLateStory({
  id: 'loan',
  face: LOAN,
  isQuest: false,
  most: { gold: 550, price: 400 }, // from the beginning to the end
  restDays: LOAN_RULES.restDays,
  words: LOAN_WORDS,
  isReady: ({ amounts }) => amounts.gold >= LOAN_RULES.leastGold,
  begin: beginLoan,
  visitorsOf: ({ own }) => (own.isGone || own.dueDay !== undefined ? [] : [LOAN]),
  requestOf({ own }) {
    const { words } = visitsOfLoan(own)[own.visit];
    const { thanks, sorry } = LOAN_WORDS;
    return { words: filled(words, LOAN_RULES), thanks, sorry, change: { gold: -LOAN_RULES.takes }, changeIfRefused: {} };
  },
  answer: ({ accepted, day, own }) => (accepted ? { ...own, dueDay: day + LOAN_RULES.evenings } : null),
  evening: eveningOfLoan,
});
