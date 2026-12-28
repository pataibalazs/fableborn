// Gambling Gene throws two dice. With "luckySum" or less the king wins, with more he loses the same sum. It sounds like an even game,
// but only 15 of the 36 throws are so low, so whoever plays often loses in the long run. After a win he wants to play again.
const DICE = 'late-dice';
const DICE_RULES = { luckySum: 6, rounds: 3, share: 0.2, least: 200, most: 1000, step: 10, restDays: 9 }; // the share of the gold

const DICE_WORDS = {
  name: 'Gambling Gene',
  words: {
    first: 'I throw two dice, Your Majesty. If they make {lucky} or less, you get {stake} gold. If they make more, you pay me {stake} gold. Do we play?',
    again: 'You won yesterday, so I want to play again! With {lucky} or less you get {stake} gold. With more you pay me {stake} gold. Do we throw?',
  },
  won: 'That makes {sum}. You win, Your Majesty! Here is your gold.',
  lost: 'That makes {sum}. This time I win! Thank you for the game.',
  sorry: 'A pity! My dice were already warm.',
};

const throwDie = () => 1 + Math.floor(Math.random() * 6);
const sumOfDice = ([one, other]) => one + other;
const isDiceWon = (faces) => sumOfDice(faces) <= DICE_RULES.luckySum;

// The throw is made before he comes and saved, so opening the page again does not change it.
function newDiceRound(round, day) {
  const faces = [throwDie(), throwDie()];
  return { round, faces, comesDay: day };
}

function stakeOfDice({ gold }) {
  const { share, least, most, step } = DICE_RULES;
  const part = Math.round((gold * share) / step) * step;
  return Math.min(most, Math.max(least, part));
}

const canPayDice = (amounts) => amounts.gold >= 2 * stakeOfDice(amounts); // nobody loses more than half of his gold

function diceRequest({ own, amounts }) {
  const { round, faces } = own;
  const { words: asked, won, lost, sorry } = DICE_WORDS;
  const words = round === 0 ? asked.first : asked.again;
  const stake = stakeOfDice(amounts);
  const sum = sumOfDice(faces);
  const isWon = isDiceWon(faces);
  const request = {
    words: filled(words, { lucky: DICE_RULES.luckySum, stake }), thanks: filled(isWon ? won : lost, { sum }), sorry,
    change: { gold: -stake }, changeIfRefused: {}, dice: { faces },
  };
  return isWon ? { ...request, luckChange: { gold: 2 * stake } } : request; // his own stake comes back, too
}

function answerToDice({ accepted, day, own }) {
  const { round, faces } = own;
  const isLastRound = round === DICE_RULES.rounds - 1;
  const goesOn = accepted && isDiceWon(faces) && !isLastRound;
  return goesOn ? newDiceRound(round + 1, day + 1) : null;
}

addLateVisitor(DICE, { name: DICE_WORDS.name, voice: { voice: 'shape', tone: 2 }, look: lateLook('dice') });
addLateStory({
  id: 'dice',
  face: DICE,
  isQuest: false,
  most: { gold: DICE_RULES.rounds * DICE_RULES.most, price: DICE_RULES.most }, // from the beginning to the end
  restDays: DICE_RULES.restDays,
  words: DICE_WORDS,
  isReady: () => true,
  begin: ({ day }) => newDiceRound(0, day),
  visitorsOf: ({ day, amounts, own }) => (day >= own.comesDay && canPayDice(amounts) ? [DICE] : []),
  requestOf: diceRequest,
  answer: answerToDice,
  evening: ({ day, own }) => (day >= own.comesDay ? { own: null } : null), // the king had not enough gold for him today
});
