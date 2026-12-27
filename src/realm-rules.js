// The rules of debt, taxes, growth, happiness and unrest: tables, and functions that only calculate. Nothing here needs the page,
// so the simulator in tools/balance and the server can use this file as well. "amounts" is always { gold, bread, wood, people, happiness }.

// No amount ever falls below its limit. A yes may lead into debt, but not further than this.
const STOCK_LIMITS = { gold: -200, bread: -20, wood: -20, people: 0, happiness: 0 };
const STOCK_MOST = 1e12; // of anything; the ranking believes no more, see lib/ranking-rules.mjs
const PRICE_GOODS = ['gold', 'bread', 'wood', 'people']; // what a guest can ask for

// How content the people are, on a scale of its own: 50 is average, however many people there are. No step is 0: every answer
// moves the happiness.
const HAPPINESS_RULES = {
  average: 50,
  most: 100,
  calmFrom: 40, // the people grumble below it
  unrestBelow: 20, // and below this they are angry
  yes: { villager: 6, funny: 6, trade: 1, lasting: 2 }, // a joke pays in happiness
  no: { villager: 3, funny: 2, trade: 1, lasting: 1 },
  yesToHappy: { share: 0.2, least: 1 }, // so much of the step for a yes is left from the average on
  hunger: 2, // lost every morning while there is less than no bread
  gettingUsed: { share: 0.35, least: 1 }, // so much of what stands above the average is gone every morning: people get used to good things
};
const ROLE_OF_OTHERS = 'trade'; // for people without a role in quests/roles.js

// At the end of every day the people pay their tax: always the same, however many they are and however happy.
const EVENING_TAX = 50; // gold

// Every evening the town grows by a share of its people, times a factor of the happiness, and always rounded up. Between two
// points there is a straight line, and outside of them it stays the same.
const GROWTH = {
  shares: [{ people: 100, share: 0.1 }, { people: 1000, share: 0.05 }],
  factors: [{ happiness: 20, factor: 0 }, { happiness: 50, factor: 1 }, { happiness: 100, factor: 2 }],
};

// The tax collector comes to everybody who owes gold, once a day.
const DEBT_RULES = {
  gold: 200, // what he collects, however large the debt is
  unhappiness: 12, // what that costs: more than any no, and the people grumble unless they were very happy
  relief: 1, // what the people feel when the king sends him away
  nearLimit: 10, // so near to the limit nothing can be bought any more, and the king has no choice
  takesPlaceOf: 'trade',
};

const UNREST_RULES = {
  calming: 6, // the happiness after a yes to the angry villagers
  anger: 4, // what a no costs
  // What they ask for in gold: more, the more people there are, but never more than he has in his purse.
  prices: [{ below: 30, gold: 150 }, { below: 60, gold: 200 }, { below: Infinity, gold: 250 }],
  leastPrice: 20, // for less they do not even take off their boots
  leaving: { atLeast: 0.01, atMost: 0.3 }, // the share of those who leave every evening: just below the unrest, and at happiness 0
  peopleWhoStay: 5, // the last ones never leave
  takesPlaceOf: 'villager',
};

const TAX_COLLECTOR = 'tax-collector';
const ANGRY_VILLAGERS = 'angry-villagers';
// What every evening brings by itself. These names are saved, and the ranking knows the first one.
const TAXES = 'taxes';
const NEWCOMERS = 'newcomers';
const LEAVERS = 'leavers';

function stepFor(total, { share, least }) {
  const step = Math.round(total * share);
  return Math.max(least, step);
}

// ---- amounts
function happinessOnScale(happiness) {
  const atMost = Math.min(HAPPINESS_RULES.most, happiness);
  return Math.max(STOCK_LIMITS.happiness, atMost);
}

// What a kingdom has after a change like { gold: -120, people: 3 }. Nothing goes below its limit, and happiness not above its own.
function amountsAfter(amounts, change = {}) {
  const after = { ...amounts };
  PRICE_GOODS.forEach((key) => {
    const wanted = amounts[key] + (change[key] ?? 0);
    const possible = Math.min(STOCK_MOST, wanted);
    after[key] = Math.max(STOCK_LIMITS[key], possible);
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
    return isPrice && amounts[key] + difference < STOCK_LIMITS[key];
  });
}

// ---- happiness
function happinessOfAnswer(role, accepted, { happiness }, ownStep) {
  const steps = accepted ? HAPPINESS_RULES.yes : HAPPINESS_RULES.no;
  const usualStep = steps[role] ?? steps[ROLE_OF_OTHERS];
  const change = ownStep ?? (accepted ? usualStep : -usualStep); // some guests know their step themselves
  const areHappy = happiness >= HAPPINESS_RULES.average;
  const isLess = change > 0 && areHappy;
  return isLess ? stepFor(change, HAPPINESS_RULES.yesToHappy) : change;
}

const IDS_OF_THE_REALM = new Set([TAX_COLLECTOR, ANGRY_VILLAGERS]); // and those who come about a mission, see quests/missions.js
const isOfTheRealm = ({ id }) => IDS_OF_THE_REALM.has(id);

// Everything that an answer changes. The visitors of the realm know their happiness themselves, for all the others
// it follows from their role.
function changeOfAnswer(request, accepted, role, amounts) {
  const change = accepted ? request.change : request.changeIfRefused;
  if (isOfTheRealm(request)) return { ...change };
  if (accepted && request.isParty) return { ...change }; // everybody dances, also those who were happy before
  const happiness = happinessOfAnswer(role, accepted, amounts, change?.happiness);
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

// What the end of the day brings by itself: [{ id, change }]. "amounts" are those after the last answer.
function giftsOfRealm(amounts) {
  const arriving = arrivalsFor(amounts);
  const leaving = countOfLeaving(amounts);
  const gifts = [{ id: TAXES, change: { gold: EVENING_TAX } }];
  if (arriving > 0) gifts.push({ id: NEWCOMERS, change: { people: arriving }, evenings: 0 }); // tomorrow it is another number
  if (leaving > 0) gifts.push({ id: LEAVERS, change: { people: -leaving }, evenings: 0 });
  return gifts;
}

// ---- the night
// People get used to good things: a part of the happiness above the average melts in the night.
function happinessThatMelts({ happiness }) {
  const above = happiness - HAPPINESS_RULES.average;
  if (above <= 0) return 0;
  return stepFor(above, HAPPINESS_RULES.gettingUsed);
}

// What the kingdom has in the morning: the joy of yesterday is smaller, and the hungry have slept badly. Everything else was
// there in the evening already, see quests/effects.js.
function amountsOfMorning(evening) {
  const melting = happinessThatMelts(evening);
  const afterMelting = amountsAfter(evening, { happiness: -melting });
  if (afterMelting.bread >= 0) return afterMelting;
  return amountsAfter(afterMelting, { happiness: -HAPPINESS_RULES.hunger });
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
function offerOfCollector() {
  const { gold, unhappiness, relief } = DEBT_RULES;
  return { change: { gold, happiness: -unhappiness }, changeIfRefused: { happiness: relief } };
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
  const price = pays === 'gold' ? { gold: -priceOfCalm(amounts) } : {};
  return { change: { ...price, happiness: UNREST_RULES.calming }, changeIfRefused: { happiness: -UNREST_RULES.anger } };
}

// Whoever can pay hears those who want gold, everybody else those who want nothing.
function isTheirTurn(pays, amounts) {
  const canPay = priceOfCalm(amounts) > 0;
  return canPay === (pays === 'gold');
}
