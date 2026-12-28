// A secret group works against the king. Its people come one by one, and ask for the same small things as everybody else, so nobody
// notices them. Whoever of them gets a yes does terrible damage in the evening. The card of the evening says what has happened, but
// never how or through whom, and its picture is always the same, see deals/crown-pictures.js. On the next morning the herald warns
// the king: some of them wear a sign, the others talk strangely, but he does not say more. When nothing happens, he says nothing.
// The sign is a small scarf with three points, see cast/crown-looks.js. After a no nothing happens.
const CROWN_RULES = {
  chance: 0.35, // that one of them comes on a day, when the last trap is long enough ago
  restDays: 40, // after all of them have been here
  step: 5, // everything is taken in round numbers
};

// "change" is what a yes brings at once, as with every usual guest. "takes" is a share of what the king has, but at least so much.
// "happiness" is lost as it stands. The evening only tells what has happened, not how, so the king has to find out himself who it
// was.
const CROWN_PEOPLE = {
  'crown-cookies': {
    name: 'Nana Crumbs', voice: { voice: 'robin', tone: -3 },
    words: 'My whole street comes to supper tonight, Your Majesty, and I have only TWO chairs! I need 10 loaves, you can eat them standing. May I have them?',
    thanks: 'Thank you! I will keep one chair for you.', sorry: 'Then I can only offer the two chairs.',
    change: { bread: -10, happiness: 4 },
    takes: { good: 'people', share: 0.15, least: 20 }, happiness: -15,
    damage: 'A secret group is at work in your town. Some people suddenly got food poisoning.',
    again: 'The secret group was at work again. Some people suddenly got food poisoning.',
  },
  'crown-broom': {
    name: 'Toby Sweep', voice: { voice: 'ben', tone: 1 },
    words: 'I have swept my yard twice today, Your Majesty, and now the hens are angry with me. I will do yours for a few coins. May I?',
    thanks: 'Great! The hens say thank you, too.', sorry: 'Then I will go home to the hens.',
    change: { gold: -10, happiness: 3 },
    takes: { good: 'bread', share: 0.7, least: 70 },
    damage: 'A secret group is at work in your town. This morning there was enough bread, and now there is hardly any.',
    again: 'The secret group was at work again. This morning there was enough bread, and now there is hardly any.',
  },
  'crown-candles': {
    name: 'Wendy Wick', voice: { voice: 'robin', tone: 1 },
    words: 'Last night I said good evening to my neighbour, Your Majesty. It was a barrel! Our street needs a lantern, that is a few coins. Will you help?',
    thanks: 'Thank you! Tonight I will greet the right one.', sorry: 'Then I will greet the barrel again.',
    change: { gold: -15, happiness: 4 },
    takes: { good: 'wood', share: 0.7, least: 100 },
    damage: 'A secret group is at work in your town. Where the big pile of wood was, there is only an empty place.',
    again: 'The secret group was at work again. Where the big pile of wood was, there is only an empty place.',
  },
  'crown-song': {
    name: 'Melody Reed', voice: { voice: 'robin', tone: 3 },
    words: 'We have a new song, Your Majesty, and EVERYBODY sings it differently! It takes a few coins for a drummer, and tonight we practise in the square. All right?',
    thanks: 'Wonderful! Open your window tonight!', sorry: 'Then I will drum on my knees.',
    change: { gold: -20, happiness: 5 },
    happiness: -30,
    damage: 'A secret group is at work in your town. People whisper behind your back, and fall silent when you look.',
    again: 'The secret group was at work again. People whisper behind your back, and fall silent when you look.',
  },
  'crown-bell': {
    name: 'Tim Toller', voice: { voice: 'gus', tone: 2 },
    words: 'Everybody slides off the bench by the well, Your Majesty. One leg is too short! I will mend it, I only need 5 logs. Shall I?',
    thanks: 'Thank you! I will do it today.', sorry: 'Then we will keep sliding.',
    change: { wood: -5, happiness: 3 },
    happiness: -25,
    damage: 'A secret group is at work in your town. Everybody is angry, and nobody knows why.',
    again: 'The secret group was at work again. Everybody is angry, and nobody knows why.',
  },
  'crown-letters': {
    name: 'Walter Quill', voice: { voice: 'ben', tone: -2 },
    words: 'I am taking a letter to my sister behind the mountain, Your Majesty. It only says good day! It is a long way, 5 loaves long. May I have them?',
    thanks: 'Thank you! I will eat the first one at the gate.', sorry: 'Then I will shout it from the mountain.',
    change: { bread: -5, happiness: 3 },
    takes: { good: 'gold', share: 0.5, least: 300 },
    damage: 'A secret group is at work in your town. A big bill came from far away, and it had to be paid.',
    again: 'The secret group was at work again. A big bill came from far away, and it had to be paid.',
  },
  // These three wear no sign. Only a strange word in what they say, written in italics, gives them away. Nobody explains it.
  'crown-apples': {
    name: 'Russet Rob', voice: { voice: 'gus', tone: 0 },
    words: '_FTK_, Your Majesty! I have so many apples this year that I even bake them into my bread. 15 loaves are yours for a few coins. Shall I bring them in?',
    thanks: 'Coming! They are still warm.', sorry: 'Then I eat apple bread until spring.',
    change: { gold: -20, bread: 15 },
    takes: { good: 'gold', share: 0.5, least: 300 },
    damage: 'A secret group is at work in your town. They count the gold again and again, but a lot of it is missing.',
    again: 'The secret group was at work again. They count the gold again and again, but a lot of it is missing.',
  },
  'crown-signs': {
    name: 'Sally Signpost', voice: { voice: 'robin', tone: 2 },
    words: 'Three people have walked past our gate twice, Your Majesty. They want to live here and cannot find the way in! Give me 6 logs, and I will make signs. All right? _FTS!_',
    thanks: 'Thank you! I will paint nice big arrows.', sorry: 'Then I will stand on the road and wave.',
    change: { wood: -6, people: 3 },
    takes: { good: 'bread', share: 0.7, least: 70 },
    damage: 'A secret group is at work in your town. The bread carts did not come home tonight.',
    again: 'The secret group was at work again. The bread carts did not come home tonight.',
  },
  'crown-news': {
    name: 'Reed Aloud', voice: { voice: 'ben', tone: -4 },
    words: 'Yesterday I told people SIX times that a hen ran away, Your Majesty! Give me a few coins for paper, and I will hang the news on the gate. May I? _FTS!_',
    thanks: 'Thank you! The hen comes first.', sorry: 'Then I will tell it a seventh time.',
    change: { gold: -10, happiness: 4 },
    takes: { good: 'people', share: 0.25, least: 30 },
    damage: 'A secret group is at work in your town. Tonight some houses are empty. Nobody lives there any more.',
    again: 'The secret group was at work again. Tonight some houses are empty. Nobody lives there any more.',
  },
};

const UNKNOWN_FACE = 'herald'; // whoever it was is not shown
const CROWN_PICTURE = 'crown-meeting'; // the same on every evening, only the words are others
const CROWN_WORDS = {
  warning: 'That was the secret group yesterday, Your Majesty! There are two kinds. Some wear a secret sign. The others only talk strangely and are very mysterious. *Watch out!*',
  nextWarning: 'They have struck again, Your Majesty! Remember: some wear a sign, and some talk strangely. Those are very mysterious. Look closely at everybody, and listen well!',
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
  const sadness = happiness ? { happiness } : {};
  if (!takes) return { change: sadness, line: told };
  const lost = lostToCrown(takes, amounts);
  return { change: { [takes.good]: -lost, ...sadness }, line: told };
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
    const { words, thanks, sorry, change } = CROWN_PEOPLE[visitorId];
    return { words, thanks, sorry, change, changeIfRefused: {} };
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
