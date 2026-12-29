// The rules of debt, taxes, food, growth, happiness and unrest: tables, and functions that only calculate. Nothing here needs the page,
// so the simulator in tools/balance and the server can use this file as well. "amounts" is always { gold, bread, wood, people, happiness }.

// No amount ever falls below its limit. A yes may lead into debt, but not further than this.
const STOCK_LIMITS = { gold: -200, bread: -20, wood: -20, people: 0, happiness: 0 };
const STOCK_MOST = 1e12; // of anything; the ranking believes no more, see lib/ranking-rules.mjs
const PRICE_GOODS = ['gold', 'bread', 'wood', 'people']; // what a guest can ask for

// How content the people are, on a scale of its own: 50 is average, however many people there are. Every yes makes them a bit
// happier. A no costs nothing by itself: only when something bad follows from it, and then it stands with the visit.
const HAPPINESS_RULES = {
  average: 50,
  most: 100,
  calmFrom: 40, // the people grumble below it
  unrestBelow: 20, // and below this they are angry
  yes: { villager: 6, funny: 6, trade: 1, lasting: 2 }, // a joke pays in happiness
  yesToHappy: { share: 0.2, least: 1 }, // so much of the step for a yes is left from the average on
  hunger: 5, // lost every morning while there is less than no bread
  everyNight: 5, // lost every night, because people get used to good things, but never below the average
};
const ROLE_OF_OTHERS = 'trade'; // for people without a role in quests/roles.js

// A guest who takes so much gold for joy always gives all of it, also to people who are happy already.
const GOLD_FOR_FULL_JOY = 40;

// At the end of every day the people pay their tax. Only a very small town cannot pay all of it. Below the average of the happiness
// they pay less and less, and at 0 nothing.
const EVENING_TAX = 50; // gold
const TAX_PER_PERSON = 2; // and never more than this

// Every evening the people eat: one loaf for so many of them. A large town bakes the rest itself, or the bread would never be
// enough again.
const PEOPLE_PER_LOAF = 20;
const MOST_LOAVES = 15;

// Every evening the town grows by a share of its people, times a factor of the happiness, and always rounded up. Between two
// points there is a straight line, and outside of them it stays the same. Up to 1000 people the town grows fast through all its
// stages; a city grows more slowly, but it still gets more new people every evening than it had before.
const GROWTH = {
  shares: [{ people: 100, share: 0.1 }, { people: 1000, share: 0.05 }, { people: 3000, share: 0.03 }],
  factors: [{ happiness: 20, factor: 0 }, { happiness: 50, factor: 1 }, { happiness: 100, factor: 2 }],
};

// The tax collector comes to everybody who owes gold, once a day.
const DEBT_RULES = {
  gold: 200, // what he collects, however large the debt is
  unhappiness: [12, 18, 25], // what that costs: more than any no, and more again when he has collected something lately
  lately: 7, // days
  relief: 1, // what the people feel when the king sends him away
  nearLimit: 10, // so near to the limit nothing can be bought any more, and the king has no choice
  takesPlaceOf: 'trade',
};

const UNREST_RULES = {
  calming: 6, // the happiness after a yes to the angry villagers
  anger: 4, // what a no costs ...
  plunder: { share: 0.1, least: 50 }, // ... and the gold that they take then, but never more than there is
  restDays: 3, // they come at most every third day
  // What they ask for in gold: more, the more people there are, but never more than he has in his purse.
  prices: [{ below: 30, gold: 150 }, { below: 60, gold: 200 }, { below: Infinity, gold: 250 }],
  leastPrice: 20, // for less they do not even take off their boots
  leaving: { atLeast: 0.01, atMost: 0.3 }, // the share of those who leave every evening: just below the unrest, and at happiness 0
  peopleWhoStay: 5, // the last ones never leave, and nobody can take them
  takesPlaceOf: 'villager',
};

// Those who attack when they get nothing: a no takes a part of the people, and the larger the town, the sadder are the others.
const ATTACK_RULES = {
  share: 0.1,
  sadness: [{ above: 330, happiness: 10 }, { above: 120, happiness: 7 }, { above: 50, happiness: 5 }], // of people; in a smaller town what stands with the visit
  largeTown: 300, // with more people than this ...
  restDays: 4, // ... one of them comes when none has been planned for so many days
  takesPlaceOf: 'trade',
};

// Whoever wakes up with little wood, or with less bread than the next suppers need, finds somebody in the queue on that day who
// brings or sells it. It has to be before nothing is left: wood never falls below nothing, so nobody would ever come.
const HELP_RULES = {
  suppers: 2, // so much bread is little
  wood: 15, // and less wood than this
  least: 10, // pieces; fewer are no help
  takesPlaceOf: 'trade',
};

const HUNGRY_SHARE = 0.5; // so many of the new people still come on an evening without enough bread
const SUPPERS_TO_WARN = 2;

const TAX_COLLECTOR = 'tax-collector';
const ANGRY_VILLAGERS = 'angry-villagers';
// What every evening brings by itself. These names are saved, and the ranking knows the first one.
const TAXES = 'taxes';
const SUPPER = 'supper';
const NEWCOMERS = 'newcomers';
const LEAVERS = 'leavers';
const TRIBUTE = 'tribute'; // see quests/tribute.js

function stepFor(total, { share, least }) {
  const step = Math.round(total * share);
  return Math.max(least, step);
}

// ---- amounts
function happinessOnScale(happiness) {
  const atMost = Math.min(HAPPINESS_RULES.most, happiness);
  return Math.max(STOCK_LIMITS.happiness, atMost);
}

// Below this an amount cannot fall. The last people always stay, and where there are fewer of them already, nobody goes.
function leastOf(key, amounts) {
  if (key !== 'people') return STOCK_LIMITS[key];
  return Math.min(amounts.people, UNREST_RULES.peopleWhoStay);
}

// What a kingdom has after a change like { gold: -120, people: 3 }. Nothing goes below its limit, and happiness not above its own.
function amountsAfter(amounts, change = {}) {
  const after = { ...amounts };
  PRICE_GOODS.forEach((key) => {
    const wanted = amounts[key] + (change[key] ?? 0);
    const possible = Math.min(STOCK_MOST, wanted);
    const least = leastOf(key, amounts);
    after[key] = Math.max(least, possible);
  });
  const wantedHappiness = amounts.happiness + (change.happiness ?? 0);
  after.happiness = happinessOnScale(wantedHappiness);
  return after;
}

// ---- paying
// The first good that would go below its limit with this change, or undefined when the king can pay.
function missingGoodFor(change = {}, amounts) {
  return PRICE_GOODS.find((key) => {
    const difference = change[key] ?? 0;
    const isPrice = difference < 0;
    const least = leastOf(key, amounts);
    return isPrice && amounts[key] + difference < least;
  });
}

// The goods that are nearly gone, and which somebody has to bring.
function goodsInNeed(amounts) {
  const breadForSuppers = loavesFor(amounts) * HELP_RULES.suppers;
  const least = { bread: breadForSuppers, wood: HELP_RULES.wood };
  return Object.keys(least).filter((good) => amounts[good] < least[good]);
}

// ---- happiness
function happinessOfYes(role, { happiness }, ownStep) {
  const steps = HAPPINESS_RULES.yes;
  const change = ownStep ?? steps[role] ?? steps[ROLE_OF_OTHERS]; // some guests know their step themselves
  const areHappy = happiness >= HAPPINESS_RULES.average;
  const isLess = change > 0 && areHappy;
  return isLess ? stepFor(change, HAPPINESS_RULES.yesToHappy) : change;
}

// Whether this guest takes a lot of gold for joy: then it is a fair trade, however happy the people are.
function sellsJoy({ gold = 0, happiness = 0 } = {}) {
  return happiness > 0 && -gold >= GOLD_FOR_FULL_JOY;
}

const IDS_OF_THE_REALM = new Set([TAX_COLLECTOR, ANGRY_VILLAGERS]); // and those who come about a mission, see quests/missions.js
const isOfTheRealm = ({ id }) => IDS_OF_THE_REALM.has(id);

// Everything that an answer changes. After a no it is only what stands with the visit. The happiness after a yes follows from the
// role, but some guests and the visitors of the realm know it themselves. With "isWholeJoy" all of it is given, however happy the people are.
function changeOfAnswer(request, accepted, role, amounts) {
  if (!accepted) return { ...request.changeIfRefused };
  const { change } = request;
  const isAsItStands = isOfTheRealm(request) || request.isWholeJoy || sellsJoy(change);
  if (isAsItStands) return { ...change };
  const happiness = happinessOfYes(role, amounts, change?.happiness);
  return { ...change, happiness };
}

// Before December 25, 2026 happiness was measured against the number of people: as much as there are people was average.
function happinessFromOldScale({ people, happiness = people }) {
  if (people === 0) return HAPPINESS_RULES.average;
  const share = happiness / people;
  const converted = Math.round(share * HAPPINESS_RULES.average);
  return happinessOnScale(converted);
}

// 'calm', 'grumbling' or 'unrest'
function moodOf({ people, happiness }) {
  const isCalm = happiness >= HAPPINESS_RULES.calmFrom;
  if (isCalm || people === 0) return 'calm';
  const isUnrest = happiness < HAPPINESS_RULES.unrestBelow;
  return isUnrest ? 'unrest' : 'grumbling';
}

// ---- the evening: the tax, and who comes and who leaves
// The value at a place on the line through these points, for example { happiness: 50, factor: 1 }.
function valueBetween(points, { place, value, at }) {
  const next = points.findIndex((point) => point[place] >= at);
  if (next === 0) return points[0][value];
  if (next < 0) return points.at(-1)[value];
  const [from, to] = [points[next - 1], points[next]];
  const way = (at - from[place]) / (to[place] - from[place]);
  return from[value] + (to[value] - from[value]) * way;
}

// Always up, but a tenth of 70 is 7, also when the computer says 7.000000000000001.
function roundUpPeople(exactCount) {
  const precise = Math.round(exactCount * 1e6) / 1e6;
  return Math.ceil(precise);
}

// How many new people come this evening. As long as anybody comes, there is at least one.
function arrivalsFor({ people, happiness }) {
  const share = valueBetween(GROWTH.shares, { place: 'people', value: 'share', at: people });
  const factor = valueBetween(GROWTH.factors, { place: 'happiness', value: 'factor', at: happiness });
  if (factor === 0) return 0;
  const count = roundUpPeople(people * share * factor);
  return Math.max(1, count);
}

// How many leave this evening. Just below the unrest it is a small share, and it grows faster and faster on the way to 0. The
// last ones never go.
function countOfLeaving(amounts) {
  if (moodOf(amounts) !== 'unrest') return 0;
  const { people, happiness } = amounts;
  const { atLeast, atMost } = UNREST_RULES.leaving;
  const depth = 1 - happiness / HAPPINESS_RULES.unrestBelow;
  const share = atLeast + (atMost - atLeast) * depth ** 2;
  const wantToGo = roundUpPeople(people * share);
  const mayGo = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  return Math.min(wantToGo, mayGo);
}

// The tax of this evening. An empty town pays nothing.
function taxOf({ people, happiness }) {
  const mostPossible = people * TAX_PER_PERSON;
  const usual = Math.min(EVENING_TAX, mostPossible);
  const willingness = Math.min(1, happiness / HAPPINESS_RULES.average);
  return Math.round(usual * willingness);
}

// How much bread the people eat this evening. A handful of them hardly eats anything.
function loavesFor({ people }) {
  const wanted = Math.floor(people / PEOPLE_PER_LOAF);
  return Math.min(MOST_LOAVES, wanted);
}

// How many come when the people may be hungry. "breadToCome" is what guests still bring this evening.
function newcomersFor(amounts, breadToCome = 0) {
  const arriving = arrivalsFor(amounts);
  const breadAfterSupper = amounts.bread + breadToCome - loavesFor(amounts);
  return breadAfterSupper < 0 ? Math.ceil(arriving * HUNGRY_SHARE) : arriving;
}

// For how many evenings the bread is enough, when nothing changes. A town that is too small to eat any has enough for ever.
function suppersLeft(amounts) {
  const loaves = loavesFor(amounts);
  if (loaves === 0) return Infinity;
  return Math.max(0, Math.floor(amounts.bread / loaves));
}

// What the end of the day brings by itself, and what it takes: [{ id, change }]. "amounts" are those after the last answer.
function giftsOfRealm(amounts, breadToCome = 0) {
  const arriving = newcomersFor(amounts, breadToCome);
  const leaving = countOfLeaving(amounts);
  const loaves = loavesFor(amounts);
  const gifts = [{ id: TAXES, change: { gold: taxOf(amounts) } }];
  if (loaves > 0) gifts.push({ id: SUPPER, change: { bread: -loaves }, evenings: 0 }); // as many as there are people today
  if (arriving > 0) gifts.push({ id: NEWCOMERS, change: { people: arriving }, evenings: 0 }); // tomorrow it is another number
  if (leaving > 0) gifts.push({ id: LEAVERS, change: { people: -leaving }, evenings: 0 });
  return gifts;
}

// ---- the night
// People get used to good things: every night the same step is gone, until the average is reached.
function happinessThatMelts({ happiness }) {
  const { average, everyNight } = HAPPINESS_RULES;
  const above = Math.max(0, happiness - average);
  return Math.min(everyNight, above);
}

// Why the people are less happy in the morning: { melted, hungry }
function sadnessOfNight(evening) {
  const melted = happinessThatMelts(evening);
  const left = evening.happiness - melted;
  const isHungry = evening.bread < 0;
  const hungry = isHungry ? Math.min(left, HAPPINESS_RULES.hunger) : 0;
  return { melted, hungry };
}

// What the kingdom has in the morning: the joy of yesterday is smaller, and the hungry have slept badly. Everything else was
// there in the evening already, see quests/effects.js.
function amountsOfMorning(evening) {
  const { melted, hungry } = sadnessOfNight(evening);
  const sadness = melted + hungry;
  return amountsAfter(evening, { happiness: -sadness });
}

function canStillBorrow({ gold }) {
  return gold > STOCK_LIMITS.gold + DEBT_RULES.nearLimit;
}

const isInDebt = ({ gold }) => gold < 0;

// Who comes tomorrow because of the state of the kingdom.
function realmVisitorsAfter(evening) {
  const visitors = [];
  if (isInDebt(evening)) visitors.push({ id: TAX_COLLECTOR });
  if (moodOf(evening) === 'unrest') visitors.push({ id: ANGRY_VILLAGERS });
  return visitors;
}

// ---- what the two visitors ask
// "taxDays" are the days on which he has collected something: the more of them lately, the angrier the people are.
const countOfLateTaxes = (taxDays, day) => taxDays.filter((taxDay) => day - taxDay <= DEBT_RULES.lately).length;

function offerOfCollector(taxDays = [], day = 1) {
  const { gold, unhappiness, relief } = DEBT_RULES;
  const times = countOfLateTaxes(taxDays, day);
  const step = Math.min(times, unhappiness.length - 1);
  return { change: { gold, happiness: -unhappiness[step] }, changeIfRefused: { happiness: relief } };
}

// The gold that the angry villagers want, or 0 when there is not enough in the purse. They never lead a king into debt.
function priceOfCalm({ gold, people }) {
  const { gold: wanted } = UNREST_RULES.prices.find(({ below }) => people < below);
  const inPurse = Math.floor(gold / 10) * 10;
  const price = Math.min(wanted, inPurse);
  return price >= UNREST_RULES.leastPrice ? price : 0;
}

// pays: 'gold' | 'nothing'
function calmingFor(pays, amounts) {
  const { calming, anger, plunder } = UNREST_RULES;
  const isAboutGold = pays === 'gold';
  const price = isAboutGold ? { gold: -priceOfCalm(amounts) } : {};
  const wanted = Math.max(plunder.least, Math.round(amounts.gold * plunder.share));
  const taken = isAboutGold ? { gold: -Math.min(wanted, amounts.gold) } : {};
  return { change: { ...price, happiness: calming }, changeIfRefused: { ...taken, happiness: -anger } };
}

// Whoever can pay hears those who want gold, everybody else those who want nothing.
function isTheirTurn(pays, amounts) {
  const canPay = priceOfCalm(amounts) > 0;
  return canPay === (pays === 'gold');
}
