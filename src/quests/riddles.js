// The Dark One. He asks twice, and every time there are three answers. Which one is right is drawn anew on every visit, so nobody can
// learn it: the first right guess leads to the second question, and only the second one brings the gold. After a wrong one he goes at once.
const RIDDLE_ANSWERS = 3;

const RIDDLES = {
  guest: 'the-dark-one',
  first: [
    { ask: '嘘…… Guess right two times, king, and gold is yours. Three doors stand in the dark. Which one do you open?', answers: ['Left', 'Middle', 'Right'] },
    { ask: '嘘…… Guess right two times, king, and gold is yours. Three candles burn, and *one of them is mine*. Which one is it?', answers: ['Red', 'White', 'Blue'] },
    { ask: '嘘…… Guess right two times, king, and gold is yours. Three ravens sit on the wall, and one of them can speak. Which one?', answers: ['First', 'Second', 'Third'] },
    { ask: '嘘…… Guess right two times, king, and gold is yours. A coin lies under one of three cups. Which cup do you lift?', answers: ['Left', 'Middle', 'Right'] },
  ],
  second: [
    { ask: '对。 That was right. Now the last question. Three keys lie here, and only one opens my chest. Which one do you take?', answers: ['Gold', 'Silver', 'Iron'] },
    { ask: '对。 That was right. Now the last question. Three paths lead into the forest, and only one leads out again. Where do you go?', answers: ['Left', 'Middle', 'Right'] },
    { ask: '对。 That was right. Now the last question. I hold a stone in my hand. What colour is it?', answers: ['White', 'Red', 'Black'] },
    { ask: '对。 That was right. Now the last question. There are three bells in the tower, and one of them rings tonight. Which one?', answers: ['Small', 'Middle', 'Big'] },
  ],
};

const isGuessing = ({ questions }) => questions !== undefined;

function drawAnswer() {
  const index = Math.floor(Math.random() * RIDDLE_ANSWERS);
  return index;
}

// What he asks on this visit. It is saved, so nobody gets other answers by closing the page. "timesHere" is how often he has been here
// already: he takes his questions in turn. "done" is how many have been guessed.
function drawRiddle(timesHere, day) {
  const { first, second } = RIDDLES;
  const questions = [timesHere % first.length, timesHere % second.length];
  const right = [drawAnswer(), drawAnswer()];
  return { day, questions, right, done: 0 };
}

// The request with his questions in it. He says the one that is still open.
function withRiddle(request, { questions: [firstIndex, secondIndex], right, done }) {
  const asked = [RIDDLES.first[firstIndex], RIDDLES.second[secondIndex]];
  const asks = asked.map(({ ask }) => ask);
  const answers = asked.map((riddle) => riddle.answers);
  const said = spokenWords(asks[done]);
  return { ...request, ...said, questions: { asks, answers, right, done } };
}
