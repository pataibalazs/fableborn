// A quest: cockroaches in the storeroom. Every evening they eat bread, the people are ashamed of their town, and there are more of
// them. The king cannot end it. Every second day the exterminator comes; his price goes by their number, so waiting makes it dearer.
// Whoever pays at once is done after his second visit.
const ROACH_RULES = {
  first: 60, // of them on the first evening
  growth: 1.5, // times as many on the next day
  most: 400, // the storeroom has no room for more
  perLoaf: 20, // so many of them eat one loaf
  perSadness: 40, // and for so many of them the people lose 1 happiness
  goldEach: 2, // what the exterminator wants for one of them
  mostOfPurse: 0.5, // but never more than this part of the gold
  leastPrice: 20,
  taken: 0.8, // he catches this part of them ...
  allUpTo: 60, // ... or all, when there are not more than so many
  restDays: 2, // from one visit to the next
};
const EXTERMINATOR = 'exterminator';

const ROACH_WORDS = {
  name: 'Rocco Roachbane',
  words: {
    first: 'There are {count} roaches in your storeroom, Your Majesty! They eat your bread. I catch most of them for {price} gold. If you wait, there will be more. Shall I?',
    again: 'You waited, Your Majesty, and now there are {count} roaches! I catch most of them for {price} gold. Later it costs even more. Shall I start?',
    last: 'Only {count} roaches are left, Your Majesty. I catch every single one for {price} gold, and then it is over. Shall I?',
    lastCheap: 'Only a few roaches are left, Your Majesty. I catch every single one for a small purse, and then it is over. Shall I?',
  },
  thanks: 'Good. Please keep the door of the storeroom closed.',
  sorry: 'Then I come back in two days. They will not wait for me.',
  title: 'Roaches in the storeroom',
  goal: 'No roach is left in the storeroom.',
  found: 'There are roaches in the storeroom! They eat your bread every evening.',
  gone: 'The last roach is gone. The storeroom is clean again.',
  starved: 'There was no bread left to eat, so the last roaches moved on.',
  rows: { now: 'Roaches now', eaten: 'Bread eaten so far', tonight: 'Tonight they eat', visit: 'The exterminator comes' },
  days: { today: 'today', tomorrow: 'tomorrow', later: 'in {days} days' },
};

const roachesOfTomorrow = (count) => Math.min(ROACH_RULES.most, Math.round(count * ROACH_RULES.growth));

// Without any bread they starve, and every evening only half of them are left.
function roachesAfterHunger(count) {
  const left = Math.floor(count / 2);
  return left < ROACH_RULES.perLoaf / 2 ? 0 : left;
}

function hungerOfRoaches(count, { bread }) {
  const wanted = Math.ceil(count / ROACH_RULES.perLoaf);
  const inStore = Math.max(0, bread);
  return Math.min(wanted, inStore);
}

const sadnessOfRoaches = (count) => Math.round(count / ROACH_RULES.perSadness);

function priceOfExterminator(count, { gold }) {
  const { goldEach, mostOfPurse, leastPrice } = ROACH_RULES;
  const wanted = count * goldEach;
  const possible = gold * mostOfPurse;
  const price = Math.floor(Math.min(wanted, possible) / 10) * 10;
  return Math.max(leastPrice, price);
}

const catchesAll = (count) => count <= ROACH_RULES.allUpTo;

function roachesLeft(count) {
  if (catchesAll(count)) return 0;
  const caught = Math.round(count * ROACH_RULES.taken);
  return count - caught;
}

function wordsOfExterminator({ count, refused }, price) {
  const { first, again, last, lastCheap } = ROACH_WORDS.words;
  if (catchesAll(count)) return price < EXACT_PRICE_FROM ? lastCheap : last;
  return refused > 0 ? again : first;
}

function dayInWords(day, today) {
  const days = day - today;
  const { today: now, tomorrow, later } = ROACH_WORDS.days;
  if (days <= 0) return now;
  return days === 1 ? tomorrow : filled(later, { days });
}

addLateVisitor(EXTERMINATOR, { name: ROACH_WORDS.name, voice: { voice: 'woody', tone: -2 }, look: lateLook('exterminator') });

addLateStory({
  id: 'roaches',
  isQuest: true,
  restDays: 30,
  face: EXTERMINATOR,
  words: ROACH_WORDS,
  most: { price: 200 }, // whoever has little gold pays little, so nobody falls deeper into debt by it

  // Never when there is so little bread that the people would go hungry at once.
  isReady({ amounts }) {
    const suppers = suppersLeft(amounts);
    return suppers >= 2;
  },

  begin({ day }) {
    return { count: ROACH_RULES.first, eaten: 0, refused: 0, visitDay: day + 1, isNew: true };
  },

  visitorsOf({ day, own }) {
    const isComing = own.count > 0 && day >= own.visitDay;
    return isComing ? [EXTERMINATOR] : [];
  },

  requestOf({ amounts, own }) {
    const { count } = own;
    const price = priceOfExterminator(count, amounts);
    const words = filled(wordsOfExterminator(own, price), { count, price });
    return { words, thanks: ROACH_WORDS.thanks, sorry: ROACH_WORDS.sorry, change: { gold: -price }, changeIfRefused: {} };
  },

  answer({ accepted, day, own }) {
    const visitDay = day + ROACH_RULES.restDays;
    if (!accepted) return { ...own, refused: own.refused + 1, visitDay };
    const count = roachesLeft(own.count);
    return { ...own, count, refused: 0, visitDay };
  },

  evening({ amounts, own }) {
    const { count, isNew, ...known } = own;
    const { title, found, gone, starved } = ROACH_WORDS;
    const look = 'roaches';
    if (count === 0) return { own: null, change: {}, title, look, line: gone, picture: 'roaches-good' };
    const bread = hungerOfRoaches(count, amounts);
    const change = sumOfChanges({ bread: -bread }, { happiness: -sadnessOfRoaches(count) });
    const isStarving = bread === 0;
    const left = isStarving ? roachesAfterHunger(count) : roachesOfTomorrow(count);
    if (left === 0) return { own: null, change: {}, title, look, line: starved, picture: 'roaches-good' };
    const next = { ...known, count: left, eaten: own.eaten + bread };
    const card = isNew ? { line: found, picture: 'roaches-bad' } : {};
    return { own: next, change, title, look, ...card };
  },

  quest({ day, amounts, own }) {
    const { count, eaten, visitDay } = own;
    const tonight = hungerOfRoaches(count, amounts);
    const labels = ROACH_WORDS.rows;
    const rows = [
      [labels.now, String(count)],
      [labels.eaten, String(eaten)],
      [labels.tonight, String(tonight)],
      [labels.visit, dayInWords(visitDay, day)],
    ];
    return { title: ROACH_WORDS.title, goal: ROACH_WORDS.goal, rows, bar: { label: labels.now, value: count, of: ROACH_RULES.most } };
  },
});
