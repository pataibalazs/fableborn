// A secret group works against the king. Its people come one by one, quite ordinary, and do some small kindness for nothing. Whoever
// of them gets a yes does terrible damage in the evening. The card of the evening says what somebody did, but never who it was, and
// its picture is always the same, see deals/crown-pictures.js. On the next morning the herald warns the king: some of them wear a
// sign, the others talk strangely, but he does not say more. When nothing happens, he says nothing. The sign is a small scarf with
// three points, see cast/crown-looks.js. After a no nothing happens.
const CROWN_RULES = {
  chance: 0.35, // that one of them comes on a day, when the last trap is long enough ago
  restDays: 40, // after all of them have been here
  step: 5, // everything is taken in round numbers
  joy: 2, // the kindness is real, so nothing seems wrong until the evening
};

// "takes" is a share of what the king has, but at least so much. "happiness" is lost as it stands.
const CROWN_PEOPLE = {
  'crown-cookies': {
    name: 'Nana Crumbs', voice: { voice: 'robin', tone: -3 },
    words: 'I baked far too many cookies today, Your Majesty. May I give them to the people in your castle?',
    thanks: 'How nice! They are still warm.', sorry: 'Then my neighbours get them.',
    takes: { good: 'gold', share: 0.5, least: 200 },
    damage: 'A secret group is at work in your town. Somebody put a sleeping powder into the cookies. While your guards slept, {lost} gold was carried away.',
    again: 'The secret group was at work again. Somebody put a sleeping powder into the cookies. While your guards slept, {lost} gold was carried away.',
  },
  'crown-broom': {
    name: 'Toby Sweep', voice: { voice: 'ben', tone: 1 },
    words: 'So many leaves have fallen into your courtyard, Your Majesty. I have time today. May I sweep them up?',
    thanks: 'Gladly! I like the fresh air.', sorry: 'Then I leave them to the wind.',
    takes: { good: 'bread', share: 0.5, least: 40 },
    damage: 'A secret group is at work in your town. Somebody swept the courtyard and secretly left your granary open. Mice ate {lost} loaves.',
    again: 'The secret group was at work again. Somebody swept the courtyard and secretly left your granary open. Mice ate {lost} loaves.',
  },
  'crown-candles': {
    name: 'Wendy Wick', voice: { voice: 'robin', tone: 1 },
    words: 'The old people see badly in the dark, Your Majesty. I have made lanterns. May I hang them up in the streets?',
    thanks: 'Thank you! They will be so glad.', sorry: 'Then my grandmother gets them.',
    takes: { good: 'wood', share: 0.5, least: 40 },
    damage: 'A secret group is at work in your town. Somebody secretly hung a lantern right above your wood, and {lost} wood burned.',
    again: 'The secret group was at work again. Somebody secretly hung a lantern right above your wood, and {lost} wood burned.',
  },
  'crown-song': {
    name: 'Melody Reed', voice: { voice: 'robin', tone: 3 },
    words: 'I sing with the children of the town every week, Your Majesty. May we practise in your garden today?',
    thanks: 'Wonderful! They are waiting outside already.', sorry: 'Then we sing in the meadow.',
    happiness: -20,
    damage: 'A secret group is at work in your town. Somebody taught the children a song that laughs at you, and now the whole town sings it.',
    again: 'The secret group was at work again. Somebody taught the children a song that laughs at you, and now the whole town sings it.',
  },
  'crown-bell': {
    name: 'Tim Toller', voice: { voice: 'gus', tone: 2 },
    words: 'The big bell in the tower squeaks, Your Majesty. I can oil it for you. May I go up?',
    thanks: 'Good! I have the oil with me.', sorry: 'All right. It has always squeaked.',
    happiness: -15,
    damage: 'A secret group is at work in your town. Somebody broke the big bell instead of oiling it. It rang all night, and nobody could sleep.',
    again: 'The secret group was at work again. Somebody broke the big bell instead of oiling it. It rang all night, and nobody could sleep.',
  },
  'crown-letters': {
    name: 'Walter Quill', voice: { voice: 'ben', tone: -2 },
    words: 'I am visiting my sister in the next town today, Your Majesty. Shall I take your letters along?',
    thanks: 'Gladly! It is on my way.', sorry: 'All right. Then I only take the cake.',
    takes: { good: 'gold', share: 0.3, least: 150 },
    damage: 'A secret group is at work in your town. Somebody wrote rude words into your letters. To make peace with the neighbours you paid {lost} gold.',
    again: 'The secret group was at work again. Somebody wrote rude words into your letters. To make peace with the neighbours you paid {lost} gold.',
  },
  // These three wear no sign. Only a strange word in what they say, written in italics, gives them away. Nobody explains it.
  'crown-apples': {
    name: 'Russet Rob', voice: { voice: 'gus', tone: 0 },
    words: '_FTK_, Your Majesty! My trees are full of apples this year. May I put a big barrel of them in your courtyard for everybody?',
    thanks: 'Enjoy them! They are very sweet.', sorry: 'Then I make juice out of them.',
    takes: { good: 'gold', share: 0.4, least: 200 },
    damage: 'A secret group is at work in your town. Somebody brought a barrel of apples, and under the apples a thief was hiding. In the morning {lost} gold was gone.',
    again: 'The secret group was at work again. Somebody brought a barrel of apples, and under the apples a thief was hiding. In the morning {lost} gold was gone.',
  },
  'crown-signs': {
    name: 'Sally Signpost', voice: { voice: 'robin', tone: 2 },
    words: 'Strangers often get lost here, Your Majesty. I have painted new signposts for them. May I put them up today? _FTS!_',
    thanks: 'Lovely! Now everybody finds the way.', sorry: 'Then they have to keep asking.',
    takes: { good: 'bread', share: 0.5, least: 40 },
    damage: 'A secret group is at work in your town. Somebody turned all the signposts round. Your bread carts drove to the wrong town, and {lost} loaves are gone.',
    again: 'The secret group was at work again. Somebody turned all the signposts round. Your bread carts drove to the wrong town, and {lost} loaves are gone.',
  },
  'crown-news': {
    name: 'Reed Aloud', voice: { voice: 'ben', tone: -4 },
    words: '_FTC_, Your Majesty! Many people here cannot read. May I read the news to them in the square tonight? I like doing it.',
    thanks: 'Very good! I will speak slowly.', sorry: 'Then I read to my grandson.',
    takes: { good: 'people', share: 0.15, least: 15 },
    damage: 'A secret group is at work in your town. Somebody read out in the square that the town will soon burn down. It was a lie, but {lost} people moved away.',
    again: 'The secret group was at work again. Somebody read out in the square that the town will soon burn down. It was a lie, but {lost} people moved away.',
  },
};

const UNKNOWN_FACE = 'herald'; // whoever it was is not shown
const CROWN_PICTURE = 'crown-meeting'; // the same on every evening, only the words are others
const CROWN_WORDS = {
  warning: 'Yesterday was no accident, Your Majesty! Two kinds of such people walk among us. Some wear a secret sign. The others only talk strangely: they are the greatest riddle. *Watch out!*',
  nextWarning: 'They have struck again, Your Majesty! Remember: some of them wear a sign, and the others talk strangely. The second kind is the greatest riddle. Look and listen closely!',
  title: 'The secret group',
};

// In the order in which they come. Nobody can know it.
function shuffledPeople() {
  const people = Object.keys(CROWN_PEOPLE);
  const tickets = people.map((id) => ({ id, ticket: Math.random() }));
  tickets.sort((one, other) => one.ticket - other.ticket);
  return tickets.map(({ id }) => id);
}

// Never more than there is, and never more than a trap may take of the gold.
function lostToCrown({ good, share, least }, amounts) {
  const { step } = CROWN_RULES;
  const part = Math.floor((amounts[good] * share) / step) * step;
  const wanted = Math.max(least, part);
  if (good === 'gold') return takenFromPurse(amounts, wanted);
  return Math.min(wanted, Math.max(0, amounts[good]));
}

// { change, line } of the evening after a yes.
function damageOfCrown(id, amounts, isFirst = true) {
  const { takes, happiness, damage, again } = CROWN_PEOPLE[id];
  const told = isFirst ? damage : again;
  if (!takes) return { change: { happiness }, line: told };
  const lost = lostToCrown(takes, amounts);
  return { change: { [takes.good]: -lost }, line: filled(told, { lost }) };
}

Object.entries(CROWN_PEOPLE).forEach(([id, { name, voice }]) => {
  addLateVisitor(id, { name, voice, look: lateLook(id) });
});

addLateStory({
  id: 'crown',
  isTrapEachTime: true,
  restDays: CROWN_RULES.restDays,
  words: { ...CROWN_WORDS, people: CROWN_PEOPLE },
  isReady: () => true,

  // "strikes" is how often they have done damage, and "hasStruck" is true on the morning after it.
  begin: () => ({ left: shuffledPeople(), strikes: 0 }),

  announces({ own }) {
    const { hasStruck, strikes } = own;
    if (!hasStruck) return undefined;
    return strikes === 1 ? CROWN_WORDS.warning : CROWN_WORDS.nextWarning;
  },

  // On the day of a warning nobody of them comes.
  visitorsOf({ day, own, audience }) {
    const { left, hasStruck } = own;
    const [next] = left;
    const mayCome = next !== undefined && !hasStruck && audience.late.hasTrapRested(day);
    return mayCome && Math.random() < CROWN_RULES.chance ? [next] : [];
  },

  requestOf({ visitorId }) {
    const { words, thanks, sorry } = CROWN_PEOPLE[visitorId];
    return { words, thanks, sorry, change: { happiness: CROWN_RULES.joy }, changeIfRefused: {} };
  },

  answer({ visitorId, accepted, own }) {
    const { strikes } = own;
    const left = own.left.filter((id) => id !== visitorId);
    if (accepted) return { left, strikes, tricked: visitorId };
    return left.length > 0 ? { left, strikes } : null;
  },

  evening({ own, amounts }) {
    const { left, strikes, tricked } = own;
    if (!tricked) {
      const next = left.length > 0 ? { left, strikes } : null;
      return { own: next, change: {} };
    }
    const isFirst = strikes === 0;
    const { change, line } = damageOfCrown(tricked, amounts, isFirst);
    const next = { left, strikes: strikes + 1, hasStruck: true };
    return { own: next, change, line, title: CROWN_WORDS.title, look: UNKNOWN_FACE, picture: CROWN_PICTURE };
  },
});
