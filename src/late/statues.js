// A sculptor makes a beautiful statue of the king. She takes half of the gold for it, and it brings no gold, only happiness every
// evening. It is a deal like all the others, see quests/missions.js. But when the people are unhappy, they pull the statue down.
const STATUE_RULES = { fallsBelow: 30, joyOfFall: 3, restDays: 40 }; // happiness, days

const STATUES = {
  'sculptor-fine': {
    story: 'statue-fine', name: 'Marian Marble', voice: { voice: 'robin', tone: 1 },
    title: 'The beautiful statue', leastGold: 1000, // so many must be there before she comes
    price: { share: 0.5, least: 500 }, everyEvening: { happiness: 3 },
    words: 'I make statues like this one, Your Majesty! A big one of you costs {price} gold, and your people are happy about it every evening. But unhappy people pull statues down. Shall I make it?',
    thanks: 'Thank you. It will still stand when we are all gone.', sorry: 'Then I make a statue of another king.',
    stop: {
      words: 'Your statue has to go, Your Majesty? People come from other countries to see it, and your town is proud of it. May it stay?',
      thanks: 'Thank you. I polish it once more.', sorry: 'Then I carry it home, very carefully.',
    },
    evenings: [
      'Many visitors came to see your statue. Your people are proud of it.',
      'A family travelled for two days to see the statue. They were not disappointed.',
      'Children sat under the statue all day. One of them wants to be a king, too.',
      'Painters came to draw your statue. Your people watched them proudly.',
    ],
    fall: 'The people were so unhappy that they pulled your beautiful statue down.',
  },
};

// Half of the gold, in round numbers.
function priceOfStatue({ share, least }, { gold }) {
  const part = Math.floor((gold * share) / 10) * 10;
  return Math.max(least, part);
}

function addStatue(id, { story, name, voice, title, leastGold, price, everyEvening, words, thanks, sorry, stop, evenings, fall }) {
  const look = lateLook(id);
  const stopVisit = { ...stop, ...spokenWords(stop.words) };
  MISSIONS[id] = { title, evenings: OPEN_END, isOpen: true, everyEvening: [everyEvening] };
  EVENING_LINES_OF_MISSIONS[id] = evenings;
  MISSION_WORDS[id] = { voice, stop: stopVisit };
  addLateVisitor(id, { name, voice, look });
  addLateVisitor(`${STOP_VISIT}${id}`, { name, voice, look, visit: stopVisit });

  addLateStory({
    id: story,
    restDays: STATUE_RULES.restDays,
    face: id,
    words: { title, words, thanks, sorry, stop, evenings, fall },
    most: { price: price.least }, // whoever has more gold pays a share of it, so nobody falls deeper into debt by it

    isReady({ amounts, effects }) {
      const hasNone = effects.missionOf(id) === undefined;
      const isCalm = moodOf(amounts) === 'calm';
      return hasNone && isCalm && amounts.gold >= leastGold;
    },

    begin() {
      return { state: 'asks' };
    },

    visitorsOf({ amounts, own }) {
      return own.state === 'asks' && amounts.gold >= leastGold ? [id] : [];
    },

    requestOf({ amounts }) {
      const mission = missionOf(id, 0);
      const gold = priceOfStatue(price, amounts);
      return { words: filled(words, { price: gold }), thanks, sorry, change: { gold: -gold }, changeIfRefused: {}, mission };
    },

    // With a yes the deal begins like every other one, see Audience.begin().
    answer({ accepted }) {
      return accepted ? { state: 'stands' } : null;
    },

    evening({ amounts, own, effects }) {
      if (own.state === 'asks') return { own, change: {} };
      const deal = effects.missionOf(id);
      if (!deal) return { own: null, change: {} }; // the king has ended it himself
      const isSafe = amounts.happiness >= STATUE_RULES.fallsBelow;
      if (isSafe) return { own, change: {} };
      effects.stop(id);
      effects.showInList(id); // no picture on which it still stands
      return { own: null, change: { happiness: STATUE_RULES.joyOfFall }, title, line: fall, picture: `${story}-bad` };
    },
  });
}

Object.entries(STATUES).forEach(([id, statue]) => addStatue(id, statue));
