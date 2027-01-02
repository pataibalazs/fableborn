// In a large town a street burns down in the night. In the morning the herald brings the news, and on the same day a father and his
// daughter ask for new houses. When the king helps, the whole town is happy in the evening. When he does not, everybody hears
// about it, and a tenth of the people leaves.
const FIRE_RULES = {
  peopleFrom: 200, // only in a town with so many people
  houses: 'g-20%g(80:80:120:160:200) w-30:30:100:160:220', // what the new houses cost, see quests/amounts.js
  joy: 15, // happiness, on the evening after a yes
  disappointment: -15, // and after a no
  leaving: 0.1, // of the people, after a no
};
const FIRE_FAMILY = 'fire-family';

const FIRE_WORDS = {
  name: 'Jonas and Little Ida',
  begins: 'Bad news, Your Majesty! A whole street burned down in the night. The families have lost their homes, and today they come to you for help.',
  words: 'Our street burned down in the night, Your Majesty, and we have nowhere to sleep. New houses cost {gold} gold and {wood} wood. Without them we have to move away. Will you help us?',
  thanks: 'Thank you! Ida wants to paint our new door red.',
  sorry: 'Then we pack what is left. Our neighbours come with us.',
  title: 'Fire in the town',
  helps: 'The king helped! New houses are growing, and the whole town is happy.',
  leave: 'You did not help after the fire. Everybody heard about it, and many people left.',
};

function peopleAfterFire({ people }) {
  const wanted = Math.round(people * FIRE_RULES.leaving);
  const mayGo = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  return Math.min(wanted, mayGo);
}

addLateVisitor(FIRE_FAMILY, { name: FIRE_WORDS.name, voice: { voice: 'ben', tone: -1 }, look: lateLook('fire') });

addLateStory({
  id: 'fire',
  isForEverybody: true,
  comesFirst: true, // the herald has just said that they come today
  restDays: restOfStory('fire'),
  face: FIRE_FAMILY,
  words: FIRE_WORDS,
  most: { price: 200 }, // whoever has more gold pays a share of it, so nobody falls deeper into debt by it

  // Only a king who can help is asked, or a no would be no choice.
  isReady({ amounts }) {
    const { peopleFrom, houses } = FIRE_RULES;
    const price = changeOfText(houses, amounts);
    return amounts.people >= peopleFrom && hasEnoughFor(price, amounts);
  },

  begin: () => ({ isNew: true }),

  announces({ own }) {
    return own.isNew ? FIRE_WORDS.begins : undefined;
  },

  visitorsOf({ own }) {
    return own.isHelped === undefined ? [`${COMES_FIRST}${FIRE_FAMILY}`] : [];
  },

  requestOf({ amounts }) {
    const { words, thanks, sorry } = FIRE_WORDS;
    const change = changeOfText(FIRE_RULES.houses, amounts);
    return { words: filled(words, numbersOf(change)), thanks, sorry, change, changeIfRefused: {} };
  },

  answer: ({ accepted }) => ({ isHelped: accepted }),

  evening({ amounts, own }) {
    const { title, helps, leave } = FIRE_WORDS;
    const { joy, disappointment } = FIRE_RULES;
    const card = { title, look: 'fire', own: null };
    if (own.isHelped === undefined) return { ...card, own: {}, change: {} }; // nobody made room for them today, so they come tomorrow
    if (own.isHelped) return { ...card, change: { happiness: joy }, line: helps, picture: 'fire-good' };
    const leaving = peopleAfterFire(amounts);
    return { ...card, change: { people: -leaving, happiness: disappointment }, line: leave, picture: 'fire-bad' };
  },
});
