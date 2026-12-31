// A secret group works against the king. Its people come one by one, and what each of them offers is so good
// that everybody says yes. Some want a few coins or tell of a small flaw, as other guests do, so nobody notices them. Whoever of them gets a yes does terrible damage in the evening. The card of the evening says what has happened, but
// never how or through whom, and its picture is always the same, see deals/crown-pictures.js. On the next morning the herald warns
// the king: some of them wear a sign, the others talk strangely, but he does not say more. After every later damage he only says
// what is gone. When nothing happens, he says nothing.
// The sign is a small scarf with three points, see cast/crown-looks.js. After a no nothing happens.
const CROWN_RULES = {
  richFrom: 600, // gold; they come to a king who has more ...
  lastQuietDay: 20, // ... and after this day to everybody
  daysBetween: { rich: 3, others: 4 }, // from one of them to the next one ...
  wobble: 1, // ... but it can be a day more or less, so nobody can count the days
  restDays: 20, // after all of them have been here
  step: 5, // everything is taken in round numbers
  mostOfPeople: 0.5, // a small town never loses more than half of its people, or it would be the end of it
};

// "change" is the good offer that a yes brings at once. "takes" is a share of what the king has, but at least so much.
// "happiness" is lost as it stands. Nothing in the name, the offer or the thanks may hint at what comes. But the evening names
// the same thing that was offered, so the king understands at once.
const CROWN_PEOPLE = {
  'crown-cookies': {
    name: 'Nana Crumbs', voice: { voice: 'robin', tone: -3 },
    words: 'I baked for a big wedding, Your Majesty, but the bride ran away! Now I am sitting on 40 loaves. You can have them all for a few coins. Shall I bring them in?',
    thanks: 'Good! I will keep the cake for myself.', sorry: 'Then the birds will have a wedding.',
    change: { gold: -10, bread: 40 },
    takes: { good: 'people', share: 0.35, least: 40 }, happiness: -15,
    damage: 'A secret group is at work in your town. Some people suddenly got food poisoning from the wedding bread.',
    again: 'The secret group was at work again. Some people suddenly got food poisoning from the wedding bread.',
  },
  'crown-hiding': {
    name: 'Benny Berry', voice: { voice: 'ben', tone: 1 },
    words: 'The whole town would like to play hide and seek, Your Majesty. My grandmother will do the seeking, she asked for it. May we play?',
    thanks: 'Great! I will run and tell my grandmother.', sorry: 'A pity. Then we will play cards again.',
    change: { happiness: 10 },
    takes: { good: 'people', share: 0.3, least: 35 },
    damage: 'A secret group is at work in your town. The game of hide and seek is over. Many people have still not been found.',
    again: 'The secret group was at work again. The game of hide and seek is over. Many people have still not been found.',
  },
  'crown-duck': {
    name: 'Posy Puddle', voice: { voice: 'robin', tone: 1 },
    words: 'This duck has been following me since the morning, Your Majesty. I already have three at home. The children here in the yard would love it. Can it stay?',
    thanks: 'Thank you! It likes the crust of the bread best.', sorry: 'Then we have four ducks from now on.',
    change: { happiness: 10 },
    takes: { good: 'people', share: 0.25, least: 30 }, happiness: -25,
    damage: 'A secret group is at work in your town. The duck exploded.',
    again: 'The secret group was at work again. The duck exploded.',
  },
  'crown-song': {
    name: 'Melody Reed', voice: { voice: 'robin', tone: 3 },
    words: 'My grandfather is a hundred years old today, Your Majesty, and he wants to dance with the whole town! I only need a few coins for his cake. Will you help?',
    thanks: 'Wonderful! I will bring you a slice, too.', sorry: 'Then he will dance in the kitchen.',
    change: { gold: -10, happiness: 10 },
    takes: { good: 'wood', share: 0.8, least: 100 }, happiness: -15,
    damage: 'A secret group is at work in your town. There were a hundred candles on the cake. A fire broke out.',
    again: 'The secret group was at work again. There were a hundred candles on the cake. A fire broke out.',
  },
  'crown-sheep': {
    name: 'Shep Woolley', voice: { voice: 'gus', tone: 2 },
    words: 'The roof of my stable is leaking, Your Majesty, and I have twenty sheep. I will pay 50 gold if they may sleep in your yard today. Can they come?',
    thanks: 'Thank you! The smallest one is called Dumpling.', sorry: 'Then all of us will sleep in the kitchen tonight.',
    change: { gold: 50 },
    takes: { good: 'gold', share: 0.5, least: 300 },
    damage: 'A secret group is at work in your town. The guards counted the sheep and fell asleep. A lot of gold is missing.',
    again: 'The secret group was at work again. The guards counted the sheep and fell asleep. A lot of gold is missing.',
  },
  'crown-cheese': {
    name: 'Barney Barley', voice: { voice: 'ben', tone: -2 },
    words: 'This is the first cheese of my life, Your Majesty. It is a bit crooked, but it is good. There is enough for the whole castle. Would you like it?',
    thanks: 'Good! You can eat the rind, too.', sorry: 'Never mind, my grandmother likes crooked ones.',
    change: { happiness: 10 },
    takes: { good: 'bread', share: 0.8, least: 80 },
    damage: 'A secret group is at work in your town. A thousand mice smelled the cheese. They ate the bread, too.',
    again: 'The secret group was at work again. A thousand mice smelled the cheese. They ate the bread, too.',
  },
  // These three wear no sign. Only a strange word in what they say, small and in italics at the end, gives them away. Nobody explains it.
  'crown-apples': {
    name: 'Russet Rob', voice: { voice: 'gus', tone: 0 },
    words: 'I baked so much apple bread, Your Majesty, that I cannot get into my own bed. I give you 50 loaves for free! Your storeroom is nice and cool. May I put them there? _fts_',
    thanks: 'Thank you! Good night!', sorry: 'Then I will sleep on the bread again.',
    change: { bread: 50 },
    takes: { good: 'gold', share: 0.5, least: 300 },
    damage: 'A secret group is at work in your town. Thieves were hiding behind the apple bread. A lot of gold is missing.',
    again: 'The secret group was at work again. Thieves were hiding behind the apple bread. A lot of gold is missing.',
  },
  'crown-goat': {
    name: 'Molly Mugs', voice: { voice: 'robin', tone: 2 },
    words: 'There are twelve of us in the family, Your Majesty, and one goat. Our house is too small now, and we would love to live here. May we move in? _fts_',
    thanks: 'Thank you! The goat is called Rosie.', sorry: 'Then we will go on sleeping in turns.',
    change: { people: 12 },
    takes: { good: 'bread', share: 0.8, least: 80 },
    damage: 'A secret group is at work in your town. That one goat ate almost all the bread.',
    again: 'The secret group was at work again. That one goat ate almost all the bread.',
  },
  'crown-truth': {
    name: 'Rudy Spoon', voice: { voice: 'ben', tone: -4 },
    words: 'Let us have a day of telling the truth, Your Majesty! Everybody would like it. I would finally know if my wife likes my soup. May we? _fts_',
    thanks: 'Good! I will go home and cook a soup.', sorry: 'Then I will just keep guessing.',
    change: { happiness: 10 },
    happiness: -30,
    damage: 'A secret group is at work in your town. Everybody told the truth today. The whole town is quarrelling.',
    again: 'The secret group was at work again. Everybody told the truth today. The whole town is quarrelling.',
  },
};

const CROWN_IS_KNOWN = 'crown-has-struck'; // among the facts of the stories: from then on nobody explains the group as something new
const UNKNOWN_FACE = 'herald'; // whoever it was is not shown
const CROWN_PICTURE = 'crown-meeting'; // the same on every evening, only the words are others
const CROWN_WORDS = {
  warning: 'That was the secret group yesterday, Your Majesty! There are two kinds. Some wear a secret sign. The others only talk strangely and are very mysterious. *Watch out!*',
  struckAgain: { // only what is gone, and no help
    gold: 'They have struck again, Your Majesty! {count} gold is gone.',
    bread: 'They have struck again, Your Majesty! {count} loaves are gone.',
    wood: 'They have struck again, Your Majesty! {count} wood is gone.',
    people: 'They have struck again, Your Majesty! {count} people are gone.',
    happiness: 'They have struck again, Your Majesty! {count} happiness is gone.',
  },
  title: 'The secret group',
};

function isTimeForCrown({ day, amounts }) {
  const { richFrom, lastQuietDay } = CROWN_RULES;
  return amounts.gold > richFrom || day > lastQuietDay;
}

// -1, 0 or 1: how much later than usual the next one comes.
function drawnDelay() {
  const { wobble } = CROWN_RULES;
  const count = 2 * wobble + 1;
  return Math.floor(Math.random() * count) - wobble;
}

// They come more often to a rich king. "lastDay" is the day on which one of them stood before him.
function hasCrownRested({ day, amounts, own }) {
  const { richFrom, daysBetween } = CROWN_RULES;
  const { lastDay, delay = 0 } = own;
  if (lastDay === undefined) return true;
  const usual = amounts.gold > richFrom ? daysBetween.rich : daysBetween.others;
  return day - lastDay >= usual + delay;
}

// In the order in which they come. Nobody can know it.
function shuffledPeople() {
  const people = Object.keys(CROWN_PEOPLE);
  const tickets = people.map((id) => ({ id, ticket: Math.random() }));
  tickets.sort((one, other) => one.ticket - other.ticket);
  return tickets.map(({ id }) => id);
}

// Never more than there is, never more than a trap may take of the gold, and never more than half of the people.
function lostToCrown({ good, share, least }, amounts) {
  const { step, mostOfPeople } = CROWN_RULES;
  const part = Math.floor((amounts[good] * share) / step) * step;
  const wanted = Math.max(least, part);
  if (good === 'gold') return takenFromPurse(amounts, wanted);
  if (good === 'people') return Math.min(wanted, Math.floor(amounts.people * mostOfPeople));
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

// "loss" is the change of the evening before. Goods and people weigh more than the bad mood that comes with them.
function newsOfLoss(loss) {
  const goods = Object.keys(loss).filter((key) => loss[key] < 0);
  const good = goods.find((key) => key !== 'happiness') ?? 'happiness';
  return filled(CROWN_WORDS.struckAgain[good], { count: Math.abs(loss[good] ?? 0) });
}

Object.entries(CROWN_PEOPLE).forEach(([id, { name, voice }]) => {
  addLateVisitor(id, { name, voice, look: lateLook(id) });
});

addLateStory({
  id: 'crown',
  isAloneOnItsDay: true,
  beginsByItself: true, // they do not wait until the king is rich enough for the other traps
  restDays: CROWN_RULES.restDays,
  words: { ...CROWN_WORDS, people: CROWN_PEOPLE },
  isReady: isTimeForCrown,

  // "strikes" is how often they have done damage, also before they began again, and "hasStruck" is true on the morning after it, with the "loss".
  begin({ facts }) {
    const strikes = facts.has(CROWN_IS_KNOWN) ? 1 : 0;
    return { left: shuffledPeople(), strikes };
  },

  announces({ own }) {
    const { hasStruck, strikes, loss } = own;
    if (!hasStruck) return undefined;
    const isFirst = strikes === 1;
    return isFirst || !loss ? CROWN_WORDS.warning : newsOfLoss(loss);
  },

  // On the day of a warning nobody of them comes.
  visitorsOf({ day, own, amounts }) {
    const { left, hasStruck } = own;
    const [next] = left;
    const isTheirTime = next !== undefined && !hasStruck && isTimeForCrown({ day, amounts });
    const comes = isTheirTime && hasCrownRested({ day, amounts, own });
    return comes ? [next] : [];
  },

  requestOf({ visitorId }) {
    const { words, thanks, sorry, change } = CROWN_PEOPLE[visitorId];
    return { words, thanks, sorry, change, changeIfRefused: {}, isWholeJoy: true };
  },

  answer({ visitorId, accepted, day, own }) {
    const { strikes } = own;
    const left = own.left.filter((id) => id !== visitorId);
    const next = { left, strikes, lastDay: day, delay: drawnDelay() };
    if (accepted) return { ...next, tricked: visitorId };
    return left.length > 0 ? next : null;
  },

  evening({ own, amounts, facts }) {
    const { left, strikes, lastDay, delay, tricked } = own;
    const calm = { left, strikes, lastDay, delay };
    if (tricked || strikes > 0) facts.add(CROWN_IS_KNOWN);
    if (!tricked) {
      const next = left.length > 0 ? calm : null;
      return { own: next, change: {} };
    }
    const isFirst = strikes === 0;
    const { change, line } = damageOfCrown(tricked, amounts, isFirst);
    const next = { ...calm, strikes: strikes + 1, hasStruck: true, loss: change };
    return { own: next, change, line, title: CROWN_WORDS.title, look: UNKNOWN_FACE, picture: CROWN_PICTURE };
  },
});
