// Gambling Gene throws two dice. He says from which number on the king wins, how much, and what it costs otherwise. Some of his offers
// are good for the king and some are bad, so whoever counts the chances wins in the long run. After a win he wants to play again.
const DICE = 'late-dice';
// The king always wins a tenth of his gold, in round numbers. The stake follows from the offer.
const DICE_RULES = { rounds: 3, prizeShare: 0.1, mostPrize: 1000, prizeStep: 10, stakeStep: 5, restDays: 9 };

// The king wins with "from" or more, or with "to" or less, and gets so many times what he can lose.
const DICE_OFFERS = {
  good: [{ from: 8, times: 2.5 }, { from: 7, times: 1.5 }, { from: 6, times: 1 }, { from: 9, times: 3 }, { to: 6, times: 2 }, { to: 7, times: 1 }, { to: 8, times: 1 }],
  bad: [{ from: 8, times: 1 }, { from: 9, times: 2 }, { from: 10, times: 3 }, { to: 6, times: 1 }, { to: 5, times: 2 }, { to: 4, times: 4 }],
};

const DICE_WORDS = {
  name: 'Gambling Gene',
  words: {
    from: 'I throw two dice, Your Majesty. If they make {from} or more, you get {prize} gold. If they make less, you pay me {stake}. Do we play?',
    to: 'I throw two dice, Your Majesty. If they make {to} or less, you get {prize} gold. If they make more, you pay me {stake}. Do we play?',
    againFrom: 'You won yesterday, so I want to play again! With {from} or more you get {prize} gold. With less you pay me {stake}. Do we throw?',
    againTo: 'You won yesterday, so I want to play again! With {to} or less you get {prize} gold. With more you pay me {stake}. Do we throw?',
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

const inSteps = (gold, step) => Math.max(step, Math.round(gold / step) * step);

function moneyOfDice({ offer }, { gold }) {
  const { prizeShare, mostPrize, prizeStep, stakeStep } = DICE_RULES;
  const wanted = Math.min(gold * prizeShare, mostPrize);
  const prize = inSteps(wanted, prizeStep);
  const stake = inSteps(prize / offer.times, stakeStep);
  return { prize, stake };
}

const canPayDice = (own, amounts) => {
  const { stake } = moneyOfDice(own, amounts);
  return takenFromPurse(amounts, stake) === stake;
};

function diceRequest({ own, amounts }) {
  const { round, offer, faces } = own;
  const { from, to } = offer;
  const { words: asked, won, lost, sorry } = DICE_WORDS;
  const isFirst = round === 0;
  const fromWords = isFirst ? asked.from : asked.againFrom;
  const toWords = isFirst ? asked.to : asked.againTo;
  const words = from === undefined ? toWords : fromWords;
  const { prize, stake } = moneyOfDice(own, amounts);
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
  const isLastRound = round === DICE_RULES.rounds - 1;
  const goesOn = accepted && isWon && !isLastRound;
  return goesOn ? newDiceRound(round + 1, day + 1) : null;
}

addLateVisitor(DICE, { name: DICE_WORDS.name, voice: { voice: 'shape', tone: 2 }, look: lateLook('dice') });
addLateStory({
  id: 'dice',
  face: DICE,
  isQuest: false,
  most: { gold: 3000, price: 3000 }, // from the beginning to the end
  restDays: DICE_RULES.restDays,
  words: DICE_WORDS,
  isReady: () => true,
  begin: ({ day }) => newDiceRound(0, day),
  visitorsOf: ({ day, amounts, own }) => (day >= own.comesDay && canPayDice(own, amounts) ? [DICE] : []),
  requestOf: diceRequest,
  answer: answerToDice,
  evening: ({ day, own }) => (day >= own.comesDay ? { own: null } : null), // the king had not enough gold for him today
});
