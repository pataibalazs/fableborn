// A secret group works against the king. Before the first of them comes, the herald warns the king: some of them wear a sign, the others
// talk strangely, and he does not say more. Then they come one by one, and what each of them offers is so good that everybody says yes.
// Whoever of them gets a yes does terrible damage in the evening. The card of the evening says what has happened, but never how or
// through whom, and its picture is always the same, see deals/crown-pictures.js. After the second damage and every later one the herald
// says what is gone, and no more. When nothing happens, he says nothing.
// The sign is a small scarf with three points, see cast/crown-looks.js. After a no nothing happens.
const CROWN_RULES = {
  richFrom: 600, // gold; they only come to a king who has more
  days: RARE_DAYS.crown,
  step: 5, // gold, people and wood are taken in round numbers
};

// "change" is the good offer that a yes brings at once. "takes" is a share of what the king has, with "least" at least so much.
// "happiness" is lost as it stands. "tip" is what Blind Odile says when this one comes soon, see seer.js.
// Nothing in the name, the offer or the thanks may hint at what comes. But the evening names
// the same thing that was offered, so the king understands at once.
const CROWN_PEOPLE = {
  'crown-cookies': {
    name: 'Nana Crumbs', voice: { voice: 'robin', tone: -3 },
    words: 'I baked for a big wedding, Your Majesty, but the bride ran away! Now I am sitting on 40 loaves. You can have them all for 5 gold. Shall I bring them in?',
    thanks: 'Good! I will keep the cake for myself.', sorry: 'Then the birds will have a wedding.',
    change: { gold: -5, bread: 40 },
    takes: { good: 'people', share: 1 / 4 }, happiness: -15,
    damage: 'A secret group is at work in your town. Many people suddenly got food poisoning.',
    again: 'The secret group was at work again. Many people suddenly got food poisoning.',
    tip: 'In the next three days somebody comes who sells 40 loaves for very little gold. Do not eat them!',
  },
  'crown-hiding': {
    name: 'Benny Berry', voice: { voice: 'ben', tone: 1 },
    words: 'I have planned a game of hide and seek, Your Majesty! The whole town would play, and my grandmother does the seeking. May we begin?',
    thanks: 'Hurrah! One, two, three ...', sorry: 'Then we play cards again. My grandmother cheats.',
    change: { happiness: 10 },
    takes: { good: 'people', share: 1 / 4 },
    damage: 'A secret group is at work in your town. The game of hide and seek is over. Many people were never found.',
    again: 'The secret group was at work again. The game of hide and seek is over. Many people were never found.',
    tip: 'In the next three days somebody comes who wants to play hide and seek with the whole town. Do not play!',
  },
  'crown-duck': {
    name: 'Posy Puddle', voice: { voice: 'robin', tone: 1 },
    words: 'This duck has been following me since the morning, Your Majesty. I already have three at home. The children here in the yard would love it. Can it stay?',
    thanks: 'Thank you! It likes the crust of the bread best.', sorry: 'Then we have four ducks from now on.',
    change: { happiness: 10 },
    takes: { good: 'people', share: 1 / 4 }, happiness: -25,
    damage: 'A secret group is at work in your town. The duck exploded.',
    again: 'The secret group was at work again. The duck exploded.',
    tip: 'In the next three days somebody comes who wants to give you a duck. Do not keep it!',
  },
  'crown-song': {
    name: 'Melody Reed', voice: { voice: 'robin', tone: 3 },
    words: 'My grandfather is a hundred years old today, Your Majesty, and he wants to dance with the whole town! I only need a few coins for his cake. Will you help?',
    thanks: 'Wonderful! I will bring you a slice, too.', sorry: 'Then he will dance in the kitchen.',
    change: { gold: -10, happiness: 10 },
    takes: { good: 'wood', share: 0.8, least: 100 }, happiness: -15,
    damage: 'A secret group is at work in your town. There were a hundred candles on the cake. A fire broke out.',
    again: 'The secret group was at work again. There were a hundred candles on the cake. A fire broke out.',
    tip: 'In the next three days somebody comes whose grandfather is a hundred years old. Do not let him dance!',
  },
  'crown-sheep': {
    name: 'Shep Woolley', voice: { voice: 'gus', tone: 2 },
    words: 'The roof of my stable is leaking, Your Majesty, and I have twenty sheep. I will pay 50 gold if they may sleep in your yard today. Can they come?',
    thanks: 'Thank you! The smallest one is called Dumpling.', sorry: 'Then all of us will sleep in the kitchen tonight.',
    change: { gold: 50 },
    takes: { good: 'gold', share: 1 / 3 },
    damage: 'A secret group is at work in your town. The guards counted the sheep and fell asleep. A lot of gold is missing.',
    again: 'The secret group was at work again. The guards counted the sheep and fell asleep. A lot of gold is missing.',
    tip: 'In the next three days somebody comes with twenty sheep. Do not let them in!',
  },
  'crown-cheese': {
    name: 'Barney Barley', voice: { voice: 'ben', tone: -2 },
    words: 'This is the first cheese of my life, Your Majesty. It is a bit crooked, but it is good. There is enough for the whole castle. Would you like it?',
    thanks: 'Good! You can eat the rind, too.', sorry: 'Never mind, my grandmother likes crooked ones.',
    change: { happiness: 10 },
    takes: { good: 'bread', share: 1 / 3 },
    damage: 'A secret group is at work in your town. A thousand mice smelled the cheese. They ate the bread, too.',
    again: 'The secret group was at work again. A thousand mice smelled the cheese. They ate the bread, too.',
    tip: 'In the next three days somebody comes with a big cheese. Do not take it!',
  },
  // These three wear no sign. Only a strange word in what they say, small and in italics at the end, gives them away. Nobody explains it.
  'crown-apples': {
    name: 'Russet Rob', voice: { voice: 'gus', tone: 0 },
    words: 'I baked so much apple pie, Your Majesty, that I cannot get into my own bed. I give you 50 pieces for free! Your storeroom is nice and cool. May I put it there? _fts_',
    thanks: 'Thank you! Good night!', sorry: 'Then I sleep on the pie again.',
    change: { bread: 50 },
    takes: { good: 'gold', share: 1 / 3 },
    damage: 'A secret group is at work in your town. Thieves were hiding behind the apple pie. A lot of gold is missing.',
    again: 'The secret group was at work again. Thieves were hiding behind the apple pie. A lot of gold is missing.',
    tip: 'In the next three days somebody comes who gives you a lot of apple pie for free. Do not take it!',
  },
  'crown-goat': {
    name: 'Molly Mugs', voice: { voice: 'robin', tone: 2 },
    words: 'There are twelve of us in the family, Your Majesty, and one goat. Our house is too small now, and we would love to live here. May we move in? _fts_',
    thanks: 'Thank you! The goat is called Rosie.', sorry: 'Then we will go on sleeping in turns.',
    change: { people: 12 },
    takes: { good: 'bread', share: 1 },
    damage: 'A secret group is at work in your town. Some animal ate all the bread!',
    again: 'The secret group was at work again. Some animal ate all the bread!',
    tip: 'In the next three days somebody comes with a big family and a goat. Do not let them in!',
  },
  'crown-truth': {
    name: 'Rudy Spoon', voice: { voice: 'ben', tone: -4 },
    words: 'Let us have a day of telling the truth, Your Majesty! Everybody would like it. I would finally know if my wife likes my soup. May we? _fts_',
    thanks: 'Good! I will go home and cook a soup.', sorry: 'Then I will just keep guessing.',
    change: { happiness: 10 },
    happiness: -30,
    damage: 'A secret group is at work in your town. Everybody told the truth today. The whole town is quarrelling.',
    again: 'The secret group was at work again. Everybody told the truth today. The whole town is quarrelling.',
    tip: 'In the next three days somebody comes who wants a day of telling the truth. Do not allow it!',
  },
};

const CROWN_IS_KNOWN = 'crown-has-struck'; // among the facts of the stories: the king has heard of them, so nobody announces them again
const UNKNOWN_FACE = 'herald'; // whoever it was is not shown
const CROWN_PICTURE = 'crown-meeting'; // the same on every evening, only the words are others
const CROWN_WORDS = {
  arrival: 'Bad news, Your Majesty! A secret group is in town, and its people come to you now, too. Some wear a secret sign, the others talk strangely. They will be very nice. *Watch out!*',
  struckAgain: { // only what is gone, and no help
    gold: 'They have struck again, Your Majesty! {count} gold is gone.',
    bread: 'They have struck again, Your Majesty! {count} loaves are gone.',
    wood: 'They have struck again, Your Majesty! {count} wood is gone.',
    people: 'They have struck again, Your Majesty! {count} people are gone.',
    happiness: 'They have struck again, Your Majesty! {count} happiness is gone.',
  },
  title: 'The secret group',
};

const isTimeForCrown = ({ amounts }) => amounts.gold > CROWN_RULES.richFrom;

// -1, 0 or 1: how much later than usual the next one comes.
function drawnDelay() {
  const { wobble } = CROWN_RULES.days;
  const count = 2 * wobble + 1;
  return Math.floor(Math.random() * count) - wobble;
}

// The first day on which one of them can come. "lastDay" is the day on which the one before stood before him.
function firstDayForNext({ lastDay, delay = 0 }, day) {
  if (lastDay === undefined) return day;
  return lastDay + CROWN_RULES.days.between + delay;
}

// The day after this one on which the next of them comes for sure, or undefined while nobody can say it.
function nextDayOfCrown({ own, day, amounts }) {
  const { left, isNews, tricked } = own;
  const isCertain = left.length > 0 && !isNews && !tricked && isTimeForCrown({ amounts });
  return isCertain ? Math.max(day + 1, firstDayForNext(own, day)) : undefined;
}

// In the order in which they come. Nobody can know it.
function shuffledPeople() {
  const people = Object.keys(CROWN_PEOPLE);
  const tickets = people.map((id) => ({ id, ticket: Math.random() }));
  tickets.sort((one, other) => one.ticket - other.ticket);
  return tickets.map(({ id }) => id);
}

// Never more than there is.
function lostToCrown({ good, share, least = 0 }, amounts) {
  const { step } = CROWN_RULES;
  const has = Math.max(0, amounts[good]);
  if (share === 1) return has;
  const part = Math.floor((has * share) / step) * step;
  const wanted = Math.max(least, part);
  return Math.min(wanted, has);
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
// Without a loss there is nothing to tell: their mice found no bread.
function newsOfLoss(loss) {
  const goods = Object.keys(loss).filter((key) => loss[key] < 0);
  const good = goods.find((key) => key !== 'happiness') ?? goods[0];
  if (!good) return undefined;
  return filled(CROWN_WORDS.struckAgain[good], { count: -loss[good] });
}

Object.entries(CROWN_PEOPLE).forEach(([id, { name, voice }]) => {
  addLateVisitor(id, { name, voice, look: lateLook(id) });
});

addLateStory({
  id: 'crown',
  isAloneOnItsDay: true,
  beginsByItself: true, // they do not wait until the king is rich enough for the other traps
  restDays: CROWN_RULES.days.restDays,
  words: { ...CROWN_WORDS, people: CROWN_PEOPLE },
  isReady: isTimeForCrown,

  // "strikes" is how often they have done damage, also before they began again, and "hasStruck" is true on the morning after it, with
  // the "loss". "isNews" is true on the day on which the herald announces them.
  begin({ facts }) {
    const isKnown = facts.has(CROWN_IS_KNOWN);
    const own = { left: shuffledPeople(), strikes: isKnown ? 1 : 0 };
    return isKnown ? own : { ...own, isNews: true };
  },

  announces({ own }) {
    const { isNews, hasStruck, strikes, loss } = own;
    if (isNews) return CROWN_WORDS.arrival;
    return hasStruck && strikes > 1 && loss ? newsOfLoss(loss) : undefined;
  },

  // Blind Odile has promised the next one, and she is never wrong.
  isPromised: ({ own }) => own.promisedDay !== undefined,

  // On a day on which the herald speaks about them nobody of them comes.
  visitorsOf({ day, own, amounts }) {
    const { left, isNews, hasStruck, promisedDay } = own;
    const [next] = left;
    if (next === undefined || isNews || hasStruck) return [];
    const isPromisedNow = promisedDay !== undefined && day >= promisedDay;
    const isTheirTime = isTimeForCrown({ amounts }) && day >= firstDayForNext(own, day);
    return isPromisedNow || isTheirTime ? [next] : [];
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

  // Kingdoms from before the announcement hear it as well, as long as nothing has happened to them.
  evening({ own, amounts, facts }) {
    const { left, strikes, lastDay, delay, promisedDay, tricked, isNews } = own;
    const calm = { left, strikes };
    if (lastDay !== undefined) Object.assign(calm, { lastDay, delay });
    if (promisedDay !== undefined) calm.promisedDay = promisedDay;
    if (tricked || strikes > 0 || isNews) facts.add(CROWN_IS_KNOWN);
    if (!tricked) {
      if (!facts.has(CROWN_IS_KNOWN)) calm.isNews = true;
      const next = left.length > 0 ? calm : null;
      return { own: next, change: {} };
    }
    const isFirst = strikes === 0;
    const { change, line } = damageOfCrown(tricked, amounts, isFirst);
    const next = { ...calm, strikes: strikes + 1, hasStruck: true, loss: change };
    return { own: next, change, line, title: CROWN_WORDS.title, look: UNKNOWN_FACE, picture: CROWN_PICTURE };
  },
});
