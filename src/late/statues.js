// A sculptor makes a beautiful statue of the king. Visitors pay to see it, and the people are proud of it. It is a deal like all
// the others, see quests/missions.js. But when the people are unhappy, they pull the statue down.
const STATUE_RULES = { fallsBelow: 30, joyOfFall: 3, restDays: 40 }; // happiness, days

const STATUES = {
  'sculptor-fine': {
    story: 'statue-fine', name: 'Marian Marble', voice: { voice: 'robin', tone: 1 },
    title: 'The beautiful statue', leastGold: 1200,
    price: { gold: -600 }, everyEvening: { gold: 20, happiness: 2 },
    words: 'I make a big, beautiful statue of you, Your Majesty. It costs 600 gold, and visitors pay to see it every evening. But unhappy people pull statues down. Shall I make it?',
    thanks: 'Thank you. It will still stand when we are all gone.', sorry: 'Then I make a statue of another king.',
    stop: {
      words: 'Your statue has to go, Your Majesty? People come from other countries to see it, and your town is proud of it. May it stay?',
      thanks: 'Thank you. I polish it once more.', sorry: 'Then I carry it home, very carefully.',
    },
    evenings: [
      'Many visitors came to see your statue. Your people are proud of it.',
      'A family travelled for two days to see the statue. They paid gladly.',
      'Children sat under the statue all day. The visitors brought gold.',
      'Painters came to draw your statue, and they paid for the evening.',
    ],
    fall: 'The people were so unhappy that they pulled your beautiful statue down.',
  },
};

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
    most: { price: -price.gold, goldEveryEvening: everyEvening.gold },

    isReady({ amounts, effects }) {
      const hasNone = effects.missionOf(id) === undefined;
      const isCalm = moodOf(amounts) === 'calm';
      return hasNone && isCalm && amounts.gold >= leastGold;
    },

    begin() {
      return { state: 'asks' };
    },

    visitorsOf({ own }) {
      return own.state === 'asks' ? [id] : [];
    },

    requestOf() {
      const mission = missionOf(id, 0);
      return { words, thanks, sorry, change: { ...price }, changeIfRefused: {}, mission };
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
