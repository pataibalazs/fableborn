// Writes lib/ranking-numbers.mjs: what the ranking has to know about the game, taken from the game's own files.
// The ranking of the first game is closed, and 2.0 was the last game that it had to know. So nobody has to run it any more, and it only
// understands the rules of the games up to 2.0: put the folder of such a game into the variable GAME_FOLDER.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { EIGHTH_NUMBERS } from '../../lib/ranking-eighth-numbers.mjs';
import { mostArrivals } from '../../lib/town-growth.mjs';

const require = createRequire(import.meta.url);
const { loadGame } = require('../balance/load-game.js');

const TARGET = new URL('../../lib/ranking-numbers.mjs', import.meta.url);
const RANKED = ['gold', 'people'];
const CROWDS = 6000; // so many kingdoms, each with one person more, show whether the growth is understood
const HEAD = '// Written by tools/ranking/write-numbers.mjs from the files of the game. Do not change it by hand.\n';

const range = (count) => Array.from({ length: count }, (_, i) => i);
const roundUp = (number) => Math.ceil(number * 1000) / 1000;

// ---- the guests
// The most that a yes can bring, or take: a number for every visit, and one for all visits after those.
function gainsOf(guest, key, mostFactor = 1) {
  return mostOfVisits(guest, (change, luck) => {
    const isSold = key === 'people' && (change.gold ?? 0) < 0; // a larger town gets more people for more gold
    const inLargeTown = isSold ? mostFactor : 1;
    const mostGain = Math.round((change[key] ?? 0) * inLargeTown);
    return Math.max(0, mostGain, luck[key] ?? 0);
  });
}

function pricesOf(guest) {
  return mostOfVisits(guest, ({ gold = 0 }, luck, mostPrice) => Math.max(0, -gold, mostPrice));
}

// Whoever says something else after a no can be heard on any visit when he gets his yes.
function mostOfVisits({ kind, visits, movesOn }, read) {
  const gains = visits.map(({ change, mostLuck, mostPrice }) => read(change ?? {}, mostLuck ?? {}, mostPrice ?? 0));
  const [first, ...later] = gains;
  const best = Math.max(0, ...later);
  const again = later.length > 0 ? best : first;
  if (movesOn) return { visits: [], again: Math.max(...gains) };
  const isGamble = kind === 'gamble'; // its second visit is the good ending or the bad one
  return isGamble ? { visits: [first, best], again: best } : { visits: gains, again };
}

const mostFactorOf = (game) => readOrNull(game, 'MOST_TOWN_FACTOR') ?? 1;

function readGuests(game) {
  const { guests } = new game.GuestBook();
  const entries = [];
  guests.forEach((guest, id) => {
    const refusals = guest.visits.map(({ changeIfRefused }) => changeIfRefused ?? {});
    const isPaidForNo = refusals.some((change) => RANKED.some((key) => change[key] > 0));
    const isPricedForNo = refusals.some(({ gold = 0 }) => gold < 0);
    if (isPricedForNo) throw new Error(`${id} takes gold for a no, and lib/ranking-rules.mjs does not count that yet`);
    if (isPaidForNo) throw new Error(`${id} gives something for a no, and lib/ranking-rules.mjs does not count that yet`);
    const gold = gainsOf(guest, 'gold');
    const people = gainsOf(guest, 'people', mostFactorOf(game));
    const price = pricesOf(guest);
    const amounts = [gold, people, price].flatMap(({ visits, again }) => [...visits, again]);
    if (amounts.some((amount) => amount > 0)) entries.push([id, { gold, people, price }]);
  });
  entries.push(...readEnvoys(game), ...readLateStories(game), ...readCrown(game));
  return Object.fromEntries(entries);
}

// Those whom Al Liance brings say the same every time, see src/quests/envoys.js.
function readEnvoys(game) {
  const envoys = readOrNull(game, 'ENVOYS') ?? [];
  return envoys.map(({ id, change }) => {
    const visitor = { visits: [{ change }] };
    const mostFactor = mostFactorOf(game);
    const price = pricesOf(visitor);
    const pricesInTown = { visits: price.visits.map((gold) => Math.ceil(gold * mostFactor)), again: Math.ceil(price.again * mostFactor) };
    return [id, { gold: gainsOf(visitor, 'gold'), people: gainsOf(visitor, 'people', mostFactor), price: pricesInTown }];
  });
}

// The traps and quests of a rich king: the most that one of them brings from its beginning to its end, see src/late.
const storiesOf = (game) => [...(readOrNull(game, 'LATE_STORIES')?.values() ?? [])];

function readLateStories(game) {
  const always = (amount = 0) => ({ visits: [], again: amount });
  const paying = storiesOf(game).filter(({ most }) => most);
  return paying.map(({ id, most }) => [`late-${id}`, { gold: always(most.gold), people: always(most.people), price: always(most.price) }]);
}

// The secret group (src/late/secret-crown.js). Each of its people comes once in every round and makes one offer.
const CROWN_STORY = 'crown';

function readCrown(game) {
  const people = readOrNull(game, 'CROWN_PEOPLE') ?? {};
  return Object.entries(people).map(([id, { change }]) => {
    const visitor = { visits: [{ change }] };
    return [id, { gold: gainsOf(visitor, 'gold'), people: gainsOf(visitor, 'people'), price: pricesOf(visitor) }];
  });
}

// Whose visits can be read from a story itself: { story: [visitor, ...] }.
function readStoryVisitors(game) {
  const ids = readCrown(game).map(([id]) => id);
  return { [CROWN_STORY]: ids };
}

// What such a story brings for ever.
function readLateDeals(game) {
  const lasting = storiesOf(game).filter(({ most }) => most?.goldEveryEvening);
  const entries = lasting.map(({ id, most }) => [`late-${id}`, most.goldEveryEvening]);
  return Object.fromEntries(entries);
}

// What comes in every morning when every guest who brings such a thing has done so.
function readMornings(game) {
  const { guests } = new game.GuestBook();
  const visits = [...guests.values()].flatMap((guest) => guest.visits);
  const countOf = (key) => visits.filter(({ effect }) => effect === key).length;
  return { gold: countOf('gold'), people: countOf('people') };
}

// The people of stories.js came only in the first version. The best answer that any of them could get.
function readStoryBest(game) {
  const { CHAPTERS, EVERYDAY, MORE_EVERYDAY, VILLAGER_REQUESTS } = game;
  const requests = [...Object.values(CHAPTERS), ...EVERYDAY, ...MORE_EVERYDAY, ...VILLAGER_REQUESTS];
  const changes = requests.flatMap(({ change, changeIfRefused }) => [change ?? {}, changeIfRefused ?? {}]);
  const bestOf = (key) => Math.max(...changes.map((change) => change[key] ?? 0));
  return { gold: bestOf('gold'), people: bestOf('people') };
}

// ---- debts and taxes, only in games that have them (src/realm-rules.js)
function readOrNull(game, name) {
  return vm.runInContext(`typeof ${name} === 'undefined' ? null : ${name}`, game.sandbox);
}

// "debt" is what the king owes at least when the collector comes, and what he takes away of it at least. He always brings the
// same: "base", and nothing for the number of people or for the size of the debt, as it was in older games.
function readTaxes(game) {
  if (!readOrNull(game, 'DEBT_RULES')) return null;
  const comesWithout = vm.runInContext('realmVisitorsAfter({ gold: 0, happiness: 50, people: 10 }).length > 0', game.sandbox);
  if (comesWithout) throw new Error('The tax collector comes without debts, and lib/ranking-rules.mjs does not count that yet');
  const { change } = vm.runInContext('offerOfCollector()', game.sandbox);
  const collector = readOrNull(game, 'TAX_COLLECTOR');
  return { collector, debt: 1, paysDebt: false, base: change.gold, perPerson: 0, most: change.gold };
}

function readLeastGold(game) {
  const limits = readOrNull(game, 'STOCK_LIMITS');
  return limits?.gold ?? 0;
}

// Who gives a part of the gold that the king has, "most" at the most, and how many days pass between two of his visits. What he gives
// at least stands with the guests.
function readPurseGift(game) {
  const gift = readOrNull(game, 'GIFT_FOR_ANSWERS');
  if (!gift) return null;
  const { guest, share, most } = gift;
  const { guests } = new game.GuestBook();
  const { days } = guests.get(guest);
  return { guest, share, most, days };
}

// ---- what the end of every day brings by itself (src/realm-rules.js)
// The tax of the last game that the judge has to know. The taxes that grow with the town came with the bakery, after that ranking was closed.
const LAST_JUDGED_TAX = 50;
const readEveningTax = (game) => readOrNull(game, 'EVENING_TAX') ?? LAST_JUDGED_TAX;

// The deals that go on until the king ends them, and the most gold that each of them brings in one evening.
function readDeals(game) {
  const isKnown = vm.runInContext(`typeof goldOfDeals !== 'undefined'`, game.sandbox);
  return isKnown ? vm.runInContext('goldOfDeals()', game.sandbox) : {};
}

// lib/ranking-rules.mjs calculates the growth of the happiest town itself. Until December 28, 2026 a city above 1000 people grew by 5%
// on every evening, and a kingdom may have grown like that until its next save. So the ranking goes on with these two points. The
// game's own arrivalsFor() must never be faster, otherwise its rule has changed and that file has to change as well.
function readGrowth(game) {
  const rules = readOrNull(game, 'GROWTH');
  if (!rules) return null;
  const { shares, factors } = rules;
  const factor = Math.max(...factors.map((point) => point.factor));
  const [few, many] = shares;
  const growth = { shares: [few, many], factor };
  const crowds = range(CROWDS);
  const mostHappiness = readOrNull(game, 'HAPPINESS_RULES').most;
  const inGame = vm.runInContext(`(people) => arrivalsFor({ people, happiness: ${mostHappiness} })`, game.sandbox);
  const isUnderstood = crowds.every((people) => inGame(people) <= mostArrivals(people, growth));
  if (!isUnderstood) throw new Error('The town grows by another rule now, and lib/ranking-rules.mjs does not count that yet');
  return growth;
}

// ---- everything together
export function readNumbers() {
  const game = loadGame();
  const start = Object.fromEntries(game.STOCK_ITEMS.map(({ key, amount }) => [key, amount]));
  const { fishPerDay, innPerDay, facts, harbour } = EIGHTH_NUMBERS; // the last game with a harbour and an inn; older kingdoms still have what came from there
  return {
    start: { gold: start.gold, people: start.people },
    guests: readGuests(game),
    storyVisitors: readStoryVisitors(game),
    mornings: readMornings(game),
    storyBest: readStoryBest(game),
    fishPerDay,
    innPerDay,
    eveningTax: readEveningTax(game),
    deals: { ...readDeals(game), ...readLateDeals(game) },
    growth: readGrowth(game),
    facts,
    leastGold: readLeastGold(game),
    taxes: readTaxes(game),
    purseGift: readPurseGift(game),
    harbour,
  };
}

// One line for every entry, so a change can be read in a diff.
export function textOf(numbers) {
  const lines = Object.entries(numbers).map(([key, value]) => `  ${key}: ${JSON.stringify(value)},`);
  return `${HEAD}export const NUMBERS = {\n${lines.join('\n')}\n};\n`;
}

// The numbers of an older game that stay as they are (lib/ranking-second-numbers.mjs) were made with this file and the
// folder of that game in the variable GAME_FOLDER.
const isStarted = process.argv[1] === fileURLToPath(import.meta.url);
if (isStarted) {
  const numbers = readNumbers();
  const text = textOf(numbers);
  writeFileSync(TARGET, text);
  console.log(`Written: lib/ranking-numbers.mjs, ${text.length} letters`);
}
