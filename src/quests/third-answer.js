// A third answer beside the yes and the no: cheeky, rare, and only for guests where it makes sense. Its button stands between the other
// two and has the key S. For the guest it is a no with other words, so nothing of his deal begins, but something else happens.
//   request.third = { label, thanks, change, mood, evening, dice }
//   label     what stands on the button, 14 letters at most, or three buttons do not fit side by side
//   thanks    what the guest says to it
//   change    what it changes at once, may be left out
//   mood      'sad' when the guest does not like it, otherwise he is happy
//   evening   { change, line }: what happens this evening because of it, told on a card of its own
//   dice      { faces }: they roll before he says how it went
// When luck decides, "outcomes" is a list of such answers, and each has a "share": how often it comes, all together 1.
const THIRD_KEY = 's';

// Ideas for more guests, see third-ideas.js. Only those whose id stands in this list have the button in the game: the owner picks them.
const approvedThirds = [];

// With her the king can flirt, one answer for each visit.
const FLIRTS = {
  'lumber-jill': {
    change: { happiness: 1 }, // the whole court has heard it
    replies: [
      'That is sweet, Your Majesty. But I only work with wood.',
      'I still only love wood, Your Majesty. You have no leaves.',
      'You are nice, Your Majesty. But you are not a tree. Sorry.',
      'That was nice, Your Majesty. My axe heard it, too.',
      'You make me smile, Your Majesty. But I must go back to my trees.',
    ],
  },
};

function flirtWith(id, index) {
  const { replies, change } = FLIRTS[id];
  return { label: 'Flirt', thanks: replies[index], change };
}

// "luck" is a number from 0 to 1, below 1.
function outcomeOfThird({ outcomes }, luck) {
  let passed = 0;
  const reached = outcomes.find(({ share }) => {
    passed += share;
    return luck < passed;
  });
  return reached ?? outcomes.at(-1);
}

// The king has pressed the third button: the same request with what comes of it.
function withThird(request, luck = Math.random()) {
  const { third } = request;
  const answer = third.outcomes ? outcomeOfThird(third, luck) : third;
  const { thanks, change = {}, mood = 'happy', evening, dice } = answer;
  return { ...request, sorry: thanks, changeIfRefused: change, isThird: true, moodOfThird: mood, eveningOfThird: evening, diceOfThird: dice };
}

// Long last words stay longer. Returns the seconds on top of the usual ones, for the language of the player.
const SHORT_ANSWER = 40; // letters that can be read in the usual time
const SECONDS_PER_LETTER = 0.05;

function moreTimeToRead({ thanks, sorry }, accepted) {
  const english = accepted ? thanks : sorry;
  const words = translated(english);
  const moreLetters = Math.max(0, words.length - SHORT_ANSWER);
  return moreLetters * SECONDS_PER_LETTER;
}

// The dice that roll after this answer, or undefined.
function diceOfAnswer(request, accepted) {
  if (accepted) return request.dice;
  return request.isThird ? request.diceOfThird : undefined;
}

// How the guest looks after an answer.
function moodOfAnswer(request, accepted) {
  if (request.isThird) return request.moodOfThird;
  return accepted ? 'happy' : 'sad';
}
