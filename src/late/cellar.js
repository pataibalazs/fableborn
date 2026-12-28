// Pongo of the Cellar has found a plant that glows and is always hungry. The king can have it cut down at once, or feed it until it
// flowers: then it has a golden apple every third day, for good. Whoever gives up halfway makes it angry.
const CELLAR = 'late-cellar';
const CELLAR_RULES = {
  meals: [10, 20, 20], // loaves on every evening after the first, the second and the third yes
  wait: 3, // days until his next visit
  budEvenings: 2, // after the third yes, then it flowers
  rage: 50, // loaves
  apple: { gold: 60, everyDays: 3 },
  leastBread: 40,
};

const CELLAR_WORDS = {
  name: 'Pongo of the Cellar',
  visits: [
    {
      words: 'Something is growing in the cellar, Your Majesty. It is white, it glows, and yesterday it ate my supper. Shall we feed it, with ten loaves every evening?',
      thanks: 'It smacks its lips already, Your Majesty.', sorry: 'Then I cut it down before it gets any larger.',
    },
    {
      words: 'It is as tall as I am now, Your Majesty! When we stop, it gets angry and breaks into the pantry. Shall we go on, with twenty loaves every evening?',
      thanks: 'I bring the bread down at once, Your Majesty.', sorry: 'Then I lock the door and hold my breath.',
    },
    {
      words: 'There is a bud on it, Your Majesty, as large as a cart, and *something knocks inside*! Two more evenings, and it opens. Shall we feed it until then?',
      thanks: 'I will sit beside it all night, Your Majesty.', sorry: 'So near the end! It will not like that, Your Majesty.',
    },
  ],
  title: 'The plant in the cellar',
  flowers: 'The bud has opened. Every third day it bears a golden apple.',
  rage: 'The hungry plant broke into the pantry and ate {bread} loaves.',
  withered: 'There was not enough bread. The plant in the cellar has withered.',
};

function cellarRequest({ own }) {
  const { words, thanks, sorry } = CELLAR_WORDS.visits[own.visit];
  return { words, thanks, sorry, change: {}, changeIfRefused: {} };
}

function answerAboutPlant({ accepted, day, own }) {
  const { meals, wait, budEvenings } = CELLAR_RULES;
  if (!accepted) return own.visit === 0 ? null : { visit: own.visit, isAngry: true };
  const meal = meals[own.visit];
  const visit = own.visit + 1;
  const isLast = visit === meals.length;
  return isLast ? { visit, meal, evenings: budEvenings } : { visit, meal, comesDay: day + wait };
}

function eveningOfPlant({ day, amounts, own }) {
  if (own.bloomDay !== undefined) return eveningOfApples({ day, own });
  const { title, rage, withered, flowers } = CELLAR_WORDS;
  const bread = Math.max(0, amounts.bread);
  if (own.isAngry) {
    const eaten = Math.min(CELLAR_RULES.rage, bread);
    return { own: null, title, change: { bread: -eaten }, line: filled(rage, { bread: eaten }), picture: 'cellar-bad' };
  }
  if (own.meal === undefined) return null; // the king has not decided yet
  if (bread < own.meal) return { own: null, title, line: withered, picture: 'cellar-withered' };
  const change = { bread: -own.meal };
  if (own.evenings === undefined) return { own, title, change };
  const evenings = own.evenings - 1;
  if (evenings > 0) return { own: { ...own, evenings }, title, change };
  return { own: { visit: own.visit, bloomDay: day }, title, change, line: flowers, picture: 'cellar-good' };
}

function eveningOfApples({ day, own }) {
  const { gold, everyDays } = CELLAR_RULES.apple;
  const daysInBloom = day - own.bloomDay;
  const isRipe = daysInBloom % everyDays === 0;
  return isRipe ? { own, title: CELLAR_WORDS.title, change: { gold } } : null;
}

addLateVisitor(CELLAR, { name: CELLAR_WORDS.name, rank: 'common', voice: { voice: 'gus', tone: -1 }, look: lateLook('cellar') });
addLateStory({
  id: 'cellar',
  face: CELLAR,
  isForEverybody: true,
  most: { goldEveryEvening: CELLAR_RULES.apple.gold / CELLAR_RULES.apple.everyDays },
  restDays: 30,
  words: CELLAR_WORDS,
  isReady: ({ amounts }) => amounts.bread >= CELLAR_RULES.leastBread,
  begin: ({ day }) => ({ visit: 0, comesDay: day }),
  visitorsOf: ({ day, own }) => (own.comesDay !== undefined && day >= own.comesDay ? [CELLAR] : []),
  requestOf: cellarRequest,
  answer: answerAboutPlant,
  evening: eveningOfPlant,
});
