// Rollo Seven throws two dice. He says from which number on the king wins, how much, and what it costs otherwise. Some of his offers
// are good for the king and some are bad, so whoever counts the chances wins in the long run. After a win he comes again for more.
const DICE = 'late-dice';
const DICE_RULES = { stakes: [100, 200, 300], share: 0.5, restDays: 9 }; // a stake is never more than this share of the gold

// The king wins with "from" or more, or with "to" or less, and gets so many times his stake.
const DICE_OFFERS = {
  good: [{ from: 8, times: 2.5 }, { from: 7, times: 1.5 }, { from: 6, times: 1 }, { from: 9, times: 3 }, { to: 6, times: 2 }, { to: 7, times: 1 }, { to: 8, times: 1 }],
  bad: [{ from: 8, times: 1 }, { from: 9, times: 2 }, { from: 10, times: 3 }, { to: 6, times: 1 }, { to: 5, times: 2 }, { to: 4, times: 4 }],
};

const DICE_WORDS = {
  name: 'Rollo Seven',
  words: {
    from: 'I throw two dice, Your Majesty. If they make {from} or more, you get {prize} gold. If they make less, you pay me {stake}. Do we play?',
    to: 'I throw two dice, Your Majesty. If they make {to} or less, you get {prize} gold. If they make more, you pay me {stake}. Do we play?',
    againFrom: 'You won yesterday, so let us play for more! With {from} or more you get {prize} gold. With less you pay me {stake}. Do we throw?',
    againTo: 'You won yesterday, so let us play for more! With {to} or less you get {prize} gold. With more you pay me {stake}. Do we throw?',
  },
  won: 'That makes {sum}. You win, Your Majesty! Here is your gold.',
  lost: 'That makes {sum}. This time I win! Thank you for the game.',
  sorry: 'A pity! My dice were already warm.',
};

const throwDie = () => 1 + Math.floor(Math.random() * 6);
const sumOfDice = ([one, other]) => one + other;
const isDiceWon = ({ from, to }, sum) => (from === undefined ? sum <= to : sum >= from);

// The throw is made before he comes and saved, so opening the page again does not change it.
function newDiceRound(round, day) {
  const isGood = Math.random() < 0.5;
  const offers = isGood ? DICE_OFFERS.good : DICE_OFFERS.bad;
  const offer = pickLine(offers);
  const faces = [throwDie(), throwDie()];
  return { round, offer, faces, comesDay: day };
}

const stakeOfDice = ({ round }) => DICE_RULES.stakes[round];
const canPayDice = (own, { gold }) => stakeOfDice(own) <= gold * DICE_RULES.share;

function diceRequest({ own }) {
  const { round, offer, faces } = own;
  const { from, to, times } = offer;
  const { words: asked, won, lost, sorry } = DICE_WORDS;
  const isFirst = round === 0;
  const fromWords = isFirst ? asked.from : asked.againFrom;
  const toWords = isFirst ? asked.to : asked.againTo;
  const words = from === undefined ? toWords : fromWords;
  const stake = stakeOfDice(own);
  const prize = stake * times;
  const sum = sumOfDice(faces);
  const isWon = isDiceWon(offer, sum);
  const request = {
    words: filled(words, { from, to, stake, prize }), thanks: filled(isWon ? won : lost, { sum }), sorry,
    change: { gold: -stake }, changeIfRefused: {}, dice: { faces },
  };
  return isWon ? { ...request, luckChange: { gold: stake + prize } } : request; // the stake comes back with the prize
}

function answerToDice({ accepted, day, own }) {
  const { round, offer, faces } = own;
  const isWon = isDiceWon(offer, sumOfDice(faces));
  const isLastRound = round === DICE_RULES.stakes.length - 1;
  const goesOn = accepted && isWon && !isLastRound;
  return goesOn ? newDiceRound(round + 1, day + 1) : null;
}

addLateVisitor(DICE, { name: DICE_WORDS.name, voice: { voice: 'shape', tone: 2 }, look: lateLook('dice') });
addLateStory({
  id: 'dice',
  face: DICE,
  isQuest: false,
  most: { gold: 3000, price: 600 }, // from the beginning to the end
  restDays: DICE_RULES.restDays,
  words: DICE_WORDS,
  isReady: () => true,
  begin: ({ day }) => newDiceRound(0, day),
  visitorsOf: ({ day, amounts, own }) => (day >= own.comesDay && canPayDice(own, amounts) ? [DICE] : []),
  requestOf: diceRequest,
  answer: answerToDice,
  evening: ({ day, own }) => (day >= own.comesDay ? { own: null } : null), // the king had not enough gold for him today
});
