// The Dark One. He asks twice, and every time there are three answers. Which one is right is drawn anew on every visit, so nobody can
// learn it. After the first right guess the king can take a small prize, or play on for the large one. After a wrong one he goes at once
// and there is no gold.
const RIDDLE_ANSWERS = 3;

const RIDDLES = {
  guest: 'the-dark-one',
  prizes: { small: 'g15%t(30:40:60:95:120)', large: 'g50%t(100:130:200:315:400)' }, // see amounts.js
  offer: { ask: '对。 That was right. Take {small} gold and go. Or play on for {large}. But if you are wrong, you get nothing.', answers: ['Take the gold', 'Play on'] },
  first: [
    { ask: '嘘…… Guess right, king, and gold is yours. Three doors stand in the dark. Which one do you open?', answers: ['Left', 'Middle', 'Right'] },
    { ask: '嘘…… Guess right, king, and gold is yours. Three candles burn, and *one of them is mine*. Which one is it?', answers: ['Red', 'White', 'Blue'] },
    { ask: '嘘…… Guess right, king, and gold is yours. Three ravens sit on the wall, and one of them can speak. Which one?', answers: ['First', 'Second', 'Third'] },
    { ask: '嘘…… Guess right, king, and gold is yours. A coin lies under one of three cups. Which cup do you lift?', answers: ['Left', 'Middle', 'Right'] },
  ],
  second: [
    { ask: '好。 Now the last question. Three keys lie here, and only one opens my chest. Which one do you take?', answers: ['Gold', 'Silver', 'Iron'] },
    { ask: '好。 Now the last question. Three paths lead into the forest, and only one leads out again. Where do you go?', answers: ['Left', 'Middle', 'Right'] },
    { ask: '好。 Now the last question. I hold a stone in my hand. What colour is it?', answers: ['White', 'Red', 'Black'] },
    { ask: '好。 Now the last question. There are three bells in the tower, and one of them rings tonight. Which one?', answers: ['Small', 'Middle', 'Big'] },
  ],
};

const OFFER = 1; // the step between the two questions
const TAKE = 0; // the button there that takes the small prize

const isGuessing = ({ questions }) => questions !== undefined;

// Both prizes are worked out like the amounts of a visit.
function addRiddlePrizes(visit) {
  const { small, large } = RIDDLES.prizes;
  const [, smallRule] = readAmount(small);
  const [, largeRule] = readAmount(large);
  visit.plan.prizes = { small: smallRule, large: largeRule };
}

function drawAnswer() {
  const index = Math.floor(Math.random() * RIDDLE_ANSWERS);
  return index;
}

// What he asks on this visit. It is saved, so nobody gets other answers by closing the page. "timesHere" is how often he has been here
// already: he takes his questions in turn. "done" is how many steps are behind the king: 0 the first question, 1 the offer, 2 the last question.
function drawRiddle(timesHere, day) {
  const { first, second } = RIDDLES;
  const questions = [timesHere % first.length, timesHere % second.length];
  const right = [drawAnswer(), drawAnswer()];
  return { day, questions, right, done: 0 };
}

// The request with his questions in it. He says the one that is still open.
function withRiddle(request, { questions: [firstIndex, secondIndex], right: [rightFirst, rightSecond], done }) {
  const { first, offer, second } = RIDDLES;
  const offered = filled(offer.ask, request.prizes);
  const steps = [first[firstIndex], { ...offer, ask: offered }, second[secondIndex]];
  const asks = steps.map(({ ask }) => ask);
  const answers = steps.map((step) => step.answers);
  const said = spokenWords(asks[done]);
  return { ...request, ...said, questions: { asks, answers, right: [rightFirst, undefined, rightSecond], done } };
}

// What a button does in this step: { goesOn: true }, or { accepted, gold } when it is over.
function resultOfGuess({ questions, prizes }, done, index) {
  if (done === OFFER) return index === TAKE ? { accepted: true, gold: prizes.small } : { goesOn: true };
  const isRight = index === questions.right[done];
  if (!isRight) return { accepted: false, gold: 0 };
  return done < OFFER ? { goesOn: true } : { accepted: true, gold: prizes.large };
}

function withPrize(request, gold) {
  const change = { ...request.change, gold };
  return { ...request, change };
}
