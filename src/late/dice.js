// Gambling Gene throws two dice. With "luckySum" or less the king wins, with more he loses. Only 15 of the 36 throws are so low, but he can
// win more than he loses. After a win Gene wants to play again on the next day.
const DICE = 'late-dice';
const DICE_RULES = { luckySum: 6, rounds: 3, loses: 'g-20%g(100:120:150:200:250)', wins: 'g30%t(200:200:250:325:400)' }; // see quests/amounts.js

const DICE_WORDS = {
  name: 'Gambling Gene',
  words: {
    first: 'I throw two dice, Your Majesty. If they make {lucky} or less, you win {win} gold. If they make more, you pay me {stake} gold. Do we play?',
    again: 'You won yesterday, so I want to play again! With {lucky} or less you win {win} gold. With more you pay me {stake} gold. Do we throw?',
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

// The gold that he wants when the king loses, and the one that he pays when he wins.
function sumsOfDice(amounts) {
  const { loses, wins } = DICE_RULES;
  const lost = changeOfText(loses, amounts);
  const won = changeOfText(wins, amounts);
  return { stake: -lost.gold, win: won.gold };
}

const canPayDice = (amounts) => amounts.gold >= sumsOfDice(amounts).stake;

function diceRequest({ own, amounts }) {
  const { round, faces } = own;
  const { words: asked, won, lost, sorry } = DICE_WORDS;
  const words = round === 0 ? asked.first : asked.again;
  const { stake, win } = sumsOfDice(amounts);
  const sum = sumOfDice(faces);
  const isWon = isDiceWon(faces);
  const request = {
    words: filled(words, { lucky: DICE_RULES.luckySum, stake, win }), thanks: filled(isWon ? won : lost, { sum }), sorry,
    change: { gold: -stake }, changeIfRefused: {}, dice: { faces },
  };
  return isWon ? { ...request, luckChange: { gold: stake + win } } : request; // his own stake comes back, too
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
  most: { gold: 1200, price: 1000 }, // from the beginning to the end
  restDays: restOfStory('dice'),
  words: DICE_WORDS,
  isReady: ({ amounts }) => canPayDice(amounts),
  begin: ({ day }) => newDiceRound(0, day),
  visitorsOf: ({ day, amounts, own }) => (day >= own.comesDay && canPayDice(amounts) ? [DICE] : []),
  requestOf: diceRequest,
  answer: answerToDice,
  evening: ({ day, own }) => (day >= own.comesDay ? { own: null } : null), // the king had not enough gold for him today
});
