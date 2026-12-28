// Two brothers with a map each, and one of them lies. The first guest of that day knows some gossip: for a few coins she says a
// rhyme, and whoever thinks about it and listens to both brothers knows which map is the right one.
const GOSSIP = 'late-gossip';
const TREASURE_MAPS = { mountain: 'late-treasure-left', lake: 'late-treasure-right' };
const TREASURE_RULES = { map: 250, secondMap: 500, treasure: 700, gossip: 30, leastGold: 800, restDays: 16 };

// " / " begins a new line. rhymes[place]: the treasure is there, so the other brother lies.
const TREASURE_WORDS = {
  gossip: {
    name: 'The One Who Hears It All', words: 'I know some gossip, Your Majesty! Two brothers with treasure maps are on their way to you. For a few coins I tell you what the wind sang to me.',
    thanks: 'Then listen well, and think about it!', sorry: 'As you like. Then the wind sings for somebody else.',
  },
  rhymes: {
    mountain: [
      'The net brings up weeds and an old wet shoe, / the eagle has gold in its daily view.',
      'The apple is red, but a worm lives inside, / in green grass the truth has a good place to hide.',
      'Goats like to dance on a golden chest, / no fish ever swam there to have a rest.',
    ],
    lake: [
      'High up there is nothing but wind and snow, / but frogs sit and sing in a golden glow.',
      'Green cherries are sour, so leave them alone, / the red ones are sweet right down to the stone.',
      'Leave the rope at home and put on your boots, / the gold is asleep between wet old roots.',
    ],
  },
  brothers: {
    mountain: {
      name: 'Monty Digwell', words: 'The treasure is under the mountain, Your Majesty, where the goats climb! My brother in the red shirt tells you nonsense. My map costs {price} gold.',
      again: { words: 'You bought the map of my brother in the red shirt? Then you need mine even more, Your Majesty! The treasure is under the mountain. Now it costs {price} gold.' },
      found: 'You dug under the mountain and found {treasure} gold!', empty: 'You dug under the mountain. There was only an empty hole.',
    },
    lake: {
      name: 'Wade Digwell', words: 'The treasure is beside the lake, Your Majesty, where the frogs sit! My brother in the green shirt tells you nonsense. My map costs {price} gold.',
      again: { words: 'You bought the map of my brother in the green shirt? Then you need mine even more, Your Majesty! The treasure is beside the lake. Now it costs {price} gold.' },
      found: 'You dug beside the lake and found {treasure} gold!', empty: 'You dug beside the lake. There was only an empty hole.',
    },
  },
  thanks: 'A good choice, Your Majesty! Dig deep!',
  sorry: 'Then somebody else will be rich, Your Majesty.',
  missed: { mountain: 'Somebody else found the treasure. It was under the mountain.', lake: 'Somebody else found the treasure. It was beside the lake.' },
};

const placeOfBrother = (visitorId) => (visitorId === TREASURE_MAPS.lake ? 'lake' : 'mountain');

function beginTreasure() {
  const place = Math.random() < 0.5 ? 'mountain' : 'lake';
  const rhyme = pickLine(TREASURE_WORDS.rhymes[place]);
  return { place, rhyme, isRhymeKnown: false, bought: [] };
}

function gossipRequest({ rhyme }) {
  const { words, thanks, sorry } = TREASURE_WORDS.gossip;
  return { words, thanks, sorry, riddle: rhyme, change: { gold: -TREASURE_RULES.gossip }, changeIfRefused: {} };
}

// Whoever has one map already pays more for the other, so nobody gets rich by buying both.
function mapRequest(place, { isRhymeKnown, rhyme, bought }) {
  const { brothers, thanks, sorry } = TREASURE_WORDS;
  const { words, again } = brothers[place];
  const isSecond = bought.length > 0;
  const price = isSecond ? TREASURE_RULES.secondMap : TREASURE_RULES.map;
  const said = filled(isSecond ? again.words : words, { price });
  const request = { words: said, thanks, sorry, change: { gold: -price }, changeIfRefused: {} };
  return isRhymeKnown ? { ...request, note: rhyme } : request;
}

function answerAboutTreasure({ visitorId, accepted, own }) {
  const isBrother = visitorId !== GOSSIP;
  const next = isBrother ? { ...own, isMapOffered: true } : own;
  if (!accepted) return next;
  if (!isBrother) return { ...next, isRhymeKnown: true };
  return { ...next, bought: [...own.bought, placeOfBrother(visitorId)] };
}

function eveningOfTreasure({ own }) {
  const { place, bought, isMapOffered } = own;
  if (!isMapOffered) return null; // there was no place for the brothers yet
  const { brothers, missed } = TREASURE_WORDS;
  if (bought.length === 0) return { own: null, look: TREASURE_MAPS[place], line: missed[place] };
  const isFound = bought.includes(place);
  const [dugAt] = isFound ? [place] : bought;
  const { name, found, empty } = brothers[dugAt];
  const card = { own: null, look: TREASURE_MAPS[dugAt], title: name };
  if (!isFound) return { ...card, line: empty, picture: 'treasure-bad' };
  const { treasure } = TREASURE_RULES;
  return { ...card, change: { gold: treasure }, line: filled(found, { treasure }), picture: 'treasure-good' };
}

addLateVisitor(GOSSIP, { name: TREASURE_WORDS.gossip.name, voice: { voice: 'tilda', tone: 1 }, look: lateLook('gossip') });
addLateVisitor(TREASURE_MAPS.mountain, { name: TREASURE_WORDS.brothers.mountain.name, voice: { voice: 'ben', tone: 2 }, look: lateLook('treasure-left') });
addLateVisitor(TREASURE_MAPS.lake, { name: TREASURE_WORDS.brothers.lake.name, voice: { voice: 'ben', tone: 4 }, look: lateLook('treasure-right') });
addLateStory({
  id: 'treasure',
  face: TREASURE_MAPS.mountain,
  isQuest: false,
  most: { gold: 700, price: 780 }, // from the beginning to the end
  restDays: TREASURE_RULES.restDays,
  words: TREASURE_WORDS,
  isReady: ({ amounts }) => amounts.gold >= TREASURE_RULES.leastGold,
  begin: beginTreasure,
  visitorsOf: () => [`first:${GOSSIP}`, TREASURE_MAPS.mountain, TREASURE_MAPS.lake],
  requestOf: ({ visitorId, own }) => (visitorId === GOSSIP ? gossipRequest(own) : mapRequest(placeOfBrother(visitorId), own)),
  answer: answerAboutTreasure,
  evening: eveningOfTreasure,
});
