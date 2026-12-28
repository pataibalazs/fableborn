// A street burns down in the evening. The news spreads at once, and that makes everybody sad. On the next morning a father and his
// daughter ask for new houses. With a yes they stay, and evening after evening some of the happiness comes back. With a no they
// move away with their neighbours, and that hurts once more.
const FIRE_RULES = {
  firstDay: 20,
  leastPeople: 40,
  shock: -15, // happiness, on the evening of the fire
  price: { gold: -200, wood: -60 },
  comfort: { happiness: 4 }, // on every evening while they build
  buildingEvenings: 3,
  disappointment: -20, // happiness, when nobody has helped
  leaving: { share: 0.06, least: 5, most: 40 }, // people
};
const FIRE_FAMILY = 'fire-family';

const FIRE_WORDS = {
  name: 'Jonas and Little Ida',
  words: 'Our street has burned down, Your Majesty, and we have nowhere to sleep. New houses cost 200 gold and 60 wood. Without them we have to move away. Will you help us?',
  thanks: 'Thank you! Ida wants to paint our new door red.',
  sorry: 'Then we pack what is left. Our neighbours come with us.',
  title: 'Fire in the town',
  burns: 'A whole street has burned down. Everybody talks about it and is sad.',
  helps: 'The new houses are growing. The people see that you help them.',
  leave: 'The families left the town. Nobody understands why you did not help.',
};

function peopleAfterFire({ people }) {
  const { share, least, most } = FIRE_RULES.leaving;
  const wanted = Math.round(people * share);
  const count = Math.min(most, Math.max(least, wanted));
  const mayGo = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  return Math.min(count, mayGo);
}

// state: 'burns' on the first evening, 'asks' until they have been here, then 'builds' or 'leaves'
const FIRE_EVENINGS = {
  burns: ({ own }) => ({ own: { ...own, state: 'asks' }, change: { happiness: FIRE_RULES.shock }, line: FIRE_WORDS.burns, picture: 'fire-bad' }),

  asks: ({ own }) => ({ own, change: {} }), // nobody made room for them today, so they come tomorrow

  builds({ own }) {
    const evenings = own.evenings - 1;
    const isFirst = own.evenings === FIRE_RULES.buildingEvenings;
    const card = isFirst ? { line: FIRE_WORDS.helps, picture: 'fire-good' } : {};
    const next = evenings > 0 ? { ...own, evenings } : null;
    return { own: next, change: { ...FIRE_RULES.comfort }, ...card };
  },

  leaves({ amounts }) {
    const count = peopleAfterFire(amounts);
    const change = sumOfChanges({ people: -count }, { happiness: FIRE_RULES.disappointment });
    return { own: null, change, line: FIRE_WORDS.leave, picture: 'fire-bad' };
  },
};

addLateVisitor(FIRE_FAMILY, { name: FIRE_WORDS.name, voice: { voice: 'ben', tone: -1 }, look: lateLook('fire') });

addLateStory({
  id: 'fire',
  restDays: 14,
  face: FIRE_FAMILY,
  words: FIRE_WORDS,
  most: { price: 200 },

  // Never while the people are unhappy anyway.
  isReady({ day, amounts }) {
    const { firstDay, leastPeople } = FIRE_RULES;
    const isCalm = moodOf(amounts) === 'calm';
    return day >= firstDay && amounts.people >= leastPeople && isCalm;
  },

  begin() {
    return { state: 'burns' };
  },

  visitorsOf({ own }) {
    return own.state === 'asks' ? [`first:${FIRE_FAMILY}`] : [];
  },

  requestOf() {
    const { words, thanks, sorry } = FIRE_WORDS;
    return { words, thanks, sorry, change: { ...FIRE_RULES.price }, changeIfRefused: {} };
  },

  answer({ accepted }) {
    return accepted ? { state: 'builds', evenings: FIRE_RULES.buildingEvenings } : { state: 'leaves' };
  },

  evening({ amounts, own }) {
    const tonight = FIRE_EVENINGS[own.state]({ amounts, own });
    return { title: FIRE_WORDS.title, look: 'fire', ...tonight };
  },
});
