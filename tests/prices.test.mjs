// From 30 gold on a guest says the exact price, below it he only hints at it, and whoever builds says how much gold and how much wood.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import { assertFits, bubblesOf } from './bubbles.mjs';
import { gameFile, loadGame } from './load-game.mjs';

const require = createRequire(import.meta.url);
const { saidAmounts, saidPrices, describePriceProblem } = require('../tools/balance/said-prices.js');
const { PRICE_HINTS, sizeOf, hintsIn } = require('../tools/balance/price-hints.js');
const world = { location: { protocol: 'file:' } }; // no server that knows the guests of a date
const run = loadGame({ world, more: ['src/trophies/gifts.js'] });
const { guests: everybody } = run('new GuestBook()');
const guests = new Map([...everybody].filter(([, { comesToCourt }]) => comesToCourt)); // the others are only known to old kingdoms
const GOODS = ['gold', 'bread', 'wood'];
const LEAST_PRICE = 10; // less than that is not a price
const visitsOf = (id) => guests.get(id).visits;
const goldOf = ({ change = {} }) => change.gold ?? 0;
// What a mission takes every evening is a price as well, when nothing has to be paid at once.
const withDailyPrice = (visit) => {
  const daily = visit.mission?.everyEvening?.gold ?? 0;
  return daily < 0 && goldOf(visit) === 0 ? { ...visit, change: { ...visit.change, gold: daily } } : visit;
};
const allVisits = [...guests.values()].flatMap(({ id, visits }) => visits.map((visit, index) => ({ ...withDailyPrice(visit), id, name: `${id}, visit ${index}` })));
const priced = allVisits.filter((visit) => goldOf(visit) <= -LEAST_PRICE);


test('prices are read from words and from digits', () => {
  assert.deepEqual(saidPrices('One hundred and twenty gold, please.'), [120]);
  assert.deepEqual(saidPrices('Two hundred gold. Or one hundred and a hug. No? Two hundred.'), [200]);
  assert.deepEqual(saidPrices('Seventy-five gold, or 45 gold?'), [75, 45]);
  assert.deepEqual(saidPrices('One last thing: she offers gold for ten carts.'), []);
});

test('bread and wood are read from the words, too', () => {
  assert.deepEqual(saidAmounts('May I have 12 wood, and twenty-five loaves?', 'wood'), [12]);
  assert.deepEqual(saidAmounts('May I have 12 wood, and twenty-five loaves?', 'bread'), [25]);
  assert.deepEqual(saidAmounts('I bring you gold and wood every evening.', 'wood'), []);
});

test('from 30 gold on the right number has to be said', () => {
  assert.equal(describePriceProblem('30 gold, please!', { gold: -30 }), null);
  assert.equal(describePriceProblem('A few coins, please!', { gold: -30 }), 'takes 30 gold and does not say it');
  assert.equal(describePriceProblem('150 gold, please!', { gold: -150 }), null);
  assert.equal(describePriceProblem('A chest of gold, please!', { gold: -150 }), 'takes 150 gold and does not say it');
  assert.equal(describePriceProblem('120 gold, please!', { gold: -150 }), 'says 120 gold, but takes 150');
});

test('whoever builds says how much gold and how much wood, however little it is', () => {
  assert.equal(describePriceProblem('It costs 40 gold and 8 wood.', { gold: -40, wood: -8 }), null);
  assert.equal(describePriceProblem('I need 8 wood.', { wood: -8, bread: 14 }), null);
  assert.equal(describePriceProblem('It costs a few coins and 8 wood.', { gold: -40, wood: -8 }), 'takes 40 gold and does not say it');
  assert.equal(describePriceProblem('It costs 150 gold.', { gold: -150, wood: -50 }), 'takes 50 wood and does not say it');
  assert.equal(describePriceProblem('It costs 40 gold and 9 wood.', { gold: -40, wood: -8 }), 'says 9 wood, but takes 8');
});

test('below 30 gold a hint is enough, it fits the size, and a number has to be the right one', () => {
  assert.equal(describePriceProblem('A few coins, please!', { gold: -20 }), null);
  assert.equal(describePriceProblem('Some gold, please!', { gold: -29 }), null);
  assert.equal(describePriceProblem('May I have it?', { gold: -20 }), 'takes 20 gold without a hint');
  assert.equal(describePriceProblem('Some bread, please!', { bread: -15 }), 'hints at bread with "some bread" (small), but 15 is middle');
  assert.equal(describePriceProblem('Ten gold, please!', { gold: -10 }), null);
  assert.equal(describePriceProblem('Ten gold, please!', { gold: -20 }), 'says 10 gold, but takes 20');
  assert.equal(describePriceProblem('Two full purses, please!', { gold: -25 }), 'only hints at prices, but says "Two full purses"');
  assert.equal(describePriceProblem('A few coins for you!', { gold: 20 }), 'hints at gold with "a few coins" (small), but takes none');
  assert.equal(describePriceProblem('May I have some wood?', { wood: -15 }), 'takes 15 wood and does not say it');
});

test('small, middle and big prices in bread are different', () => {
  assert.deepEqual([9, 10, 20].map((amount) => sizeOf('bread', amount)), ['small', 'middle', 'big']);
});

test('every guest says the price as he should, and what he says is true', () => {
  const saysMore = ({ takesAll, isLucky, isLuckyAtOnce, sells }) => takesAll || isLucky || isLuckyAtOnce || sells; // "all your gold", a prize as well, or a price for two logs
  const givesWay = ({ id }) => id === 'florian-holdstill'; // Isabella Rose comes instead of him, with sentences of her own
  const known = allVisits.filter((visit) => !saysMore(visit) && !visit.event && !givesWay(visit));
  const problems = known.map(({ name, words, change }) => ({ name, problem: describePriceProblem(words, change ?? {}), words })).filter(({ problem }) => problem);
  assert.deepEqual(problems, []);
});

// Whoever builds something needs wood. The big things need more than a new kingdom has, and more than it can borrow for a second one.
const START_WOOD = 20; // see STOCK_ITEMS in src/stock.js
const BUILDINGS = {
  'sven-sweatson': { gold: 100, wood: 40 }, 'baron-bubbles': { gold: 150, wood: 60 }, 'adam-wondra': { gold: 150, wood: 50 },
  'barnaby-bugg': { gold: 80, wood: 30 }, 'telon-pusk': { wood: 40 },
};

test('every deal for which something is built costs wood, and both numbers are said', () => {
  Object.entries(BUILDINGS).forEach(([id, { gold, wood }]) => {
    visitsOf(id).forEach(({ words, change }, index) => {
      const place = `${id}, visit ${index}`;
      if (gold) assert.equal(change.gold, -gold, place);
      assert.ok(-change.wood >= wood && -change.wood > START_WOOD, place);
      assert.match(words, new RegExp(`${-change.wood} wood`), place);
      if (gold) assert.match(words, new RegExp(`${gold} gold and ${wood} wood`), place);
    });
  });
});

test('several guests bring wood, and there is wood for bread, for gold and for nothing', () => {
  const isLoad = ({ change = {}, sells }) => sells?.good === 'wood' || change.wood >= 10;
  const withWood = allVisits.filter(isLoad);
  const givers = new Set(withWood.map(({ id }) => id));
  assert.ok(givers.size >= 5, [...givers].join(', '));
  assert.ok(withWood.some(({ change }) => change.bread < 0));
  assert.ok(withWood.some(({ change }) => change.gold < 0));
  assert.ok(withWood.some(({ change }) => !change.gold && !change.bread));
});

test('there are small prices and big ones', () => {
  const prices = priced.map((visit) => -goldOf(visit));
  const big = prices.filter((price) => price >= 100);
  assert.ok(prices.length >= 25, `${prices.length} prices`);
  assert.ok(big.length >= 4, `${big.length} big ones`);
  const ofOthers = priced.filter(({ id }) => id !== 'florian-holdstill').map((visit) => -goldOf(visit));
  assert.equal(Math.max(...ofOthers), 150); // in a village, see tests/amounts.test.mjs for the larger towns
  assert.equal(Math.max(...prices), 1600); // the wedding, see tests/wedding.test.mjs
});

test('every amount is a whole number of something that the king has', () => {
  const goods = ['gold', 'bread', 'wood', 'people', 'happiness'];
  allVisits.forEach(({ name, change, changeIfRefused, sells }) => {
    const entries = [...Object.entries(change ?? {}), ...Object.entries(changeIfRefused ?? {})];
    const isByThePiece = sells !== undefined; // one log costs half a gold, and the king pays for all of them together
    entries.forEach(([key, amount]) => assert.ok(goods.includes(key) && (isByThePiece || Number.isInteger(amount)), `${name}: ${key} ${amount}`));
  });
});

test('a yes always changes something, at once or in the evening', () => {
  const pointless = allVisits.filter(({ change = {}, isLucky, isLuckyAtOnce, takesAll, mission, event, plan }) => !isLucky && !isLuckyAtOnce && !takesAll && !mission && !event && !plan.prizes && Object.values(change).every((amount) => amount === 0));
  const names = pointless.map(({ name }) => name);
  assert.deepEqual(names, []);
});

test('many of the trophies cost gold', () => {
  const gifts = run('TROPHY_GIFTS');
  const costly = gifts.filter(({ guest, visit }) => goldOf(visitsOf(guest)[visit - 1]) <= -LEAST_PRICE);
  assert.ok(costly.length >= 6, `${costly.length} of ${gifts.length}`);
});

test('requests fit into the speech bubble', () => {
  allVisits.forEach((visit) => assertFits(visit, visit.name));
});

test('nobody needs a second bubble', () => {
  const inSeveral = allVisits.filter((visit) => bubblesOf(visit).length > 1);
  assert.deepEqual(inSeveral.map(({ name }) => name), []); // people want to be quick
});

// ---- the tax collector and the angry villagers
const realmFiles = ['src/quests/bubbles.js', 'src/cast/realm.js'];
const realmCode = realmFiles.map((file) => readFileSync(gameFile(file), 'utf8')).join('\n');
const { REALM_VISITORS, REALM_WORDS } = vm.runInNewContext(`${realmCode}\n({ REALM_VISITORS, REALM_WORDS })`);
const [taxCollector, villagers] = ['tax-collector', 'angry-villagers'].map((id) => REALM_VISITORS.find((visitor) => visitor.id === id));
const LONGEST_NUMBER = '500';
const LONGEST_REQUEST = 180;
const withNumber = (text) => text.replace(/\{\w+\}/g, LONGEST_NUMBER);

test('the tax collector and the villagers have enough to say, and nothing is said twice', () => {
  assert.ok(taxCollector.visits.length >= 6);
  assert.ok(villagers.visits.length >= 5);
  const freeOnes = villagers.visits.filter(({ pays }) => pays === 'nothing');
  assert.ok(freeOnes.length >= 1, 'a king without anything hears a request, too');
  const visits = [...taxCollector.visits, ...villagers.visits];
  const lines = visits.flatMap(({ words, again, thanks, sorry }) => [words, again, thanks, sorry]).filter(Boolean);
  assert.equal(new Set(lines).size, lines.length);
  const agains = taxCollector.visits.map(({ again }) => again);
  const spoken = [...visits.flatMap(({ bubbles }) => bubbles), ...agains];
  spoken.forEach((bubble) => assert.ok(withNumber(bubble).length <= LONGEST_REQUEST, bubble));
  villagers.visits.forEach(({ words, sorry }) => assert.ok(sorry, words));
  taxCollector.visits.forEach(({ words, sorry }) => assert.equal(sorry, undefined, words)); // nobody can refuse
});

test('they say the amount exactly where there is one, and the collector says who pays for it', () => {
  const placesIn = (words) => [...words.matchAll(/\{(\w+)\}( \w+)/g)].map(([, name, unit]) => name + unit);
  taxCollector.visits.forEach(({ words }) => {
    assert.deepEqual(placesIn(words), ['gold gold'], words);
    assert.match(words, /([Yy]our people|[Tt]hey) will be less happy/);
  });
  taxCollector.visits.forEach(({ words, again }) => {
    assert.match(words, /[Yy]ou owe gold/);
    assert.match(again, /[Yy]ou owe gold (to the geese )?again/);
    assert.match(again, /really angry/);
    [words, again].forEach((said) => assert.match(said, /no choice|say no|or you can say yes|how it is|Nobody asks you/, said));
    assert.deepEqual(placesIn(again), ['gold gold'], again);
  });
  const wanted = { gold: ['price gold'], bread: ['price loaves'], wood: ['price logs'], nothing: [] };
  villagers.visits.forEach(({ pays, words }) => {
    assert.deepEqual(placesIn(words), wanted[pays], words);
    assert.doesNotMatch(words, /\d/);
  });
});

test('evening lines and reasons are short', () => {
  const { blocked, tooMuch, forced, firstDebt, morning, shortTomorrow, bakeryFull, noBakery, ...evening } = REALM_WORDS;
  Object.entries(evening).forEach(([kind, lines]) => {
    assert.ok(lines.length >= 2, kind);
    lines.forEach((line) => assert.ok(withNumber(line).length <= 64, line));
  });
  [shortTomorrow, bakeryFull, noBakery].forEach((line) => assert.ok(line.length <= 64, line));
  ['leaving'].forEach((kind) => evening[kind].forEach((line) => assert.match(line, /^\{count\} people /)));
  assert.deepEqual(Object.keys(blocked).sort(), ['bread', 'gold', 'people']);
  [...Object.values(blocked), forced].forEach((line) => assert.ok(line.length <= 45, line));
  assert.ok(firstDebt.length <= 95, firstDebt); // two lines
  Object.values(morning).forEach((line) => assert.ok(line.length <= 64, line));
  Object.values(tooMuch).forEach((line) => assert.ok(line.length <= 80, line));
  assert.doesNotMatch(tooMuch.bread, /[\d{]/, 'nobody says a number for bread');
  [tooMuch.gold, tooMuch.goldInDebt].forEach((line) => assert.match(line, /\{most\} gold/));
  assert.match(tooMuch.wood, /\{needed\} wood/);
});
