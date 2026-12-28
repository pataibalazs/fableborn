// A secret group works against the king. The herald warns him: all of them wear the same sign, and nobody knows which one. After that its
// people come one by one, quite ordinary and friendly, and offer some small kindness for nothing. Whoever wears the sign always does
// damage in the evening after a yes. The card of the evening says what somebody did, but never who it was. After a no nothing happens, so the king only has to find
// out what the sign is: a red crown that is upside down. It is left on a wall in every picture of the evening, see deals/crown-pictures.js.
const CROWN_RULES = {
  chance: 0.35, // that one of them comes on a day, when the last trap is long enough ago
  restDays: 40, // after all of them have been here
  step: 5, // everything is taken in round numbers
};

// "takes" is a share of what the king has, but at least so much. "happiness" is lost as it stands.
const CROWN_PEOPLE = {
  'crown-cookies': {
    name: 'Nana Crumbs', voice: { voice: 'robin', tone: -3 },
    words: 'Your guards stand at the treasury all night, Your Majesty, and nobody thinks of them. I baked cookies for them. May I bring them some?',
    thanks: 'How kind of you! They will enjoy them.', sorry: 'What a pity. They are still warm.',
    takes: { good: 'gold', share: 0.15, least: 100 },
    damage: 'The secret group was at work again. Somebody put a sleeping powder into the cookies for your guards, and {lost} gold is gone.',
  },
  'crown-broom': {
    name: 'Toby Sweep', voice: { voice: 'ben', tone: 1 },
    words: 'Your granary is full of dust, Your Majesty. I would like to clean it tonight, and I want no money for it. May I?',
    thanks: 'Thank you! In the morning everything is clean.', sorry: 'All right. Then the dust stays.',
    takes: { good: 'bread', share: 0.25, least: 20 },
    damage: 'The secret group was at work again. Somebody did not clean your granary but left its door open, and mice ate {lost} loaves.',
  },
  'crown-candles': {
    name: 'Wendy Wick', voice: { voice: 'robin', tone: 1 },
    words: 'Your wood store is so dark that people fall over the logs, Your Majesty. I would like to put candles in there, as a present. May I?',
    thanks: 'Thank you! Tonight everybody can see something in there.', sorry: 'Then please be careful in the dark.',
    takes: { good: 'wood', share: 0.3, least: 20 },
    damage: 'The secret group was at work again. Somebody put candles right beside the logs in your wood store, and {lost} wood burned.',
  },
  'crown-song': {
    name: 'Melody Reed', voice: { voice: 'robin', tone: 3 },
    words: 'The children in the town are bored in the evening, Your Majesty. I would like to teach them a nice song, for nothing. May I?',
    thanks: 'Wonderful! We begin today.', sorry: 'Then they stay as quiet as they are.',
    happiness: -8,
    damage: 'The secret group was at work again. Somebody taught the children a song that laughs at you, and now the whole town sings it.',
  },
  'crown-bell': {
    name: 'Tim Toller', voice: { voice: 'gus', tone: 2 },
    words: 'The big bell in the tower sounds a little wrong, Your Majesty. I can mend it today, and it costs you nothing. May I?',
    thanks: 'Good! Tonight you will hear it.', sorry: 'As you wish. Then it sounds a little wrong.',
    happiness: -6,
    damage: 'The secret group was at work again. Somebody did not mend the big bell but broke it. It rang all night, and nobody could sleep.',
  },
  'crown-letters': {
    name: 'Walter Quill', voice: { voice: 'ben', tone: -2 },
    words: 'I walk to the neighbouring towns today, Your Majesty. I can take your letters with me, as a favour. May I?',
    thanks: 'Gladly! They will be there tonight.', sorry: 'Then I walk with empty pockets.',
    takes: { good: 'gold', share: 0.1, least: 70 },
    damage: 'The secret group was at work again. Somebody wrote rude words into your letters. To make peace with the neighbours you paid {lost} gold.',
  },
};

const UNKNOWN_FACE = 'herald'; // whoever it was is not shown
const CROWN_WORDS = {
  begins: 'A secret group is at work in the town, Your Majesty. Nobody knows who they are. We only know that all of them wear the same sign. *Beware of them!*',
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
function damageOfCrown(id, amounts) {
  const { takes, happiness, damage } = CROWN_PEOPLE[id];
  if (!takes) return { change: { happiness }, line: damage };
  const lost = lostToCrown(takes, amounts);
  return { change: { [takes.good]: -lost }, line: filled(damage, { lost }) };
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

  begin: () => ({ isNew: true, left: shuffledPeople() }),

  announces({ own }) {
    return own.isNew ? CROWN_WORDS.begins : undefined;
  },

  // On the day of the warning nobody of them comes yet.
  visitorsOf({ day, own, audience }) {
    const [next] = own.left;
    const mayCome = !own.isNew && audience.late.hasTrapRested(day);
    return mayCome && Math.random() < CROWN_RULES.chance ? [next] : [];
  },

  requestOf({ visitorId }) {
    const { words, thanks, sorry } = CROWN_PEOPLE[visitorId];
    return { words, thanks, sorry, change: {}, changeIfRefused: {} };
  },

  answer({ visitorId, accepted, own }) {
    const left = own.left.filter((id) => id !== visitorId);
    if (accepted) return { left, tricked: visitorId };
    return left.length > 0 ? { left } : null;
  },

  evening({ own, amounts }) {
    const { left, tricked } = own;
    const next = left.length > 0 ? { left } : null;
    if (!tricked) return { own: next, change: {} };
    const { change, line } = damageOfCrown(tricked, amounts);
    return { own: next, change, line, title: CROWN_WORDS.title, look: UNKNOWN_FACE, picture: tricked };
  },
});
