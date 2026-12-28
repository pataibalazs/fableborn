// Two sculptors, one after the other, and both make a statue of the king. The first one is cheap, and his statue is terribly
// ugly: his little model shows it, but he does not say it. Strangers pay to see it, and the people are ashamed of it. The second
// one is expensive, and his statue is beautiful. Both are deals like all the others, see quests/missions.js. But when the people
// are unhappy, they pull the statue down.
const STATUE_RULES = { fallsBelow: 30, joyOfFall: 3, restDays: 40 }; // happiness, days
const STATUE_ASKED = 'ugly-statue-asked'; // among the facts of the stories, because they are saved

const STATUES = {
  'sculptor-ugly': {
    story: 'statue-ugly', name: 'Chip Crookedeye', voice: { voice: 'woody', tone: 3 },
    title: 'The strange statue', leastGold: 400,
    price: { gold: -200 }, everyEvening: { gold: 8, happiness: -1 },
    words: 'I make a big statue of you for only 200 gold, Your Majesty! Here is a small one, so you can see it. Strangers will pay to look at it every evening. Do you want it?',
    thanks: 'Wonderful! I start with the nose. It will be very big.', sorry: 'Then I keep the small one. It looks at me at night.',
    stop: {
      words: 'You want to take my statue away, Your Majesty? Strangers come from far away to laugh at it, and they pay! May it stay where it is?',
      thanks: 'I knew that you would get used to it.', sorry: 'Then I put it in my garden. The birds will stay away.',
    },
    evenings: [
      'Strangers paid to see the ugly statue. Your people looked away.',
      'A few travellers came because of the statue. They laughed and paid.',
      'The statue brought some gold again. The town is a little ashamed.',
      'Somebody put a sack over the statue. The strangers paid anyway.',
    ],
    fall: 'The people were angry and pulled the ugly statue down.',
  },
  'sculptor-fine': {
    story: 'statue-fine', name: 'Marian Marble', voice: { voice: 'robin', tone: 1 },
    title: 'The beautiful statue', leastGold: 1200, isSecond: true,
    price: { gold: -600 }, everyEvening: { gold: 20, happiness: 2 },
    words: 'I make a statue of you out of white marble, Your Majesty. It costs 600 gold and brings visitors every evening. But unhappy people pull statues down. Shall I make it?',
    thanks: 'Thank you. It will still stand when we are all gone.', sorry: 'Then the marble stays in the mountain. It can wait.',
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

function addStatue(id, { story, name, voice, title, leastGold, isSecond = false, price, everyEvening, words, thanks, sorry, stop, evenings, fall }) {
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

    isReady({ amounts, effects, facts }) {
      const hasNone = effects.missionOf(id) === undefined;
      const isCalm = moodOf(amounts) === 'calm';
      const isHisTurn = !isSecond || facts.has(STATUE_ASKED);
      return hasNone && isCalm && isHisTurn && amounts.gold >= leastGold;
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
    answer({ accepted, facts }) {
      facts.add(STATUE_ASKED);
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
