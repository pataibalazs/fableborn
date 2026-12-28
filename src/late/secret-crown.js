// A secret group works against the king. Its people come one by one, and what each of them offers is so good
// that everybody says yes. Some want a few coins or tell of a small flaw, as other guests do, so nobody notices them. Whoever of them gets a yes does terrible damage in the evening. The card of the evening says what has happened, but
// never how or through whom, and its picture is always the same, see deals/crown-pictures.js. On the next morning the herald warns
// the king: some of them wear a sign, the others talk strangely, but he does not say more. When nothing happens, he says nothing.
// The sign is a small scarf with three points, see cast/crown-looks.js. After a no nothing happens.
const CROWN_RULES = {
  richFrom: 600, // gold; they come to a king who has more ...
  lastQuietDay: 20, // ... and after this day to everybody
  chance: 0.35, // that one of them comes on a day, when the last trap is long enough ago
  restDays: 40, // after all of them have been here
  step: 5, // everything is taken in round numbers
};

// "change" is the good offer that a yes brings at once. "takes" is a share of what the king has, but at least so much.
// "happiness" is lost as it stands. The evening only tells what has happened, not how, so the king has to find out himself who it
// was.
const CROWN_PEOPLE = {
  'crown-cookies': {
    name: 'Nana Crumbs', voice: { voice: 'robin', tone: -3 },
    words: 'I baked for a big wedding, Your Majesty, but the bride ran away! Now I am sitting on 40 loaves. You can have them all for a few coins. Shall I bring them in?',
    thanks: 'Good! I will give the cake to the groom.', sorry: 'Then the birds will have a wedding.',
    change: { gold: -10, bread: 40 },
    takes: { good: 'people', share: 0.15, least: 20 }, happiness: -15,
    damage: 'A secret group is at work in your town. Some people suddenly got food poisoning.',
    again: 'The secret group was at work again. Some people suddenly got food poisoning.',
  },
  'crown-broom': {
    name: 'Toby Sweep', voice: { voice: 'ben', tone: 1 },
    words: 'A rich lady wants to buy my old broom for 180 gold, Your Majesty! She thinks that it can fly. You get half of it. May I sell it?',
    thanks: 'Good! I hope she tries it on the ground.', sorry: 'Then I will keep sweeping with it.',
    change: { gold: 90 },
    takes: { good: 'bread', share: 0.7, least: 70 },
    damage: 'A secret group is at work in your town. This morning there was enough bread, and now there is hardly any.',
    again: 'The secret group was at work again. This morning there was enough bread, and now there is hardly any.',
  },
  'crown-candles': {
    name: 'Wendy Wick', voice: { voice: 'robin', tone: 1 },
    words: 'The storm threw a big tree against my door, Your Majesty. I had to climb out of the window! If your people take it away, all 40 logs are yours. All right?',
    thanks: 'Thank you! I missed my door.', sorry: 'Then I will buy a longer ladder.',
    change: { wood: 40 },
    takes: { good: 'wood', share: 0.7, least: 100 },
    damage: 'A secret group is at work in your town. Where the big pile of wood was, there is only an empty place.',
    again: 'The secret group was at work again. Where the big pile of wood was, there is only an empty place.',
  },
  'crown-song': {
    name: 'Melody Reed', voice: { voice: 'robin', tone: 3 },
    words: 'My grandfather is a hundred years old today, Your Majesty, and he wants to dance with the whole town! I only need a few coins for the candles on his cake. Will you help?',
    thanks: 'Wonderful! He already has his shoes on.', sorry: 'Then he will dance in the kitchen.',
    change: { gold: -10, happiness: 10 },
    happiness: -30,
    damage: 'A secret group is at work in your town. People whisper behind your back, and fall silent when you look.',
    again: 'The secret group was at work again. People whisper behind your back, and fall silent when you look.',
  },
  'crown-bell': {
    name: 'Tim Toller', voice: { voice: 'gus', tone: 2 },
    words: 'I cleaned the wishing well, Your Majesty, and there was 110 gold at the bottom! People will grumble a little, because those were their wishes. Do you want the gold?',
    thanks: 'Good! It was heavy, and it was wet.', sorry: 'Then I will throw it back in.',
    change: { gold: 110, happiness: -2 },
    happiness: -25,
    damage: 'A secret group is at work in your town. Everybody is angry, and nobody knows why.',
    again: 'The secret group was at work again. Everybody is angry, and nobody knows why.',
  },
  'crown-letters': {
    name: 'Walter Quill', voice: { voice: 'ben', tone: -2 },
    words: 'The king next door owes you 120 gold, Your Majesty, and he thinks that you forgot! I have already written to him, only your name is missing. Will you sign it?',
    thanks: 'What a nice signature! I will practise it a bit.', sorry: 'Then I will just draw a heart under it.',
    change: { gold: 120 },
    takes: { good: 'gold', share: 0.5, least: 300 },
    damage: 'A secret group is at work in your town. Merchants came for their money. They say that you bought a lot from them.',
    again: 'The secret group was at work again. Merchants came for their money. They say that you bought a lot from them.',
  },
  // These three wear no sign. Only a strange word in what they say, small and in italics at the end, gives them away. Nobody explains it.
  'crown-apples': {
    name: 'Russet Rob', voice: { voice: 'gus', tone: 0 },
    words: 'I baked so much apple bread, Your Majesty, that I cannot get into my own bed. Take 50 loaves, they are free, and I can sleep again. Shall I bring them in? _fts_',
    thanks: 'Thank you! Good night!', sorry: 'Then I will sleep on the bread again.',
    change: { bread: 50 },
    takes: { good: 'gold', share: 0.5, least: 300 },
    damage: 'A secret group is at work in your town. They count the gold again and again, but a lot of it is missing.',
    again: 'The secret group was at work again. They count the gold again and again, but a lot of it is missing.',
  },
  'crown-signs': {
    name: 'Sally Signpost', voice: { voice: 'robin', tone: 2 },
    words: '15 people are standing in front of our gate, Your Majesty, and they want to live here. They work hard, but one of them plays the trumpet at night. May they come in? _fts_',
    thanks: 'Good! I will hide the trumpet.', sorry: 'Then he will play outside the gate.',
    change: { people: 15, happiness: -2 },
    takes: { good: 'bread', share: 0.7, least: 70 },
    damage: 'A secret group is at work in your town. The bread carts did not come home tonight.',
    again: 'The secret group was at work again. The bread carts did not come home tonight.',
  },
  'crown-news': {
    name: 'Reed Aloud', voice: { voice: 'ben', tone: -4 },
    words: 'I wrote a story about a hen who became king, Your Majesty. Even my angry neighbour laughed! May I read it to the people in the square? It costs nothing. _fts_',
    thanks: 'Thank you! The hen looks a bit like you.', sorry: 'Then I will read it to the hens.',
    change: { happiness: 10 },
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

function isTimeForCrown({ day, amounts }) {
  const { richFrom, lastQuietDay } = CROWN_RULES;
  return amounts.gold > richFrom || day > lastQuietDay;
}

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
  beginsByItself: true, // they do not wait until the king is rich enough for the other traps
  restDays: CROWN_RULES.restDays,
  words: { ...CROWN_WORDS, people: CROWN_PEOPLE },
  isReady: isTimeForCrown,

  // "strikes" is how often they have done damage, and "hasStruck" is true on the morning after it.
  begin: () => ({ left: shuffledPeople(), strikes: 0 }),

  announces({ own }) {
    const { hasStruck, strikes } = own;
    if (!hasStruck) return undefined;
    return strikes === 1 ? CROWN_WORDS.warning : CROWN_WORDS.nextWarning;
  },

  // On the day of a warning nobody of them comes.
  visitorsOf({ day, own, amounts, audience }) {
    const { left, hasStruck } = own;
    const [next] = left;
    const isTheirTime = next !== undefined && !hasStruck && isTimeForCrown({ day, amounts });
    const mayCome = isTheirTime && audience.late.hasTrapRested(day);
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
